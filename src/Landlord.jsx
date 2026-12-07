import { useState } from 'react';
import { useStore } from './store.jsx';
import { BUILDINGS, ME, NOTICE_CAT, NOTICE_TEMPLATES, STEP_LABELS, won, toNum, isIssueOpen } from './data.js';
import { sx, Icon, Toggle, Chip, Segmented, BackBtn, Pill, PhoneToast } from './ui.jsx';

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0) + '%';
const card = 'background:#fff;border-radius:20px';

function payInfo(u) {
  if (u.vacant) return ['공실', '공실', '#EEF0F3', '#3B4250'];
  if (u.pay === 'paid') return ['12월 납부 완료', '납부 완료', '#E3F1EC', '#0B6E5A'];
  if (u.pay === 'late') return ['미납 · 3일 연체', '미납 3일', '#FCE4E2', '#B42318'];
  if (u.auto) return ['자동이체 예정 · 12월 10일', '자동이체', '#E1EEFB', '#1D5FA8'];
  return ['납부 대기 · D-2', '대기 D-2', '#EEF0F3', '#3B4250'];
}
function statusOf(i) {
  if (i.step === 4 && !i.settled) return ['정산 필요', '#FDF0E1', '#9A3F07'];
  if (i.step === 4) return ['완료', '#E3F1EC', '#0B6E5A'];
  if (i.step === 3) return ['수리 예정', '#E1EEFB', '#1D5FA8'];
  if (i.step === 2) return ['확인함', '#EEF0F3', '#3B4250'];
  return ['새 접수', '#FCE4E2', '#B42318'];
}

const OPTS = [
  { id: 'owner', label: '임대인 부담', sub: '제가 부담할게요' },
  { id: 'tenant', label: '임차인에게 청구', sub: '임차인 납부 탭에 바로 올라가요' },
  { id: 'split', label: '반씩 나눠서 부담', sub: '임차인 몫이 납부 탭에 바로 올라가요' },
];

const emptyDraft = () => ({ cat: '', title: '', when: '', body: '', target: 'all', picks: [], push: true });

