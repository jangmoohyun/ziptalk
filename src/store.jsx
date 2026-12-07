import { createContext, useContext, useMemo, useState } from 'react';
import { BUILDINGS, ISSUES, ME, NOTICES, UNITS, STEP_LABELS, won, toNum } from './data.js';

// 두 앱이 함께 쓰는 "서버" 역할의 공유 상태.
// 실제 서비스라면 이 부분이 백엔드(DB + 실시간 구독)로 바뀝니다.
const initialState = () => ({
  units: UNITS.map((u) => ({ ...u })),
  issues: ISSUES.map((i) => ({ ...i })),
  notices: NOTICES.map((n) => ({ ...n, targets: [...n.targets], readBy: [...n.readBy] })),
  tenantPaid: [], // 임차인이 낸 청구 항목 id
  reminded: {}, // 임대인이 납부 요청을 보낸 호실
  tenantAlerts: [], // 임대인이 보낸 알림 (임차인 홈 상단에 표시)
  renew: null, // null | 'sent' | 'accepted' | 'declined'
  log: [],
  toasts: { tenant: null, landlord: null },
});

const StoreCtx = createContext(null);

let seq = 0;
const uid = (p) => p + Date.now().toString(36) + (seq++).toString(36);
const now = () => new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

// 이벤트 하나 = 로그 한 줄 + (선택) 양쪽 폰 토스트
function emit(s, { from, text, tenantToast, landlordToast }) {
  const toasts = { ...s.toasts };
  if (tenantToast) toasts.tenant = { id: uid('t'), msg: tenantToast };
  if (landlordToast) toasts.landlord = { id: uid('t'), msg: landlordToast };
  const log = from ? [{ id: uid('l'), from, text, time: now() }, ...s.log].slice(0, 50) : s.log;
  return { ...s, toasts, log };
}

const unitOf = (s, id) => s.units.find((u) => u.id === id);
const hoName = (s, id) => {
  const u = unitOf(s, id);
  const b = BUILDINGS.find((x) => x.id === u.b);
  return `${b.nick} ${u.ho}`;
};

