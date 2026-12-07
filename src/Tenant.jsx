import { useState } from 'react';
import { useStore } from './store.jsx';
import { BILLS, ME, NOTICE_CAT, STEP_LABELS, won, toNum } from './data.js';
import { sx, Icon, Toggle, Chip, BackBtn, Pill, PhoneToast } from './ui.jsx';

const REPAIR_CATS = ['수도·배관', '전기·조명', '보일러·난방', '창호·문', '가전·옵션', '기타'];
const SLOTS = ['평일 오전', '평일 오후', '주말', '부재 시 출입 허용'];

const card = 'background:#fff;border-radius:20px';

function tenantShare(i) {
  if (!i.settled || i.choice === 'owner') return 0;
  const cost = toNum(i.cost);
  return i.choice === 'split' ? Math.round(cost / 2) : cost;
}

function repairNote(i, paid = []) {
  if (i.step === 1) return (i.urgent ? '긴급 · ' : '') + `사진 ${i.photos}장 · 방문 ${i.slot} · 임대인 확인을 기다리고 있어요`;
  if (i.step === 2) return '임대인이 확인했어요 · 수리 일정을 잡는 중이에요';
  if (i.step === 3) return i.schedule || '기사 방문 일정을 조율하고 있어요';
  if (!i.settled) return '수리 완료 · 임대인이 수리비를 정산하고 있어요';
  const cost = toNum(i.cost);
  const share = tenantShare(i);
  if (i.choice === 'owner') return `수리비 ${won(cost)} · 임대인 부담으로 처리됐어요`;
  if (paid.includes('repair:' + i.id)) return `수리비 ${won(share)} 납부 완료 · 영수증이 저장됐어요`;
  if (i.choice === 'tenant') return `수리비 ${won(cost)} · 납부 탭에서 바로 낼 수 있어요`;
  return `수리비 ${won(cost)} 반씩 부담 · 내 몫 ${won(share)}은 납부 탭에서 내주세요`;
}
const repairPill = (i) => (i.step === 4 ? ['#E3F1EC', '#0B6E5A'] : i.step === 3 ? ['#FDF0E1', '#9A3F07'] : i.step === 2 ? ['#E1EEFB', '#1D5FA8'] : ['#EEF0F3', '#3B4250']);

function Segs({ step }) {
  return (
    <span style={sx('display:flex;gap:4px;width:100%')}>
      {[1, 2, 3, 4].map((k) => (
        <span key={k} style={sx(`flex:1;height:5px;border-radius:3px;background:${k <= step ? '#0B6E5A' : '#E6E4DE'};transition:background .4s`)} />
      ))}
    </span>
  );
}