export default function Landlord() {
  const { state, actions } = useStore();
  const [view, setView] = useState('buildings');
  const [bId, setBId] = useState('b1');
  const [bTab, setBTab] = useState('units');
  const [uId, setUId] = useState(ME);
  const [uTab, setUTab] = useState('pay');
  const [issueId, setIssueId] = useState('i1');
  const [draft, setDraft] = useState(emptyDraft);
  const patchDraft = (p) => setDraft((d) => ({ ...d, ...p }));

  const { units, issues, notices, reminded } = state;
  const openOf = (unitId) => issues.filter((i) => i.unit === unitId && isIssueOpen(i)).length;
  const stat = (us) => {
    const occ = us.filter((u) => !u.vacant);
    const paid = occ.filter((u) => u.pay === 'paid');
    return {
      occ: occ.length, vacant: us.length - occ.length, paid: paid.length,
      wait: occ.filter((u) => u.pay === 'wait').length, late: occ.filter((u) => u.pay === 'late').length,
      exp: occ.reduce((a, u) => a + u.rent, 0), col: paid.reduce((a, u) => a + u.rent, 0),
      open: us.reduce((a, u) => a + openOf(u.id), 0),
    };
  };
  const all = stat(units);
  const hasNewIssue = issues.some((i) => i.step === 1);

  const B = BUILDINGS.find((b) => b.id === bId);
  const bUnits = units.filter((u) => u.b === bId);
  const bs = stat(bUnits);
  const bNotices = notices.filter((n) => n.b === bId);
  const occUnits = bUnits.filter((u) => !u.vacant);
  const floors = [...new Set(bUnits.map((u) => u.floor))].sort((a, b) => b - a);

  const U = units.find((u) => u.id === uId);
  const UB = BUILDINGS.find((b) => b.id === U.b);
  const uIssues = issues.filter((i) => i.unit === U.id);

  const I = issues.find((i) => i.id === issueId) || issues[0];
  const IU = units.find((u) => u.id === I.unit);
  const IB = BUILDINGS.find((b) => b.id === IU.b);

  const openUnit = (u) => { setUId(u.id); setUTab('pay'); setView('unit'); };
  const openIssue = (i) => { setIssueId(i.id); setView('issue'); };

  return (
    <div style={sx('width:390px;height:844px;box-sizing:border-box;background:#F4F3EF;color:#17191C;display:flex;flex-direction:column;overflow:hidden;position:relative')}>
      {/* ───── 1. 건물 목록 ───── */}
      {view === 'buildings' && (
        <div style={sx('flex:1;min-height:0;display:flex;flex-direction:column')}>
          <header style={sx('padding:20px 20px 10px;display:flex;align-items:center;justify-content:space-between;gap:12px')}>
            <div style={sx('display:flex;flex-direction:column;gap:2px')}>
              <span style={sx('font-size:12px;color:#5F6368')}>임대인 · 김정숙 님</span>
              <span style={sx('font-size:20px;font-weight:800')}>내 건물 {BUILDINGS.length}곳</span>
            </div>
            <button aria-label="알림" style={sx(`width:44px;height:44px;border-radius:22px;border:1px solid ${hasNewIssue ? '#C2410C' : '#E2DFD8'};background:${hasNewIssue ? '#FFF1EB' : '#fff'};color:#17191C;display:flex;align-items:center;justify-content:center;position:relative;padding:0`)}>
              <Icon name="bell" />
              {hasNewIssue && <span className="dot-pulse" style={sx('position:absolute;top:6px;right:7px;width:12px;height:12px;border-radius:6px;background:#C2410C;border:2px solid #fff')} />}
            </button>
          </header>
          <main style={sx('flex:1;overflow-y:auto;padding:6px 20px 28px;display:flex;flex-direction:column;gap:14px')}>
            <section style={sx('background:#17191C;color:#fff;border-radius:22px;padding:20px;display:flex;flex-direction:column;gap:12px')}>
              <span style={sx('font-size:13px;color:#C9CCD1')}>12월 월세 수납 · 전체 {units.length}세대</span>
              <div style={sx('display:flex;align-items:baseline;gap:6px;flex-wrap:wrap')}><span style={sx('font-size:28px;font-weight:800')}>{won(all.col)}</span><span style={sx('font-size:13px;color:#C9CCD1')}>/ {won(all.exp)}</span></div>
              <div style={sx('height:6px;border-radius:3px;background:#3A3D42;display:flex')}><span style={sx(`width:${pct(all.col, all.exp)};border-radius:3px;background:#5CC9A7;transition:width .6s`)} /></div>
              <div style={sx('display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding-top:4px')}>
                {[['납부 완료', all.paid + '세대', '#fff'], ['납부 대기', all.wait + '세대', '#fff'], ['미납', all.late + '세대', '#FF9C7A'], ['처리할 하자', all.open + '건', '#F5B544']].map(([k, v, c]) => (
                  <div key={k} style={sx('display:flex;flex-direction:column;gap:2px')}><span style={sx('font-size:11px;color:#C9CCD1')}>{k}</span><span style={sx(`font-size:17px;font-weight:700;color:${c}`)}>{v}</span></div>
                ))}
              </div>
            </section>

            <h2 style={sx('margin:4px 0 0;font-size:15px;font-weight:700')}>건물 목록</h2>
            {BUILDINGS.map((b) => {
              const us = units.filter((u) => u.b === b.id);
              const st = stat(us);
              return (
                <button key={b.id} onClick={() => { setBId(b.id); setBTab('units'); setView('building'); }} style={sx(`text-align:left;border:none;${card};padding:16px 18px;display:flex;flex-direction:column;gap:12px;color:#17191C`)}>
                  <span style={sx('display:flex;align-items:center;gap:12px;width:100%')}>
                    <span style={sx('width:44px;height:44px;border-radius:14px;background:#E3F1EC;color:#0B6E5A;display:flex;align-items:center;justify-content:center;flex-shrink:0')}><Icon name="building" size={22} /></span>
                    <span style={sx('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}>
                      <span style={sx('font-size:17px;font-weight:800')}>{b.addr}</span>
                      <span style={sx('font-size:12px;color:#5F6368')}>{b.nick} · {us.length}세대</span>
                    </span>
                    <Icon name="chevron" size={18} sw={2} color="#5F6368" style={{ flexShrink: 0 }} />
                  </span>
                  <span style={sx('display:flex;flex-direction:column;gap:6px;width:100%')}>
                    <span style={sx('display:flex;justify-content:space-between;font-size:12px;color:#5F6368')}><span>12월 수납</span><span style={sx('font-weight:700;color:#17191C')}>{won(st.col)} / {won(st.exp)}</span></span>
                    <span style={sx('height:5px;border-radius:3px;background:#E6E4DE;display:flex')}><span style={sx(`width:${pct(st.col, st.exp)};border-radius:3px;background:#0B6E5A;transition:width .6s`)} /></span>
                  </span>
                  <span style={sx('display:flex;gap:6px;flex-wrap:wrap')}>
                    {st.late > 0 && <Pill bg="#FCE4E2" fg="#B42318">미납 {st.late}세대</Pill>}
                    {st.open > 0 && <Pill bg="#FDF0E1" fg="#9A3F07">하자 {st.open}건</Pill>}
                    {st.vacant > 0 && <Pill bg="#EEF0F3" fg="#3B4250">공실 {st.vacant}</Pill>}
                  </span>
                </button>
              );
            })}
            <button style={sx('height:52px;border:1.5px dashed #B9B4A8;border-radius:16px;background:none;color:#0B6E5A;font-size:14px;font-weight:700')}>+ 건물 추가하기</button>
          </main>
        </div>
      )}

      {/* ───── 2. 건물 상세 ───── */}
      {view === 'building' && (
        <div style={sx('flex:1;min-height:0;display:flex;flex-direction:column')}>
          <header style={sx('padding:12px 20px 0;display:flex;flex-direction:column;gap:6px')}>
            <div style={sx('display:flex;justify-content:space-between;align-items:center')}>
              <BackBtn onClick={() => setView('buildings')} label="건물 목록으로" />
              <button onClick={() => { setDraft(emptyDraft()); setView('compose'); }} style={sx('height:40px;border:none;border-radius:12px;background:#0B6E5A;color:#fff;font-size:13px;font-weight:700;padding:0 14px;display:flex;align-items:center;gap:6px')}>
                <Icon name="megaphone" size={16} sw={2} />공지 보내기
              </button>
            </div>
            <span style={sx('font-size:12px;color:#5F6368')}>{B.nick} · {bUnits.length}세대{bs.vacant ? ' · 공실 ' + bs.vacant : ''}</span>
            <h1 style={sx('margin:0;font-size:24px;font-weight:800')}>{B.addr}</h1>
            <div style={sx('margin-top:8px')}>
              <Segmented items={[['units', '호실 ' + bUnits.length], ['notice', '공지 ' + bNotices.length]]} value={bTab} onChange={setBTab} />
            </div>
          </header>
          <main style={sx('flex:1;overflow-y:auto;padding:14px 20px 28px;display:flex;flex-direction:column;gap:14px')}>
            {bTab === 'units' && (
              <>
                <div style={sx('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px')}>
                  {[['12월 수납', `${bs.paid}/${bs.occ}세대`, '#17191C'], ['미납', bs.late + '세대', '#B42318'], ['처리할 하자', bs.open + '건', '#9A3F07']].map(([k, v, c]) => (
                    <div key={k} style={sx('background:#fff;border-radius:14px;padding:10px 12px;display:flex;flex-direction:column')}><span style={sx('font-size:11px;color:#5F6368')}>{k}</span><span style={sx(`font-size:14px;font-weight:800;color:${c}`)}>{v}</span></div>
                  ))}
                </div>
                {floors.map((f) => (
                  <div key={f} style={sx('display:flex;gap:10px;align-items:stretch')}>
                    <span style={sx('width:30px;flex-shrink:0;font-size:12px;font-weight:700;color:#5F6368;display:flex;align-items:center;justify-content:center;background:#E9E7E1;border-radius:10px')}>{f}층</span>
                    <div style={sx('flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px')}>
                      {bUnits.filter((u) => u.floor === f).map((u) => {
                        const p = payInfo(u);
                        const oc = openOf(u.id);
                        const isMe = u.id === ME;
                        return (
                          <button key={u.id} onClick={() => (u.vacant ? actions.toast('landlord', u.ho + ' 새 임차인 초대 링크를 복사했어요') : openUnit(u))}
                            className={isMe ? 'me-unit' : ''}
                            style={sx(`text-align:left;border:1.5px ${u.vacant ? 'dashed' : 'solid'} ${u.vacant ? '#B9B4A8' : isMe ? '#0B6E5A' : '#fff'};background:${u.vacant ? 'transparent' : '#fff'};border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:6px;color:#17191C;min-height:104px;position:relative`)}>
                            <span style={sx('display:flex;justify-content:space-between;align-items:center;width:100%')}>
                              <span style={sx('font-size:18px;font-weight:800')}>{u.ho}</span>
                              {oc > 0 && <Pill bg="#FDF0E1" fg="#9A3F07" size={11}>하자 {oc}</Pill>}
                            </span>
                            <span style={sx('font-size:12px;color:#5F6368')}>{u.vacant ? '입주자 모집 중' : u.tenant + ' · ' + won(u.rent)}</span>
                            <span style={sx('align-self:flex-start')}><Pill bg={p[2]} fg={p[3]} size={11}>{p[1]}</Pill></span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </>
            )}

            {bTab === 'notice' && (
              <>
                <button onClick={() => { setDraft(emptyDraft()); setView('compose'); }} style={sx('border:1.5px dashed #0B6E5A;background:#F0F8F5;border-radius:18px;padding:16px;display:flex;align-items:center;gap:12px;text-align:left;color:#17191C')}>
                  <span style={sx('width:40px;height:40px;border-radius:12px;background:#0B6E5A;color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0')}><Icon name="plus" size={20} sw={2.2} /></span>
                  <span style={sx('display:flex;flex-direction:column;gap:2px')}><span style={sx('font-size:15px;font-weight:700')}>새 공지 쓰기</span><span style={sx('font-size:12px;color:#5F6368')}>{B.addr} 임차인 {bs.occ}세대에게 한 번에 보내요</span></span>
                </button>
                {bNotices.map((n) => {
                  const c = NOTICE_CAT[n.cat] || NOTICE_CAT['기타'];
                  const target = n.all ? '전체 세대' : n.targets.map((id) => units.find((u) => u.id === id).ho).join(', ');
                  return (
                    <article key={n.id} className={n.date === '오늘' ? 'pop-in' : ''} style={sx(`${card};padding:16px 18px;display:flex;flex-direction:column;gap:8px`)}>
                      <div style={sx('display:flex;align-items:center;gap:6px')}>
                        <Pill bg={c[0]} fg={c[1]} size={11}>{n.cat}</Pill>
                        <span style={sx('font-size:12px;color:#5F6368')}>{n.date} · {target}</span>
                      </div>
                      <span style={sx('font-size:15px;font-weight:700')}>{n.title}</span>
                      <span style={sx('font-size:12px;font-weight:600;color:#33363B')}>{n.when || '일정 없음'}</span>
                      <span style={sx('font-size:13px;color:#5F6368;line-height:1.5;white-space:pre-wrap')}>{n.body}</span>
                      <div style={sx('display:flex;align-items:center;gap:8px;padding-top:4px')}>
                        <span style={sx('flex:1;height:5px;border-radius:3px;background:#E6E4DE;display:flex')}><span style={sx(`width:${pct(n.readBy.length, n.targets.length)};border-radius:3px;background:#0B6E5A;transition:width .6s`)} /></span>
                        <span style={sx('font-size:12px;font-weight:600;color:#33363B')}>{n.readBy.length}/{n.targets.length}세대 읽음</span>
                      </div>
                    </article>
                  );
                })}
              </>
            )}
          </main>
        </div>
      )}

      {/* ───── 3. 공지 작성 ───── */}
      {view === 'compose' && (() => {
        const recipients = draft.target === 'all' ? occUnits.length : draft.picks.length;
        const cantSend = !draft.title.trim() || !draft.body.trim() || recipients === 0;
        const send = () => {
          if (cantSend) return;
          const targets = draft.target === 'all' ? occUnits.map((u) => u.id) : draft.picks;
          actions.landlordSendNotice({ bId, cat: draft.cat, title: draft.title, when: draft.when, body: draft.body, all: draft.target === 'all', targets, push: draft.push });
          setBTab('notice');
          setView('building');
        };
        return (
          <div style={sx('flex:1;min-height:0;display:flex;flex-direction:column')}>
            <header style={sx('padding:12px 20px 4px;display:flex;align-items:center;gap:8px')}>
              <BackBtn onClick={() => setView('building')} label="닫기" />
              <div style={sx('display:flex;flex-direction:column')}>
                <h1 style={sx('margin:0;font-size:20px;font-weight:800')}>건물 공지 쓰기</h1>
                <span style={sx('font-size:12px;color:#5F6368')}>{B.addr} {B.nick}</span>
              </div>
            </header>
            <main style={sx('flex:1;overflow-y:auto;padding:10px 20px 28px;display:flex;flex-direction:column;gap:16px')}>
              <div style={sx('display:flex;flex-direction:column;gap:8px')}>
                <span style={sx('font-size:13px;font-weight:700')}>받는 사람</span>
                <Segmented items={[['all', '전체 ' + occUnits.length + '세대'], ['pick', '호실 선택']]} value={draft.target} onChange={(v) => patchDraft({ target: v })} />
                {draft.target === 'pick' && (
                  <div style={sx('display:flex;flex-wrap:wrap;gap:8px')}>
                    {occUnits.map((u) => {
                      const on = draft.picks.includes(u.id);
                      return <Chip key={u.id} on={on} onClick={() => patchDraft({ picks: on ? draft.picks.filter((x) => x !== u.id) : [...draft.picks, u.id] })}>{u.ho}{u.id === ME ? ' (데모)' : ''}</Chip>;
                    })}
                  </div>
                )}
              </div>
              <div style={sx('display:flex;flex-direction:column;gap:8px')}>
                <span style={sx('font-size:13px;font-weight:700')}>공지 종류 <span style={sx('font-weight:400;color:#5F6368')}>고르면 기본 문구가 채워져요</span></span>
                <div style={sx('display:flex;flex-wrap:wrap;gap:8px')}>
                  {Object.keys(NOTICE_TEMPLATES).map((c) => (
                    <Chip key={c} on={draft.cat === c} onClick={() => { const t = NOTICE_TEMPLATES[c]; patchDraft({ cat: c, title: t[0], when: t[1], body: t[2] }); }}>{c}</Chip>
                  ))}
                </div>
              </div>
              <label style={sx('display:flex;flex-direction:column;gap:8px')}>
                <span style={sx('font-size:13px;font-weight:700')}>제목</span>
                <input type="text" value={draft.title} onChange={(e) => patchDraft({ title: e.target.value })} placeholder="예: 인터넷 회선 공사 안내" style={sx('height:48px;border:1px solid #DAD7CF;border-radius:12px;padding:0 14px;font-size:15px;background:#fff;color:#17191C')} />
              </label>
              <label style={sx('display:flex;flex-direction:column;gap:8px')}>
                <span style={sx('font-size:13px;font-weight:700')}>일정 <span style={sx('font-weight:400;color:#5F6368')}>선택</span></span>
                <input type="text" value={draft.when} onChange={(e) => patchDraft({ when: e.target.value })} placeholder="예: 12월 12일(금) 13:00 ~ 15:00" style={sx('height:48px;border:1px solid #DAD7CF;border-radius:12px;padding:0 14px;font-size:15px;background:#fff;color:#17191C')} />
              </label>
              <label style={sx('display:flex;flex-direction:column;gap:8px')}>
                <span style={sx('font-size:13px;font-weight:700')}>내용</span>
                <textarea value={draft.body} onChange={(e) => patchDraft({ body: e.target.value })} rows={4} placeholder="임차인에게 알릴 내용을 적어주세요" style={sx('border:1px solid #DAD7CF;border-radius:14px;padding:12px 14px;font-size:14px;resize:none;background:#fff;color:#17191C;line-height:1.5')} />
              </label>
              <div style={sx('background:#fff;border-radius:16px;padding:14px 16px;display:flex;align-items:center;gap:12px')}>
                <span style={sx('flex:1;display:flex;flex-direction:column;gap:2px')}><span style={sx('font-size:14px;font-weight:600')}>푸시 알림도 보내기</span><span style={sx('font-size:12px;color:#5F6368')}>끄면 앱 공지함에만 올라가요</span></span>
                <Toggle on={draft.push} onClick={() => patchDraft({ push: !draft.push })} label="푸시 알림" />
              </div>
              <button onClick={send} disabled={cantSend} style={sx(`height:54px;border:none;border-radius:16px;background:${cantSend ? '#9AA5A1' : '#0B6E5A'};color:#fff;font-size:16px;font-weight:700`)}>
                {cantSend ? (recipients === 0 ? '받을 호실을 골라주세요' : '제목과 내용을 적어주세요') : recipients + '세대에 공지 보내기'}
              </button>
            </main>
          </div>
        );
      })()}

      {/* ───── 4. 호실 상세 ───── */}
      {view === 'unit' && (() => {
        const p = payInfo(U);
        const wasReminded = !!reminded[U.id];
        const payDetail = U.pay === 'paid' ? `${U.paidOn} 입금 확인 · 영수증 자동 발행` : U.pay === 'late' ? '납부일 12월 5일 · 아직 입금되지 않았어요' : U.auto ? '납부일 12월 10일 · 자동이체 설정됨' : '납부일 12월 10일 · 자동이체 미설정';
        const mgmtPaid = U.id === ME ? state.tenantPaid.includes('mgmt') : true;
        return (
          <div style={sx('flex:1;min-height:0;display:flex;flex-direction:column')}>
            <header style={sx('padding:12px 20px 0;display:flex;flex-direction:column;gap:6px')}>
              <BackBtn onClick={() => { setBId(U.b); setBTab('units'); setView('building'); }} label="건물로 돌아가기" />
              <span style={sx('font-size:12px;color:#5F6368')}>{UB.addr} · {UB.nick}</span>
              <h1 style={sx('margin:0;font-size:24px;font-weight:800')}>{U.ho}</h1>
              <span style={sx('font-size:13px;color:#5F6368')}>임차인 {U.tenant} · 월세 {won(U.rent)}</span>
              <div style={sx('margin-top:8px')}>
                <Segmented items={[['pay', '월세'], ['issue', '하자 ' + uIssues.length], ['contract', '계약']]} value={uTab} onChange={setUTab} />
              </div>
            </header>
            <main style={sx('flex:1;overflow-y:auto;padding:14px 20px 28px;display:flex;flex-direction:column;gap:14px')}>
              {uTab === 'pay' && (
                <>
                  <section style={sx(`${card};padding:18px;display:flex;flex-direction:column;gap:10px`)}>
                    <div style={sx('display:flex;justify-content:space-between;align-items:center')}>
                      <span style={sx('font-size:13px;color:#5F6368')}>12월 월세</span>
                      <Pill bg={p[2]} fg={p[3]}>{p[0]}</Pill>
                    </div>
                    <span style={sx('font-size:26px;font-weight:800')}>{won(U.rent)}</span>
                    <span style={sx('font-size:13px;color:#5F6368')}>{payDetail}</span>
                    {U.pay !== 'paid' && (
                      <button onClick={() => actions.landlordRemind(U.id)} disabled={wasReminded} style={sx(`height:48px;border:none;border-radius:14px;background:${wasReminded ? '#9AA5A1' : '#17191C'};color:#fff;font-size:14px;font-weight:700`)}>
                        {wasReminded ? '납부 요청 알림을 보냈어요' : '임차인에게 납부 요청 알림 보내기'}
                      </button>
                    )}
                  </section>
                  <section style={sx(`${card};padding:14px 18px 4px`)}>
                    <h2 style={sx('margin:0 0 4px;font-size:15px;font-weight:700')}>최근 납부 기록</h2>
                    {['11월', '10월', '9월'].map((m, k) => {
                      const lateOnce = U.pay === 'late' && k === 1;
                      return (
                        <div key={m} style={sx('display:flex;align-items:center;justify-content:space-between;padding:12px 0;border-top:1px solid #EFEDE8')}>
                          <span style={sx('display:flex;flex-direction:column')}><span style={sx('font-size:14px;font-weight:600')}>{m} 월세</span><span style={sx('font-size:12px;color:#5F6368')}>{m} {[10, 9, 10][k]}일 입금</span></span>
                          <span style={sx(`font-size:13px;font-weight:700;color:${lateOnce ? '#9A3F07' : '#0B6E5A'}`)}>{lateOnce ? '2일 늦음' : '정상 납부'}</span>
                        </div>
                      );
                    })}
                  </section>
                  <div style={sx('background:#fff;border-radius:16px;padding:14px 18px;display:flex;flex-direction:column;gap:2px')}>
                    <span style={sx('font-size:14px;font-weight:600')}>관리비 · 공과금 납부</span>
                    <span style={sx('font-size:12px;color:#5F6368')}>{mgmtPaid ? '관리비 70,000원 납부 · 전기·수도·난방 11월분도 모두 납부됨' : '관리비 70,000원 미납 · 12월 10일까지'}</span>
                  </div>
                </>
              )}
              {uTab === 'issue' && (
                <>
                  {uIssues.length === 0 && <div style={sx(`${card};padding:28px 18px;text-align:center;font-size:14px;color:#5F6368`)}>접수된 하자가 없어요</div>}
                  {uIssues.map((i) => {
                    const st = statusOf(i);
                    const summary = i.step === 4 && i.settled ? '정산 완료 · 수리비 ' + won(toNum(i.cost)) : i.step === 4 ? '수리 완료 · 수리비 부담을 정해주세요' : '사진 ' + i.photos + '장 · 방문 가능 ' + i.slot;
                    return (
                      <button key={i.id} onClick={() => openIssue(i)} className={i.isNew ? 'pop-in' : ''} style={sx(`text-align:left;border:none;${card};padding:16px 18px;display:flex;flex-direction:column;gap:8px;color:#17191C`)}>
                        <span style={sx('display:flex;justify-content:space-between;align-items:center;width:100%;gap:8px')}>
                          <span style={sx('font-size:12px;color:#5F6368')}>{i.cat} · {i.date} 접수{i.urgent ? ' · 긴급' : ''}</span>
                          <Pill bg={st[1]} fg={st[2]}>{st[0]}</Pill>
                        </span>
                        <span style={sx('font-size:15px;font-weight:700')}>{i.title}</span>
                        <span style={sx('font-size:12px;color:#5F6368')}>{summary}</span>
                      </button>
                    );
                  })}
                </>
              )}
              {uTab === 'contract' && (
                <>
                  <section style={sx(`${card};padding:18px;display:flex;flex-direction:column;gap:12px`)}>
                    {[['계약 기간', U.id === ME && state.renew === 'accepted' ? '2025.09.01 ~ 2029.08.31' : U.period], ['보증금', U.deposit], ['월세 · 납부일', won(U.rent) + ' · 매월 10일'], ['입금 계좌', '국민 ···1234']].map(([k, v]) => (
                      <div key={k} style={sx('display:flex;justify-content:space-between;font-size:13px')}><span style={sx('color:#5F6368')}>{k}</span><span style={sx('font-weight:600')}>{v}</span></div>
                    ))}
                  </section>
                  <section style={sx(`${card};padding:4px 18px`)}>
                    {[['전자계약서', '양측 서명 완료'], ['입주 상태 기록', '임차인이 올린 입주 당시 사진']].map(([t, d], k) => (
                      <button key={t} style={sx(`width:100%;display:flex;align-items:center;gap:12px;border:none;background:none;padding:14px 0;${k === 0 ? 'border-bottom:1px solid #EFEDE8;' : ''}text-align:left;color:#17191C`)}>
                        <span style={sx('flex:1;display:flex;flex-direction:column;gap:2px')}><span style={sx('font-size:14px;font-weight:600')}>{t}</span><span style={sx('font-size:12px;color:#5F6368')}>{d}</span></span>
                        <Icon name="chevron" size={18} sw={2} color="#5F6368" />
                      </button>
                    ))}
                  </section>
                  {(() => {
                    const r = U.id === ME ? state.renew : null;
                    const label = r === 'sent' ? '제안을 보냈어요 · 답변 대기 중' : r === 'accepted' ? '재계약 수락됨 · 2029.08.31까지' : r === 'declined' ? '임차인이 거절했어요 · 다시 제안하기' : '재계약 제안 보내기';
                    const disabled = r === 'sent' || r === 'accepted';
                    return (
                      <button onClick={() => !disabled && actions.landlordRenew(U.id)} disabled={disabled} style={sx(`height:52px;border:none;border-radius:16px;background:${disabled ? '#9AA5A1' : '#0B6E5A'};color:#fff;font-size:15px;font-weight:700`)}>{label}</button>
                    );
                  })()}
                </>
              )}
            </main>
          </div>
        );
      })()}

      {/* ───── 5. 하자 상세 ───── */}
      {view === 'issue' && (() => {
        const step = I.step;
        const cost = toNum(I.cost);
        const choice = I.choice;
        const half = Math.round(cost / 2);
        const SUBS = [`임차인이 ${I.date}에 접수`, '확인하면 임차인에게 알림이 가요', I.schedule || '기사·방문 일정을 등록해요', '수리 후 수리비를 정산해요'];
        const split = !choice ? '부담 방식을 골라주세요' : choice === 'owner' ? `임대인 ${won(cost)} · 임차인 0원` : choice === 'tenant' ? `임대인 0원 · 임차인 ${won(cost)}` : `임대인 ${won(cost - half)} · 임차인 ${won(half)}`;
        const noChoice = !choice || !cost;
        return (
          <div style={sx('flex:1;min-height:0;display:flex;flex-direction:column')}>
            <header style={sx('padding:12px 20px 0;display:flex;flex-direction:column;gap:6px')}>
              <BackBtn onClick={() => { setUId(I.unit); setBId(IU.b); setUTab('issue'); setView('unit'); }} label="호실로 돌아가기" />
              <span style={sx('font-size:12px;color:#5F6368')}>{IB.addr} {IU.ho} · {I.cat} · {I.date} 접수</span>
              <div style={sx('display:flex;align-items:center;gap:8px;flex-wrap:wrap')}>
                <h1 style={sx('margin:0;font-size:21px;font-weight:800')}>{I.title}</h1>
                {I.urgent && <Pill bg="#C2410C" fg="#fff">긴급</Pill>}
              </div>
            </header>
            <main style={sx('flex:1;overflow-y:auto;padding:14px 20px 28px;display:flex;flex-direction:column;gap:14px')}>
              <div style={sx('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px')}>
                {Array.from({ length: I.photos }, (_, k) => (
                  <div key={k} style={sx('aspect-ratio:1;border-radius:14px;background:#D9D5CC;color:#5F5A50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11px')}>
                    <Icon name="photo" size={22} sw={1.6} />임차인 사진 {k + 1}
                  </div>
                ))}
              </div>
              <div style={sx('background:#fff;border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:4px')}>
                <span style={sx('font-size:12px;color:#5F6368')}>임차인 {IU.tenant} · 방문 가능 {I.slot}</span>
                <span style={sx('font-size:14px;line-height:1.5')}>{I.desc}</span>
              </div>

              <section style={sx(`${card};padding:16px 18px;display:flex;flex-direction:column;gap:12px`)}>
                <h2 style={sx('margin:0;font-size:15px;font-weight:700')}>진행 상태</h2>
                {STEP_LABELS.map((label, k) => (
                  <div key={label} style={sx('display:flex;align-items:center;gap:12px')}>
                    <span style={sx(`width:24px;height:24px;border-radius:12px;background:${k + 1 <= step ? '#0B6E5A' : '#C9CCD1'};color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0;transition:background .4s`)}>{k + 1}</span>
                    <span style={sx('display:flex;flex-direction:column')}><span style={sx(`font-size:14px;font-weight:600;color:${k + 1 <= step ? '#17191C' : '#6B6F75'}`)}>{label}</span><span style={sx('font-size:12px;color:#5F6368')}>{SUBS[k]}</span></span>
                  </div>
                ))}
                {step < 4 && (
                  <button onClick={() => actions.landlordAdvance(I.id)} style={sx('height:48px;border:1px solid #0B6E5A;border-radius:14px;background:#fff;color:#0B6E5A;font-size:14px;font-weight:700')}>
                    '{STEP_LABELS[step]}'(으)로 변경하기
                  </button>
                )}
              </section>

              <section style={sx(`${card};padding:16px 18px;display:flex;flex-direction:column;gap:12px`)}>
                <h2 style={sx('margin:0;font-size:15px;font-weight:700')}>수리비 정산</h2>
                {step < 4 && <span style={sx('font-size:13px;color:#5F6368;line-height:1.5')}>수리가 완료되면 수리비를 입력하고 누가 부담할지 정할 수 있어요.</span>}
                {step === 4 && !I.settled && (
                  <>
                    <div style={sx('display:flex;flex-direction:column;gap:8px')}>
                      <label style={sx('display:flex;flex-direction:column;gap:6px')}>
                        <span style={sx('font-size:12px;color:#5F6368')}>수리비</span>
                        <span style={sx('display:flex;align-items:center;border:1px solid #DAD7CF;border-radius:12px;padding:0 12px;height:48px;gap:4px;background:#fff;width:100%;box-sizing:border-box')}>
                          <input type="text" inputMode="numeric" value={cost ? cost.toLocaleString('ko-KR') : ''} placeholder="0" onChange={(e) => actions.landlordSetCost(I.id, e.target.value)} style={sx('flex:1;min-width:0;border:none;outline:none;font-size:17px;font-weight:700;color:#17191C;background:none')} />
                          <span style={sx('font-size:14px;color:#5F6368;flex-shrink:0')}>원</span>
                        </span>
                      </label>
                      <button type="button" style={sx('width:100%;height:44px;padding:0 12px;border:1.5px dashed #B9B4A8;border-radius:12px;background:#fff;color:#0B6E5A;font-size:13px;font-weight:700')}>영수증 첨부</button>
                    </div>
                    <div style={sx('display:flex;flex-direction:column;gap:8px')}>
                      <span style={sx('font-size:12px;color:#5F6368')}>누가 부담하나요?</span>
                      {OPTS.map((o) => {
                        const on = choice === o.id;
                        return (
                          <button key={o.id} onClick={() => actions.landlordChoose(I.id, o.id)} aria-pressed={on} style={sx(`text-align:left;border:1.5px solid ${on ? '#0B6E5A' : '#DAD7CF'};background:${on ? '#F0F8F5' : '#fff'};border-radius:14px;padding:12px 14px;display:flex;align-items:center;gap:12px;color:#17191C`)}>
                            <span style={sx(`width:20px;height:20px;border-radius:10px;border:2px solid ${on ? '#0B6E5A' : '#DAD7CF'};display:flex;align-items:center;justify-content:center;flex-shrink:0`)}><span style={sx(`width:10px;height:10px;border-radius:5px;background:${on ? '#0B6E5A' : 'transparent'}`)} /></span>
                            <span style={sx('flex:1;display:flex;flex-direction:column')}><span style={sx('font-size:14px;font-weight:700')}>{o.label}</span><span style={sx('font-size:12px;color:#5F6368')}>{o.sub}</span></span>
                          </button>
                        );
                      })}
                    </div>
                    <div style={sx('background:#F4F3EF;border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:4px')}>
                      <span style={sx('font-size:13px;font-weight:700')}>{split}</span>
                      <span style={sx('font-size:12px;color:#5F6368;line-height:1.5')}>노후·자연 마모는 보통 임대인이, 임차인 과실로 생긴 고장은 임차인이 부담해요.</span>
                    </div>
                    <button onClick={() => actions.landlordSettle(I.id)} disabled={noChoice} style={sx(`height:52px;border:none;border-radius:16px;background:${noChoice ? '#9AA5A1' : '#0B6E5A'};color:#fff;font-size:15px;font-weight:700`)}>정산 확정하기</button>
                  </>
                )}
                {step === 4 && I.settled && (
                  <div className="pop-in" style={sx('display:flex;align-items:center;gap:12px')}>
                    <span style={sx('width:40px;height:40px;border-radius:20px;background:#E3F1EC;color:#0B6E5A;display:flex;align-items:center;justify-content:center;flex-shrink:0')}><Icon name="check" size={20} sw={2.4} /></span>
                    <span style={sx('display:flex;flex-direction:column;gap:2px')}>
                      <span style={sx('font-size:15px;font-weight:700')}>{choice === 'owner' ? `임대인 부담 · ${won(cost)}` : choice === 'tenant' ? `임차인에게 ${won(cost)} 청구` : `반씩 부담 · 임차인 ${won(half)}`}</span>
                      <span style={sx('font-size:12px;color:#5F6368')}>{choice === 'owner' ? '임차인에게 정산 결과를 알렸어요' : '임차인 납부 탭에 청구가 올라갔어요'}</span>
                    </span>
                  </div>
                )}
              </section>
            </main>
          </div>
        );
      })()}

      <PhoneToast side="landlord" bottom={28} />
    </div>
  );
}