export function StoreProvider({ children }) {
  const [state, setState] = useState(initialState);

  const actions = useMemo(() => {
    const up = (fn) => setState((s) => fn(s));
    const patchIssue = (s, id, patch) => ({ ...s, issues: s.issues.map((i) => (i.id === id ? { ...i, ...patch } : i)) });

    return {
      reset: () => setState(initialState()),
      clearToast: (side, id) => up((s) => (s.toasts[side]?.id === id ? { ...s, toasts: { ...s.toasts, [side]: null } } : s)),
      toast: (side, msg) => up((s) => emit(s, side === 'tenant' ? { tenantToast: msg } : { landlordToast: msg })),

      /* ───────── 임차인 → 임대인 ───────── */
      tenantPay: (ids) =>
        up((s) => {
          const BILL_AMT = { rent: 550000, mgmt: 70000, elec: 32400, water: 18200, heat: 61800 };
          const amtOf = (id) => {
            if (id.startsWith('repair:')) {
              const issue = s.issues.find((x) => x.id === id.slice(7));
              if (!issue || !issue.settled || issue.choice === 'owner') return 0;
              const cost = toNum(issue.cost);
              return issue.choice === 'split' ? Math.round(cost / 2) : cost;
            }
            return BILL_AMT[id] || 0;
          };
          const total = ids.reduce((a, id) => a + amtOf(id), 0);
          let next = { ...s, tenantPaid: [...s.tenantPaid, ...ids] };
          const rent = ids.includes('rent');
          const paidRepair = ids.some((id) => id.startsWith('repair:'));
          if (rent) {
            next.units = s.units.map((u) => (u.id === ME ? { ...u, pay: 'paid', paidOn: '오늘' } : u));
            next.tenantAlerts = next.tenantAlerts.filter((a) => a.kind !== 'remind');
          }
          if (paidRepair) {
            next.tenantAlerts = next.tenantAlerts.filter((a) => a.kind !== 'repair');
          }
          const onlyRepair = ids.every((id) => id.startsWith('repair:'));
          return emit(next, {
            from: 'tenant',
            text: onlyRepair
              ? `202호 이서연 님이 수리비 ${won(total)}을 납부했어요`
              : rent
                ? `202호 이서연 님이 12월 월세 ${won(550000)}을 납부했어요` + (ids.length > 1 ? ` (포함 총 ${won(total)})` : '')
                : `202호 이서연 님이 청구 ${won(total)}을 납부했어요`,
            tenantToast: `${won(total)} 납부 완료 · 영수증이 저장됐어요`,
            landlordToast: onlyRepair
              ? `해솔빌라 202호 수리비 입금 확인 · ${won(total)}`
              : rent
                ? `해솔빌라 202호 월세 입금 확인 · ${won(550000)}`
                : `해솔빌라 202호 청구 ${won(total)} 납부`,
          });
        }),

      tenantToggleAuto: () =>
        up((s) => {
          const on = !unitOf(s, ME).auto;
          const next = { ...s, units: s.units.map((u) => (u.id === ME ? { ...u, auto: on } : u)) };
          return emit(next, {
            from: 'tenant',
            text: on ? '202호가 월세 자동이체를 설정했어요 (매달 10일)' : '202호가 월세 자동이체를 해제했어요',
            tenantToast: on ? '자동이체를 켰어요. 매달 10일에 송금돼요' : '자동이체를 껐어요',
            landlordToast: on ? '해솔빌라 202호 자동이체 설정됨' : null,
          });
        }),

      tenantSubmitRepair: ({ cat, photos, desc, urgent, slot }) =>
        up((s) => {
          const d = desc.trim();
          const title = d ? (d.length > 22 ? d.slice(0, 22) + '…' : d) : cat + ' 수리 요청';
          const issue = { id: uid('i'), unit: ME, title, cat, date: '오늘', photos, slot, urgent, desc: d || '내용 없이 사진만 보냈어요.', step: 1, cost: '', choice: null, settled: false, isNew: true };
          return emit({ ...s, issues: [issue, ...s.issues] }, {
            from: 'tenant',
            text: `202호 수리 요청 접수: ${title}${urgent ? ' (긴급)' : ''}`,
            tenantToast: '수리 요청을 보냈어요. 임대인에게 알림이 갔어요',
            landlordToast: `${urgent ? '🚨 긴급 · ' : ''}해솔빌라 202호 새 수리 요청 · ${title}`,
          });
        }),

      tenantReadNotices: () =>
        up((s) => {
          let count = 0;
          const notices = s.notices.map((n) => {
            if (n.targets.includes(ME) && !n.readBy.includes(ME)) {
              count++;
              return { ...n, readBy: [...n.readBy, ME] };
            }
            return n;
          });
          if (!count) return s;
          return emit({ ...s, notices }, { from: 'tenant', text: `202호가 건물 공지 ${count}건을 읽었어요 (읽음 수 반영)` });
        }),

      tenantAnswerRenew: (accept) =>
        up((s) => {
          const next = { ...s, renew: accept ? 'accepted' : 'declined', tenantAlerts: s.tenantAlerts.filter((a) => a.kind !== 'renew') };
          return emit(next, {
            from: 'tenant',
            text: accept ? '202호 이서연 님이 재계약 제안을 수락했어요' : '202호 이서연 님이 재계약 제안을 거절했어요',
            tenantToast: accept ? '재계약을 수락했어요. 전자계약서가 곧 도착해요' : '재계약 제안을 거절했어요',
            landlordToast: accept ? '202호 재계약 수락 · 전자계약서를 보내세요' : '202호가 재계약 제안을 거절했어요',
          });
        }),

      tenantDismissAlert: (id) => up((s) => ({ ...s, tenantAlerts: s.tenantAlerts.filter((a) => a.id !== id) })),

      /* ───────── 임대인 → 임차인 ───────── */
      landlordRemind: (unitId) =>
        up((s) => {
          const u = unitOf(s, unitId);
          const next = { ...s, reminded: { ...s.reminded, [unitId]: true } };
          if (unitId === ME) {
            next.tenantAlerts = [{ id: uid('a'), kind: 'remind', title: '임대인이 월세 납부를 요청했어요', sub: `12월 월세 ${won(u.rent)} · 납부일 12월 10일` }, ...s.tenantAlerts];
          }
          return emit(next, {
            from: 'landlord',
            text: `${hoName(s, unitId)} ${u.tenant} 님에게 납부 요청 알림을 보냈어요`,
            landlordToast: `${u.tenant} 님에게 납부 요청 알림을 보냈어요`,
            tenantToast: unitId === ME ? '🔔 임대인: 12월 월세 납부를 요청했어요' : null,
          });
        }),

      landlordSendNotice: ({ bId, cat, title, when, body, all, targets, push }) =>
        up((s) => {
          const n = { id: uid('n'), b: bId, cat: cat || '기타', date: '오늘', title: title.trim(), when: when.trim(), body: body.trim(), all, targets, readBy: [] };
          const reachesMe = targets.includes(ME);
          return emit({ ...s, notices: [n, ...s.notices] }, {
            from: 'landlord',
            text: `${BUILDINGS.find((b) => b.id === bId).nick} ${targets.length}세대에 공지 발송: ${n.title}`,
            landlordToast: `${targets.length}세대에 공지를 보냈어요` + (push ? ' · 푸시 알림 발송' : ''),
            tenantToast: reachesMe && push ? `📢 새 건물 공지 · ${n.title}` : null,
          });
        }),

      landlordAdvance: (issueId) =>
        up((s) => {
          const i = s.issues.find((x) => x.id === issueId);
          const step = Math.min(4, i.step + 1);
          const patch = { step, isNew: false };
          if (step === 3 && !i.schedule) patch.schedule = '기사 방문 예정 · 12월 11일(금) 오후 2시';
          const mine = i.unit === ME;
          return emit(patchIssue(s, issueId, patch), {
            from: 'landlord',
            text: `${hoName(s, i.unit)} '${i.title}' → ${STEP_LABELS[step - 1]}`,
            landlordToast: `'${STEP_LABELS[step - 1]}'(으)로 바꿨어요. 임차인에게 알림이 갔어요`,
            tenantToast: mine ? `🔧 수리 진행: ${STEP_LABELS[step - 1]} · ${i.title}` : null,
          });
        }),

      landlordSetCost: (issueId, v) => up((s) => patchIssue(s, issueId, { cost: String(v).replace(/[^0-9]/g, '') })),
      landlordChoose: (issueId, choice) => up((s) => patchIssue(s, issueId, { choice })),

      landlordSettle: (issueId) =>
        up((s) => {
          const i = s.issues.find((x) => x.id === issueId);
          const cost = toNum(i.cost);
          if (!cost || !i.choice) return s;
          const half = Math.round(cost / 2);
          const share = i.choice === 'owner' ? 0 : i.choice === 'tenant' ? cost : half;
          const how = i.choice === 'owner' ? `임대인 부담 ${won(cost)}` : i.choice === 'tenant' ? `임차인 청구 ${won(cost)}` : `반씩 부담 (임차인 ${won(half)})`;
          const mine = i.unit === ME;
          let next = patchIssue(s, issueId, { settled: true });
          if (mine && share > 0) {
            next = {
              ...next,
              tenantAlerts: [
                {
                  id: uid('a'),
                  kind: 'repair',
                  title: i.choice === 'split' ? `수리비 내 몫 ${won(share)}을 납부해 주세요` : `수리비 ${won(share)}을 납부해 주세요`,
                  sub: `${i.title} · 납부 탭에서 바로 낼 수 있어요`,
                },
                ...s.tenantAlerts.filter((a) => a.kind !== 'repair'),
              ],
            };
          }
          return emit(next, {
            from: 'landlord',
            text: `${hoName(s, i.unit)} '${i.title}' 수리비 정산 확정 · ${how}`,
            landlordToast: '수리비 정산을 확정했어요',
            tenantToast: mine ? (share > 0 ? `🧾 수리비 ${won(share)} · 납부 탭에서 내주세요` : `🧾 수리비 정산 · ${how}`) : null,
          });
        }),

      landlordRenew: (unitId) =>
        up((s) => {
          const u = unitOf(s, unitId);
          if (unitId !== ME) {
            return emit(s, { from: 'landlord', text: `${hoName(s, unitId)} ${u.tenant} 님에게 재계약 제안을 보냈어요`, landlordToast: `${u.tenant} 님에게 재계약 제안을 보냈어요` });
          }
          const next = {
            ...s,
            renew: 'sent',
            tenantAlerts: [{ id: uid('a'), kind: 'renew', title: '임대인이 재계약을 제안했어요', sub: `2년 연장 · 월세 ${won(u.rent)} 동결 · 2029.08.31까지` }, ...s.tenantAlerts.filter((a) => a.kind !== 'renew')],
          };
          return emit(next, {
            from: 'landlord',
            text: `해솔빌라 202호 이서연 님에게 재계약 제안 (2년, 월세 동결)`,
            landlordToast: '이서연 님에게 재계약 제안을 보냈어요',
            tenantToast: '📄 임대인이 재계약을 제안했어요',
          });
        }),
    };
  }, []);

  return <StoreCtx.Provider value={{ state, actions }}>{children}</StoreCtx.Provider>;
}

export const useStore = () => useContext(StoreCtx);