export default function Tenant() {
  const { state, actions } = useStore();
  const [tab, setTab] = useState('home');
  const [newOpen, setNewOpen] = useState(false);
  const [checked, setChecked] = useState({ rent: true, mgmt: true, elec: true, water: true, heat: true });
  const [form, setForm] = useState({ cat: '수도·배관', photos: 1, desc: '', urgent: false, slot: '평일 오후' });

  const me = state.units.find((u) => u.id === ME);
  const paid = state.tenantPaid;
  const rentPaid = me.pay === 'paid';
  const repairs = state.issues.filter((i) => i.unit === ME);
  const active = repairs.find((r) => r.step < 4 || !r.settled || (tenantShare(r) > 0 && !paid.includes('repair:' + r.id)));
  const notices = state.notices.filter((n) => n.targets.includes(ME));
  const unreadCount = notices.filter((n) => !n.readBy.includes(ME)).length;

  const go = (id) => () => { setTab(id); setNewOpen(false); };
  const goNotice = () => { setTab('notice'); setNewOpen(false); actions.tenantReadNotices(); };

  const repairBills = repairs
    .filter((i) => tenantShare(i) > 0 && !paid.includes('repair:' + i.id))
    .map((i) => ({
      id: 'repair:' + i.id,
      name: `수리비 · ${i.title}`,
      to: i.choice === 'split' ? `반씩 부담 · 내 몫 ${won(tenantShare(i))}` : '임차인 부담 · 바로 납부',
      amt: tenantShare(i),
    }));
  const unpaid = [
    ...repairBills,
    ...BILLS.filter((b) => !paid.includes(b.id) && !(b.id === 'rent' && rentPaid)),
  ];
  const sel = unpaid.filter((b) => checked[b.id]);
  const total = sel.reduce((a, b) => a + b.amt, 0);
  const util = (id) => (paid.includes(id) ? ['납부 완료', '#0B6E5A'] : [id === 'mgmt' ? '미납 · 12월 10일까지' : '미납 · 12월 25일까지', '#B42318']);

  const navColor = (id) => (tab === id ? '#0B6E5A' : '#6B6F75');

  return (
    <div style={sx('width:390px;height:844px;box-sizing:border-box;background:#F4F3EF;color:#17191C;display:flex;flex-direction:column;overflow:hidden;position:relative')}>
      <header style={sx('padding:20px 20px 10px;display:flex;align-items:center;justify-content:space-between;gap:12px')}>
        <div style={sx('display:flex;flex-direction:column;gap:2px')}>
          <span style={sx('font-size:12px;color:#5F6368')}>임차인 · 이서연 님</span>
          <span style={sx('font-size:17px;font-weight:700')}>우만동 111-10 · 202호</span>
        </div>
        <button onClick={goNotice} aria-label="건물 공지" style={sx(`width:44px;height:44px;border-radius:22px;border:1px solid ${(unreadCount > 0 || state.tenantAlerts.length > 0) ? '#C2410C' : '#E2DFD8'};background:${(unreadCount > 0 || state.tenantAlerts.length > 0) ? '#FFF1EB' : '#fff'};color:#17191C;display:flex;align-items:center;justify-content:center;position:relative;padding:0`)}>
          <Icon name="bell" />
          {(unreadCount > 0 || state.tenantAlerts.length > 0) && <span className="dot-pulse" style={sx('position:absolute;top:6px;right:7px;width:12px;height:12px;border-radius:6px;background:#C2410C;border:2px solid #fff')} />}
        </button>
      </header>

      <main style={sx('flex:1;overflow-y:auto;padding:6px 20px 28px')}>
        {/* ───── 홈 ───── */}
        {tab === 'home' && (
          <div style={sx('display:flex;flex-direction:column;gap:14px')}>
            {state.tenantAlerts.map((a) => (
              <section key={a.id} className="alert-card" style={sx('background:#FFF3D6;border:2.5px solid #F5B544;border-radius:20px;padding:16px 18px;display:flex;flex-direction:column;gap:10px;box-shadow:0 8px 20px rgba(194, 120, 12, .18)')}>
                <div style={sx('display:flex;align-items:flex-start;gap:10px')}>
                  <span style={sx('flex:1;display:flex;flex-direction:column;gap:4px')}>
                    <span style={sx('align-self:flex-start;font-size:12px;font-weight:800;color:#fff;background:#C2410C;border-radius:999px;padding:3px 10px')}>새 알림</span>
                    <span style={sx('font-size:13px;font-weight:700;color:#9A3F07')}>임대인 김정숙 님</span>
                    <span style={sx('font-size:16px;font-weight:800')}>{a.title}</span>
                    <span style={sx('font-size:13px;color:#5F6368;line-height:1.4')}>{a.sub}</span>
                  </span>
                  <button onClick={() => actions.tenantDismissAlert(a.id)} aria-label="알림 닫기" style={sx('width:32px;height:32px;border:none;background:none;color:#5F6368;padding:0;display:flex;align-items:center;justify-content:center')}><Icon name="x" size={18} /></button>
                </div>
                {(a.kind === 'remind' || a.kind === 'repair') && (
                  <button onClick={go('pay')} style={sx('height:44px;border:none;border-radius:12px;background:#17191C;color:#fff;font-size:14px;font-weight:700')}>지금 납부하기</button>
                )}
                {a.kind === 'renew' && (
                  <div style={sx('display:grid;grid-template-columns:1fr 1fr;gap:8px')}>
                    <button onClick={() => actions.tenantAnswerRenew(false)} style={sx('height:44px;border:1px solid #DAD7CF;border-radius:12px;background:#fff;color:#17191C;font-size:14px;font-weight:700')}>거절</button>
                    <button onClick={() => actions.tenantAnswerRenew(true)} style={sx('height:44px;border:none;border-radius:12px;background:#0B6E5A;color:#fff;font-size:14px;font-weight:700')}>수락하기</button>
                  </div>
                )}
              </section>
            ))}

            {!rentPaid ? (
              <section style={sx('background:#17191C;color:#fff;border-radius:22px;padding:20px;display:flex;flex-direction:column;gap:12px')}>
                <div style={sx('display:flex;justify-content:space-between;align-items:center')}>
                  <span style={sx('font-size:13px;color:#C9CCD1')}>12월 월세</span>
                  <span style={sx('font-size:12px;font-weight:700;background:#F5B544;color:#17191C;padding:4px 10px;border-radius:999px')}>{me.auto ? '자동이체 · 12월 10일' : 'D-2 · 12월 10일'}</span>
                </div>
                <div style={sx('font-size:34px;font-weight:800;letter-spacing:-0.5px')}>550,000원</div>
                <div style={sx('font-size:12px;color:#C9CCD1')}>받는 분 김정숙(임대인) · 국민 ···1234 연결됨</div>
                <button onClick={go('pay')} style={sx('height:50px;border:none;border-radius:14px;background:#fff;color:#17191C;font-size:15px;font-weight:700')}>바로 납부하기</button>
              </section>
            ) : (
              <section className="pop-in" style={sx('background:#0B6E5A;color:#fff;border-radius:22px;padding:20px;display:flex;align-items:center;gap:14px')}>
                <span style={sx('width:44px;height:44px;border-radius:22px;background:#fff;color:#0B6E5A;display:flex;align-items:center;justify-content:center;flex-shrink:0')}><Icon name="check" size={22} sw={2.4} /></span>
                <div style={sx('display:flex;flex-direction:column;gap:2px')}>
                  <span style={sx('font-size:16px;font-weight:700')}>12월 월세 납부 완료</span>
                  <span style={sx('font-size:12px;color:#D6EEE7')}>550,000원 · 임대인에게 알림이 갔어요</span>
                </div>
              </section>
            )}

            <section style={sx(`${card};padding:14px 18px 4px`)}>
              <div style={sx('display:flex;justify-content:space-between;align-items:center')}>
                <h2 style={sx('margin:0;font-size:15px;font-weight:700')}>공과금</h2>
                <button onClick={go('pay')} style={sx('border:none;background:none;color:#0B6E5A;font-size:13px;font-weight:700;min-height:44px;padding:0')}>한 번에 납부</button>
              </div>
              {[
                ['mgmt', 'building', '#E3F1EC', '#0B6E5A', '관리비', '12월분 · 공용전기·청소·정화조', '70,000원'],
                ['elec', 'bolt', '#FFF2CF', '#8A5A00', '전기', '11월 사용분 · 214kWh', '32,400원'],
                ['water', 'drop', '#E1EEFB', '#1D5FA8', '수도', '10~11월 사용분', '18,200원'],
                ['heat', 'flame', '#FDE7DC', '#A63A0B', '난방비 (도시가스)', '11월 사용분', '61,800원'],
              ].map(([id, icon, bg, fg, name, sub, amt]) => (
                <div key={id} style={sx('display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #EFEDE8')}>
                  <span style={sx(`width:38px;height:38px;border-radius:12px;background:${bg};color:${fg};display:flex;align-items:center;justify-content:center;flex-shrink:0`)}><Icon name={icon} /></span>
                  <div style={sx('flex:1;display:flex;flex-direction:column')}><span style={sx('font-size:14px;font-weight:600')}>{name}</span><span style={sx('font-size:12px;color:#5F6368')}>{sub}</span></div>
                  <div style={sx('display:flex;flex-direction:column;align-items:flex-end')}><span style={sx('font-size:14px;font-weight:700')}>{amt}</span><span style={sx(`font-size:12px;color:${util(id)[1]}`)}>{util(id)[0]}</span></div>
                </div>
              ))}
            </section>

            {active && (
              <section style={sx(`${card};padding:16px 18px;display:flex;flex-direction:column;gap:10px`)}>
                <button onClick={go('repair')} style={sx('text-align:left;border:none;background:none;padding:0;display:flex;flex-direction:column;gap:10px;color:#17191C;width:100%')}>
                  <span style={sx('display:flex;justify-content:space-between;align-items:center;width:100%')}>
                    <span style={sx('font-size:13px;color:#5F6368')}>진행 중인 수리</span>
                    <Pill bg={repairPill(active)[0]} fg={repairPill(active)[1]}>{active.step === 4 ? (tenantShare(active) > 0 && !paid.includes('repair:' + active.id) ? '납부 대기' : '정산 중') : STEP_LABELS[active.step - 1]}</Pill>
                  </span>
                  <span style={sx('font-size:15px;font-weight:700')}>{active.title}</span>
                  <Segs step={active.step} />
                  <span style={sx('font-size:12px;color:#5F6368')}>{repairNote(active, paid)}</span>
                </button>
                {tenantShare(active) > 0 && !paid.includes('repair:' + active.id) && (
                  <button onClick={go('pay')} style={sx('height:40px;border:none;border-radius:12px;background:#17191C;color:#fff;font-size:13px;font-weight:700')}>수리비 납부하기</button>
                )}
              </section>
            )}

            <section style={sx(`${card};padding:14px 18px 6px`)}>
              <div style={sx('display:flex;justify-content:space-between;align-items:center')}>
                <h2 style={sx('margin:0;font-size:15px;font-weight:700;display:flex;align-items:center;gap:6px')}>
                  건물 공지 {unreadCount > 0 && <span style={sx('font-size:12px;font-weight:700;color:#fff;background:#C2410C;border-radius:999px;padding:1px 7px')}>{unreadCount}</span>}
                </h2>
                <button onClick={goNotice} style={sx('border:none;background:none;color:#0B6E5A;font-size:13px;font-weight:700;min-height:44px;padding:0')}>전체 보기</button>
              </div>
              {notices.slice(0, 2).map((n) => {
                const c = NOTICE_CAT[n.cat] || NOTICE_CAT['기타'];
                return (
                  <button key={n.id} onClick={goNotice} style={sx('width:100%;text-align:left;border:none;border-top:1px solid #EFEDE8;background:none;padding:12px 0;display:flex;flex-direction:column;gap:5px;color:#17191C')}>
                    <span style={sx('display:flex;align-items:center;gap:6px')}>
                      <Pill bg={c[0]} fg={c[1]} size={11}>{n.cat}</Pill>
                      <span style={sx('font-size:12px;color:#5F6368')}>{n.date}</span>
                      {!n.readBy.includes(ME) && <span style={sx('font-size:11px;font-weight:700;color:#C2410C')}>NEW</span>}
                    </span>
                    <span style={sx('font-size:14px;font-weight:700')}>{n.title}</span>
                    <span style={sx('font-size:12px;color:#5F6368')}>{n.when || '일정 없음'}</span>
                  </button>
                );
              })}
            </section>

            <section style={sx('display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px')}>
              <div style={sx('background:#fff;border-radius:18px;padding:14px 16px;display:flex;flex-direction:column;gap:4px')}>
                <span style={sx('font-size:12px;color:#5F6368')}>계약 만기</span>
                <span style={sx('font-size:15px;font-weight:700')}>{state.renew === 'accepted' ? '2029.08.31' : '2027.08.31'}</span>
                <span style={sx('font-size:12px;color:#0B6E5A;font-weight:600')}>{state.renew === 'accepted' ? '재계약 완료' : 'D-266'}</span>
              </div>
              <div style={sx('background:#fff;border-radius:18px;padding:14px 16px;display:flex;flex-direction:column;gap:4px')}>
                <span style={sx('font-size:12px;color:#5F6368')}>보증금</span>
                <span style={sx('font-size:15px;font-weight:700')}>1,000만 원</span>
                <span style={sx('font-size:12px;color:#5F6368')}>월세 15개월째 정상 납부</span>
              </div>
            </section>
          </div>
        )}

        {/* ───── 건물 공지 ───── */}
        {tab === 'notice' && (
          <div style={sx('display:flex;flex-direction:column;gap:14px')}>
            <div style={sx('display:flex;align-items:center;gap:8px')}>
              <BackBtn onClick={go('home')} />
              <div style={sx('display:flex;flex-direction:column')}>
                <h1 style={sx('margin:0;font-size:20px;font-weight:800')}>건물 공지</h1>
                <span style={sx('font-size:12px;color:#5F6368')}>우만동 111-10 해솔빌라 · 임대인 김정숙</span>
              </div>
            </div>
            {notices.map((n) => {
              const c = NOTICE_CAT[n.cat] || NOTICE_CAT['기타'];
              return (
                <article key={n.id} className={n.date === '오늘' ? 'pop-in' : ''} style={sx(`${card};padding:16px 18px;display:flex;flex-direction:column;gap:8px`)}>
                  <div style={sx('display:flex;align-items:center;gap:6px')}>
                    <Pill bg={c[0]} fg={c[1]} size={11}>{n.cat}</Pill>
                    <span style={sx('font-size:12px;color:#5F6368;flex:1')}>{n.date}</span>
                  </div>
                  <span style={sx('font-size:16px;font-weight:700')}>{n.title}</span>
                  {n.when && <span style={sx('font-size:13px;font-weight:600;color:#17191C;background:#F4F3EF;border-radius:10px;padding:8px 12px')}>{n.when}</span>}
                  <span style={sx('font-size:14px;line-height:1.55;color:#33363B;white-space:pre-wrap')}>{n.body}</span>
                </article>
              );
            })}
          </div>
        )}

        {/* ───── 납부 ───── */}
        {tab === 'pay' && (
          <div style={sx('display:flex;flex-direction:column;gap:14px')}>
            <div style={sx('display:flex;flex-direction:column;gap:4px')}>
              <h1 style={sx('margin:0;font-size:22px;font-weight:800')}>청구서</h1>
              <p style={sx('margin:0;font-size:13px;color:#5F6368')}>월세·공과금·수리비를 골라 한 번에 낼 수 있어요</p>
            </div>

            {unpaid.length > 0 ? (
              <>
                <section style={sx(`${card};padding:4px 18px`)}>
                  {unpaid.map((b) => (
                    <label key={b.id} style={sx(`display:flex;align-items:center;gap:12px;padding:14px 0;border-bottom:1px solid #EFEDE8;cursor:pointer${b.id.startsWith('repair:') ? ';background:#FFF7E8;margin:0 -18px;padding-left:18px;padding-right:18px' : ''}`)}>
                      <input type="checkbox" checked={checked[b.id] !== false} onChange={() => setChecked((c) => ({ ...c, [b.id]: c[b.id] === false }))} style={sx('width:22px;height:22px;accent-color:#0B6E5A;margin:0;flex-shrink:0')} />
                      <span style={sx('flex:1;min-width:0;display:flex;flex-direction:column')}><span style={sx('font-size:14px;font-weight:600')}>{b.name}</span><span style={sx('font-size:12px;color:#5F6368')}>{b.to}</span></span>
                      <span style={sx('font-size:15px;font-weight:700')}>{won(b.amt)}</span>
                    </label>
                  ))}
                  <div style={sx('display:flex;justify-content:space-between;align-items:center;padding:16px 0')}>
                    <span style={sx('font-size:14px;color:#5F6368')}>선택한 금액</span>
                    <span style={sx('font-size:22px;font-weight:800')}>{won(total)}</span>
                  </div>
                </section>
                <div style={sx('background:#fff;border-radius:16px;padding:12px 18px;display:flex;align-items:center;justify-content:space-between')}>
                  <span style={sx('display:flex;flex-direction:column')}><span style={sx('font-size:12px;color:#5F6368')}>출금 계좌</span><span style={sx('font-size:14px;font-weight:600')}>신한 ···5521 (내 계좌)</span></span>
                  <button style={sx('border:1px solid #DAD7CF;background:#fff;border-radius:10px;height:44px;padding:0 14px;font-size:13px;font-weight:600;color:#17191C')}>변경</button>
                </div>
                <button onClick={() => sel.length && actions.tenantPay(sel.map((b) => b.id))} disabled={!sel.length} style={sx(`height:54px;border:none;border-radius:16px;background:${sel.length ? '#0B6E5A' : '#9AA5A1'};color:#fff;font-size:16px;font-weight:700`)}>
                  {sel.length ? won(total) + ' 납부하기' : '납부할 항목을 골라주세요'}
                </button>
              </>
            ) : (
              <section className="pop-in" style={sx(`${card};padding:24px 18px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center`)}>
                <span style={sx('width:52px;height:52px;border-radius:26px;background:#E3F1EC;color:#0B6E5A;display:flex;align-items:center;justify-content:center')}><Icon name="check" size={26} sw={2.4} /></span>
                <span style={sx('font-size:17px;font-weight:700')}>낼 청구가 없어요</span>
                <span style={sx('font-size:13px;color:#5F6368')}>영수증은 아래 납부 내역에 저장돼요</span>
              </section>
            )}

            <div style={sx('background:#fff;border-radius:16px;padding:14px 18px;display:flex;align-items:center;gap:12px')}>
              <span style={sx('flex:1;display:flex;flex-direction:column;gap:2px')}><span style={sx('font-size:14px;font-weight:600')}>월세 자동이체</span><span style={sx('font-size:12px;color:#5F6368')}>{me.auto ? '켜짐 · 매달 10일 임대인 계좌로 자동 송금' : '매달 10일 임대인 계좌로 자동 송금'}</span></span>
              <Toggle on={!!me.auto} onClick={actions.tenantToggleAuto} label="월세 자동이체" />
            </div>

            <section style={sx(`${card};padding:14px 18px 4px`)}>
              <h2 style={sx('margin:0 0 4px;font-size:15px;font-weight:700')}>납부 내역</h2>
              {paid.filter((id) => id.startsWith('repair:')).map((id) => {
                const issue = repairs.find((r) => r.id === id.slice(7));
                if (!issue) return null;
                return (
                  <div key={id} className="pop-in" style={sx('display:flex;align-items:center;padding:10px 0;border-top:1px solid #EFEDE8;gap:10px')}>
                    <span style={sx('flex:1;display:flex;flex-direction:column')}><span style={sx('font-size:14px;font-weight:600')}>수리비 · {issue.title}</span><span style={sx('font-size:12px;color:#5F6368')}>오늘 · {won(tenantShare(issue))}</span></span>
                    <button style={sx('border:none;background:#F4F3EF;border-radius:10px;height:36px;padding:0 12px;font-size:12px;font-weight:600;color:#17191C')}>영수증</button>
                  </div>
                );
              })}
              {paid.some((id) => !id.startsWith('repair:')) && (
                <div className="pop-in" style={sx('display:flex;align-items:center;padding:10px 0;border-top:1px solid #EFEDE8;gap:10px')}>
                  <span style={sx('flex:1;display:flex;flex-direction:column')}><span style={sx('font-size:14px;font-weight:600')}>12월 {paid.includes('rent') ? '월세 + 공과금' : '공과금'}</span><span style={sx('font-size:12px;color:#5F6368')}>오늘 · {won(BILLS.filter((b) => paid.includes(b.id)).reduce((a, b) => a + b.amt, 0))}</span></span>
                  <button style={sx('border:none;background:#F4F3EF;border-radius:10px;height:36px;padding:0 12px;font-size:12px;font-weight:600;color:#17191C')}>영수증</button>
                </div>
              )}
              {[['11월 월세 + 공과금', '11월 9일 · 648,300원'], ['10월 월세 + 공과금', '10월 10일 · 611,900원']].map(([t, d]) => (
                <div key={t} style={sx('display:flex;align-items:center;padding:10px 0;border-top:1px solid #EFEDE8;gap:10px')}>
                  <span style={sx('flex:1;display:flex;flex-direction:column')}><span style={sx('font-size:14px;font-weight:600')}>{t}</span><span style={sx('font-size:12px;color:#5F6368')}>{d}</span></span>
                  <button style={sx('border:none;background:#F4F3EF;border-radius:10px;height:36px;padding:0 12px;font-size:12px;font-weight:600;color:#17191C')}>영수증</button>
                </div>
              ))}
              <button style={sx('width:100%;display:flex;align-items:center;justify-content:space-between;border:none;border-top:1px solid #EFEDE8;background:none;padding:14px 0;min-height:48px;color:#0B6E5A;font-size:13px;font-weight:700')}>
                <span>연말정산 월세 세액공제 증빙 받기</span>
                <Icon name="chevron" size={18} sw={2} />
              </button>
            </section>
          </div>
        )}

        {/* ───── 수리 ───── */}
        {tab === 'repair' && !newOpen && (
          <div style={sx('display:flex;flex-direction:column;gap:14px')}>
            <div style={sx('display:flex;align-items:flex-end;justify-content:space-between;gap:12px')}>
              <div style={sx('display:flex;flex-direction:column;gap:4px')}>
                <h1 style={sx('margin:0;font-size:22px;font-weight:800')}>수리 요청</h1>
                <p style={sx('margin:0;font-size:13px;color:#5F6368')}>사진을 올리면 임대인이 바로 확인해요</p>
              </div>
              <button onClick={() => { setForm({ cat: '수도·배관', photos: 1, desc: '', urgent: false, slot: '평일 오후' }); setNewOpen(true); }} style={sx('height:44px;border:none;border-radius:12px;background:#0B6E5A;color:#fff;font-size:14px;font-weight:700;padding:0 16px;display:flex;align-items:center;gap:6px;flex-shrink:0')}>
                <Icon name="plus" size={16} sw={2.4} />새 요청
              </button>
            </div>
            {repairs.map((r) => {
              const p = repairPill(r);
              return (
                <article key={r.id} style={sx(`${card};padding:16px 18px;display:flex;flex-direction:column;gap:10px`)}>
                  <div style={sx('display:flex;justify-content:space-between;align-items:center;gap:8px')}>
                    <span style={sx('font-size:12px;color:#5F6368')}>{r.cat} · {r.date} 접수</span>
                    <Pill bg={p[0]} fg={p[1]}>{r.step === 4 && !r.settled ? '정산 중' : STEP_LABELS[r.step - 1]}</Pill>
                  </div>
                  <span style={sx('font-size:15px;font-weight:700')}>{r.title}</span>
                  <Segs step={r.step} />
                  <div style={sx('display:grid;grid-template-columns:repeat(4,minmax(0,1fr));font-size:11px;color:#5F6368')}><span>접수</span><span>임대인 확인</span><span>수리 예정</span><span style={sx('text-align:right')}>완료</span></div>
                  <span style={sx('font-size:13px;color:#17191C;background:#F4F3EF;border-radius:10px;padding:9px 12px')}>{repairNote(r, paid)}</span>
                  {tenantShare(r) > 0 && !paid.includes('repair:' + r.id) && (
                    <button onClick={go('pay')} style={sx('height:40px;border:none;border-radius:12px;background:#17191C;color:#fff;font-size:13px;font-weight:700')}>납부 탭에서 내기</button>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {tab === 'repair' && newOpen && (
          <div style={sx('display:flex;flex-direction:column;gap:14px')}>
            <div style={sx('display:flex;align-items:center;gap:8px')}>
              <BackBtn onClick={() => setNewOpen(false)} />
              <h1 style={sx('margin:0;font-size:20px;font-weight:800')}>새 수리 요청</h1>
            </div>
            <div style={sx('display:flex;flex-direction:column;gap:8px')}>
              <span style={sx('font-size:13px;font-weight:700')}>어떤 문제인가요?</span>
              <div style={sx('display:flex;flex-wrap:wrap;gap:8px')}>
                {REPAIR_CATS.map((c) => <Chip key={c} on={form.cat === c} onClick={() => setForm((f) => ({ ...f, cat: c }))}>{c}</Chip>)}
              </div>
            </div>
            <div style={sx('display:flex;flex-direction:column;gap:8px')}>
              <span style={sx('font-size:13px;font-weight:700')}>사진 <span style={sx('font-weight:400;color:#5F6368')}>{form.photos}/4</span></span>
              <div style={sx('display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px')}>
                {Array.from({ length: form.photos }, (_, k) => (
                  <div key={k} style={sx('aspect-ratio:1;border-radius:12px;background:#D9D5CC;color:#5F5A50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11px')}>
                    <Icon name="photo" size={22} sw={1.6} />사진 {k + 1}
                  </div>
                ))}
                {form.photos < 4 && (
                  <button onClick={() => setForm((f) => ({ ...f, photos: f.photos + 1 }))} aria-label="사진 추가" style={sx('aspect-ratio:1;border-radius:12px;border:1.5px dashed #B9B4A8;background:#fff;color:#0B6E5A;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11px;font-weight:600;padding:0')}>
                    <Icon name="camera" size={22} />촬영
                  </button>
                )}
              </div>
            </div>
            <label style={sx('display:flex;flex-direction:column;gap:8px')}>
              <span style={sx('font-size:13px;font-weight:700')}>자세한 내용</span>
              <textarea value={form.desc} onChange={(e) => setForm((f) => ({ ...f, desc: e.target.value }))} rows={4} placeholder="언제부터, 어디에서, 어떤 증상인지 적어주세요" style={sx('border:1px solid #DAD7CF;border-radius:14px;padding:12px 14px;font-size:14px;resize:none;background:#fff;color:#17191C;line-height:1.5')} />
            </label>
            <div style={sx('display:flex;flex-direction:column;gap:8px')}>
              <span style={sx('font-size:13px;font-weight:700')}>방문 가능한 시간</span>
              <div style={sx('display:flex;flex-wrap:wrap;gap:8px')}>
                {SLOTS.map((c) => <Chip key={c} on={form.slot === c} onClick={() => setForm((f) => ({ ...f, slot: c }))}>{c}</Chip>)}
              </div>
            </div>
            <div style={sx('background:#fff;border-radius:16px;padding:14px 16px;display:flex;align-items:center;gap:12px')}>
              <span style={sx('flex:1;display:flex;flex-direction:column;gap:2px')}><span style={sx('font-size:14px;font-weight:600')}>긴급 수리예요</span><span style={sx('font-size:12px;color:#5F6368')}>누수, 정전, 난방 고장처럼 바로 봐야 할 때</span></span>
              <Toggle on={form.urgent} onClick={() => setForm((f) => ({ ...f, urgent: !f.urgent }))} label="긴급 수리" onColor="#C2410C" />
            </div>
            <button onClick={() => { actions.tenantSubmitRepair(form); setNewOpen(false); }} style={sx('height:54px;border:none;border-radius:16px;background:#0B6E5A;color:#fff;font-size:16px;font-weight:700')}>임대인에게 보내기</button>
          </div>
        )}

        {/* ───── 내 집 ───── */}
        {tab === 'more' && (
          <div style={sx('display:flex;flex-direction:column;gap:14px')}>
            <h1 style={sx('margin:0;font-size:22px;font-weight:800')}>내 집</h1>
            <section style={sx(`${card};padding:18px;display:flex;flex-direction:column;gap:12px`)}>
              {[
                ['계약 기간', state.renew === 'accepted' ? '2025.09.01 ~ 2029.08.31' : '2025.09.01 ~ 2027.08.31'],
                ['보증금', '10,000,000원'],
                ['월세', '550,000원 · 매월 10일'],
                ['임대인', '김정숙'],
              ].map(([k, v]) => (
                <div key={k} style={sx('display:flex;justify-content:space-between;font-size:13px')}><span style={sx('color:#5F6368')}>{k}</span><span style={sx('font-weight:600')}>{v}</span></div>
              ))}
              <button style={sx('height:46px;border:1px solid #DAD7CF;border-radius:12px;background:#fff;font-size:14px;font-weight:600;color:#17191C')}>전자계약서 보기</button>
            </section>
            <section style={sx(`${card};padding:4px 18px`)}>
              {[
                ['입주 상태 기록', '사진 18장 · 퇴실 때 보증금 분쟁을 막아줘요'],
                ['임대인과 대화', '개인 번호 없이 앱 안에서 연락해요'],
                ['계약 만기 알림', '만기 3개월·1개월 전에 알려드려요'],
                ['퇴실 신청', '퇴실 점검 일정과 보증금 반환을 함께 관리해요'],
              ].map(([t, d], k, arr) => (
                <button key={t} style={sx(`width:100%;display:flex;align-items:center;gap:12px;border:none;background:none;padding:14px 0;${k < arr.length - 1 ? 'border-bottom:1px solid #EFEDE8;' : ''}text-align:left;color:#17191C`)}>
                  <span style={sx('flex:1;display:flex;flex-direction:column;gap:2px')}><span style={sx('font-size:14px;font-weight:600')}>{t}</span><span style={sx('font-size:12px;color:#5F6368')}>{d}</span></span>
                  <Icon name="chevron" size={18} sw={2} color="#5F6368" />
                </button>
              ))}
            </section>
          </div>
        )}
      </main>

      <PhoneToast side="tenant" bottom={92} />

      <nav aria-label="하단 메뉴" style={sx('display:grid;grid-template-columns:repeat(4,minmax(0,1fr));background:#fff;border-top:1px solid #E6E4DE;padding:6px 8px 18px')}>
        {[['home', 'home', '홈'], ['pay', 'card', '납부'], ['repair', 'wrench', '수리'], ['more', 'doc', '내 집']].map(([id, icon, label]) => (
          <button key={id} onClick={go(id)} style={sx(`border:none;background:none;height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:11px;font-weight:600;color:${navColor(id)}`)}>
            <Icon name={icon} size={22} />{label}
          </button>
        ))}
      </nav>
    </div>
  );
}
