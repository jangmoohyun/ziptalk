import { useEffect } from 'react';
import { useStore } from './store.jsx';

// 디자인 원본의 인라인 CSS 문자열을 그대로 옮겨 쓰기 위한 헬퍼: sx("display:flex;gap:8px")
export function sx(str) {
  const o = {};
  for (const decl of str.split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const k = decl.slice(0, i).trim();
    if (!k) continue;
    o[k.startsWith('--') ? k : k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = decl.slice(i + 1).trim();
  }
  return o;
}

const PATHS = {
  bell: <><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  building: <path d="M5 21V4h10v17M15 9h4v12M3 21h18M8 8h1M11 8h1M8 12h1M11 12h1M8 16h1M11 16h1" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  back: <path d="m15 6-6 6 6 6" />,
  megaphone: <><path d="M4 10v4h3l7 4V6l-7 4z" /><path d="M18 9a4 4 0 0 1 0 6" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12 5 5 9-10" />,
  photo: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  card: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h4" /></>,
  wrench: <path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.7 6.3 21l6.3-6.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4z" />,
  doc: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h7M9 17h5" /></>,
  bolt: <path d="M13 3 5 14h6l-1 7 8-11h-6z" />,
  drop: <path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" />,
  flame: <path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-5 1-8z" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
};

export function Icon({ name, size = 20, sw = 1.8, color = 'currentColor', style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
      {PATHS[name]}
    </svg>
  );
}

export function Toggle({ on, onClick, label, onColor = '#0B6E5A' }) {
  return (
    <button onClick={onClick} aria-pressed={on} aria-label={label} style={sx(`width:52px;height:32px;border-radius:16px;border:none;padding:3px;background:${on ? onColor : '#B9BDC3'};display:flex;justify-content:${on ? 'flex-end' : 'flex-start'};flex-shrink:0;transition:background .2s`)}>
      <span style={sx('width:26px;height:26px;border-radius:13px;background:#fff;display:block')} />
    </button>
  );
}

// 회색 바탕 세그먼트 탭
export function Segmented({ items, value, onChange }) {
  return (
    <div style={sx(`display:grid;grid-template-columns:repeat(${items.length},minmax(0,1fr));gap:4px;background:#E9E7E1;border-radius:14px;padding:4px`)}>
      {items.map(([id, label]) => {
        const on = value === id;
        return (
          <button key={id} onClick={() => onChange(id)} aria-pressed={on} style={sx(`height:40px;border:none;border-radius:10px;background:${on ? '#fff' : 'transparent'};color:${on ? '#17191C' : '#5F6368'};font-size:13px;font-weight:700`)}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function Chip({ on, onClick, children }) {
  return (
    <button onClick={onClick} aria-pressed={on} style={sx(`height:40px;padding:0 14px;border-radius:999px;border:1px solid ${on ? '#0B6E5A' : '#DAD7CF'};background:${on ? '#0B6E5A' : '#fff'};color:${on ? '#fff' : '#17191C'};font-size:13px;font-weight:600`)}>
      {children}
    </button>
  );
}

export function BackBtn({ onClick, label = '뒤로' }) {
  return (
    <button onClick={onClick} aria-label={label} style={sx('width:44px;height:44px;border:none;background:none;padding:0;margin-left:-10px;color:#17191C;display:flex;align-items:center;justify-content:center')}>
      <Icon name="back" size={22} sw={2} />
    </button>
  );
}

export function Pill({ bg, fg, children, size = 12 }) {
  return <span style={sx(`font-size:${size}px;font-weight:700;padding:3px 9px;border-radius:999px;background:${bg};color:${fg};white-space:nowrap`)}>{children}</span>;
}

// 각 폰 안의 토스트. 공유 상태의 toasts[side]를 보고 3.6초 뒤 사라집니다.
export function PhoneToast({ side, bottom }) {
  const { state, actions } = useStore();
  const t = state.toasts[side];
  useEffect(() => {
    if (!t) return;
    const h = setTimeout(() => actions.clearToast(side, t.id), 3600);
    return () => clearTimeout(h);
  }, [t, side, actions]);
  if (!t) return null;
  const accent = side === 'tenant' ? '#0B6E5A' : '#C2410C';
  return (
    <div
      key={t.id}
      role="status"
      className="toast toast-pulse"
      style={sx(`position:absolute;left:14px;right:14px;bottom:${bottom}px;background:#17191C;color:#fff;border-radius:18px;padding:16px 16px 16px 14px;font-size:15px;font-weight:700;line-height:1.4;z-index:40;border:2px solid ${accent};display:flex;align-items:flex-start;gap:12px`)}
    >
      <span style={sx(`width:10px;height:10px;border-radius:5px;background:${accent};margin-top:5px;flex-shrink:0;box-shadow:0 0 0 4px ${accent}33`)} />
      <span style={sx('flex:1')}>{t.msg}</span>
    </div>
  );
}
