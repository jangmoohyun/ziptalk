import { useEffect, useState } from 'react';
import { useStore } from './store.jsx';
import Tenant from './Tenant.jsx';
import Landlord from './Landlord.jsx';

const PHONE_W = 390 + 24; // 화면 390 + 베젤
const PHONE_H = 844 + 24;
const LOG_W = 300;
const GAP = 36;
const STAGE_W = PHONE_W * 2 + LOG_W + GAP * 2;
const LABEL_H = 72;
const STAGE_H = PHONE_H + LABEL_H; // 폰 위 라벨 포함

function useLayout() {
  const get = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w < 980) return { mobile: true, scale: Math.min(1, (w - 56) / PHONE_W) };
    return { mobile: false, scale: Math.min(1, (h - 120) / STAGE_H, (w - 48) / STAGE_W) };
  };
  const [layout, setLayout] = useState(get);
  useEffect(() => {
    const on = () => setLayout(get());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return layout;
}

function Phone({ side, role, sub, children }) {
  const { state } = useStore();
  const t = state.toasts[side];
  return (
    <div className="phone-col">
      <div className={`phone-label ${side}`}>
        <span className="role-badge">{role}</span>
        <span className="role-sub">{side === 'tenant' ? '왼쪽 화면' : '오른쪽 화면'} · {sub}</span>
      </div>
      <div className="phone">
        {t && <span className={`ring ${side}`} key={t.id} />}
        <div className="phone-screen">{children}</div>
      </div>
    </div>
  );
}

function EventLog() {
  const { state, actions } = useStore();
  return (
    <aside className="log">
      <div className="log-head">
        <div>
          <strong>실시간 연동 기록</strong>
          <span>한쪽에서 한 행동이 다른 쪽에 바로 반영돼요</span>
        </div>
        <button onClick={actions.reset} className="reset">처음부터</button>
      </div>
      {state.log.length === 0 ? (
        <div className="log-empty">
          <p>이렇게 시연해 보세요</p>
          <ol>
            <li><b>임차인</b> 납부 탭 → 월세 납부 → 임대인 수납 현황이 올라가요</li>
            <li><b>임차인</b> 수리 → 새 요청 → 임대인 202호에 ‘새 접수’가 떠요</li>
            <li><b>임대인</b> 해솔빌라 → 202호 → 하자 → 단계 변경 → 임차인 진행 바가 움직여요</li>
            <li><b>임대인</b> 공지 보내기 → 임차인 종 아이콘에 새 공지, 읽으면 읽음 수 반영</li>
            <li><b>임대인</b> 202호 → 납부 요청 / 계약 탭 재계약 제안 → 임차인 홈에 알림 카드</li>
          </ol>
        </div>
      ) : (
        <ul className="log-list">
          {state.log.map((e) => (
            <li key={e.id} className={`log-item ${e.from}`}>
              <div className="log-meta">
                <span className="dir">{e.from === 'tenant' ? '임차인 → 임대인' : '임대인 → 임차인'}</span>
                <span className="time">{e.time}</span>
              </div>
              <div className="log-text">{e.text}</div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

export default function App() {
  const { mobile, scale } = useLayout();

  const tenant = <Phone side="tenant" role="임차인" sub="이서연 · 해솔빌라 202호"><Tenant /></Phone>;
  const landlord = <Phone side="landlord" role="임대인" sub="김정숙 · 건물 2곳"><Landlord /></Phone>;

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <span className="logo">집</span>
          <div>
            <h1>집톡 실시간 데모</h1>
            <p>
              <span className="role-inline tenant">왼쪽 · 임차인</span>
              <span className="role-sep">/</span>
              <span className="role-inline landlord">오른쪽 · 임대인</span>
              — 한쪽 행동이 다른쪽에 바로 반영돼요
            </p>
          </div>
        </div>
      </header>

      {mobile ? (
        <div className="stack">
          {[tenant, <EventLog key="log" />, landlord].map((el, k) => (
            <div key={k} style={k === 1 ? { width: '100%', maxWidth: PHONE_W } : { width: PHONE_W * scale, height: (PHONE_H + LABEL_H) * scale }}>
              {k === 1 ? el : <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: PHONE_W }}>{el}</div>}
            </div>
          ))}
        </div>
      ) : (
        <div className="stage-wrap" style={{ width: STAGE_W * scale, height: STAGE_H * scale }}>
          <div className="stage" style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})`, gap: GAP, gridTemplateColumns: `${PHONE_W}px ${LOG_W}px ${PHONE_W}px` }}>
            {tenant}
            <EventLog />
            {landlord}
          </div>
        </div>
      )}
    </div>
  );
}
