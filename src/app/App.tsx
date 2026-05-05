import { useState, useEffect, useRef } from 'react';
import {
  Crosshair, Keyboard, ImageIcon, Settings, Pin, Upload,
  FileImage, Lock, Unlock, Eye, EyeOff, Move, ChevronRight,
  Plus, X, Minus, Check, Trash2, Square, ChevronDown, RotateCcw, User,
} from 'lucide-react';

/* ══════════════════════════════ TYPES ══════════════════════════════════ */

interface Profile {
  id: string;
  name: string;
  avatar?: string;        // data URL
  bio?: string;
}

interface ExtraKey { id: string; key: string }

interface Widget {
  id: string;
  type: 'crosshair' | 'wasd' | 'mouse' | 'image';
  x: number; y: number; centered?: boolean;
  opacity: number; scale: number; colorize: boolean;
  pinned: boolean; visible: boolean; label: string;
  // crosshair
  preset?: string; gap?: number; lineLength?: number;
  thickness?: number; showDot?: boolean; chColor?: string;
  outline?: boolean; outlineColor?: string; outlineThick?: number;
  dotSize?: number; dotColor?: string;
  // wasd
  showSpace?: boolean;
  showCustomLeft?: boolean; customLeft?: string;
  showCustomRight?: boolean; customRight?: string;
  extraKeys?: ExtraKey[];
  // mouse
  mouseButtonsShown?: { m1: boolean; m2: boolean; m3: boolean; m4: boolean; m5: boolean };
  // image
  src?: string; imageName?: string;
}

type Tab  = 'crosshairs' | 'visualizers' | 'library' | 'settings' | 'profiles';
type View = 'manager' | 'overlay';

/* ══════════════════════════ CONSTANTS ══════════════════════════════════ */

const BG = '#050505', PANEL = '#0B0B0B', CARD = '#0F0F0F', CARD2 = '#141414';

const COLOR_PRESETS = [
  { name: 'LAVENDER', hex: '#A984FF' },
  { name: 'CYAN',     hex: '#00E5FF' },
  { name: 'MATRIX',   hex: '#39FF14' },
  { name: 'CORAL',    hex: '#FF4D6D' },
  { name: 'AMBER',    hex: '#FFB703' },
  { name: 'PINK',     hex: '#FF6BEB' },
  { name: 'BLUE',     hex: '#3A86FF' },
  { name: 'WHITE',    hex: '#FFFFFF' },
];

const CH_COLORS = [
  { name: 'ACCENT', hex: '__accent__' },
  { name: 'GREEN',  hex: '#39FF14'   },
  { name: 'RED',    hex: '#FF3131'   },
  { name: 'CYAN',   hex: '#00E5FF'   },
  { name: 'YELLOW', hex: '#FFE500'   },
  { name: 'ORANGE', hex: '#FF7F00'   },
  { name: 'PINK',   hex: '#FF6BEB'   },
  { name: 'BLACK',  hex: '#000000'   },
];

const DEFAULT_MOUSE_BTNS = { m1: true, m2: true, m3: true, m4: false, m5: false };

/* ══════════════════════════ SPICE LOGO ══════════════════════════════════ */

function SpiceLogo({ size = 22, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" fill="none">
      <path d="M2 8L2 2L8 2"      stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 2L20 2L20 8"   stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 14L2 20L8 20"   stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 20L20 20L20 14" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="11" y1="7"    x2="11" y2="9.5"  stroke={color} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="11" y1="12.5" x2="11" y2="15"   stroke={color} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="7"  y1="11"   x2="9.5"  y2="11" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12.5" y1="11" x2="15" y2="11"   stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/* ══════════════════════ CROSSHAIR SVG ═══════════════════════════════════ */

function CrosshairSVG({
  preset = 'classic', size = 32, color = '#ffffff',
  gap = 5, len = 10, thick = 1.5, showDot = false,
  outline = false, outlineColor = '#000000', outlineThick = 1,
  dotSize, dotColor,
}: {
  preset?: string; size?: number; color?: string;
  gap?: number; len?: number; thick?: number; showDot?: boolean;
  outline?: boolean; outlineColor?: string; outlineThick?: number;
  dotSize?: number; dotColor?: string;
}) {
  const dotR = dotSize ?? thick * 1.5;
  const dotC = dotColor ?? color;
  const outlineW = thick + outlineThick * 2;

  // Draws each shape twice when outline is on: once with the outline color
  // beneath, then the actual stroke on top.
  const Stroke = (props: React.SVGProps<SVGElement> & { tag: 'line' | 'circle'; outlineExtra?: number }) => {
    const { tag, outlineExtra, ...rest } = props as any;
    const extra = outlineExtra ?? 0;
    if (tag === 'line') {
      return (
        <>
          {outline && <line {...rest} stroke={outlineColor} strokeWidth={outlineW + extra} />}
          <line {...rest} stroke={color} strokeWidth={thick + extra} />
        </>
      );
    }
    // circle (stroke only)
    return (
      <>
        {outline && <circle {...rest} stroke={outlineColor} strokeWidth={outlineW + extra} fill="none" />}
        <circle {...rest} stroke={color} strokeWidth={thick + extra} fill="none" />
      </>
    );
  };

  const Dot = ({ cx, cy }: { cx: number; cy: number }) => (
    <>
      {outline && <circle cx={cx} cy={cy} r={dotR + outlineThick} fill={outlineColor} />}
      <circle cx={cx} cy={cy} r={dotR} fill={dotC} />
    </>
  );

  switch (preset) {
    case 'dot':
      return <svg width={size} height={size} viewBox="0 0 32 32" fill="none"><Dot cx={16} cy={16} /></svg>;
    case 'cross':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Stroke tag="line" x1="16" y1="0" x2="16" y2="32" />
          <Stroke tag="line" x1="0" y1="16" x2="32" y2="16" />
          {showDot && <Dot cx={16} cy={16} />}
        </svg>
      );
    case 'circle':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Stroke tag="circle" cx="16" cy="16" r="11" />
          {showDot && <Dot cx={16} cy={16} />}
        </svg>
      );
    case 't':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Stroke tag="line" x1="16" y1={16 + gap}       x2="16" y2={16 + gap + len} strokeLinecap="round" />
          <Stroke tag="line" x1={16 - gap - len} y1="16" x2={16 - gap} y2="16" strokeLinecap="round" />
          <Stroke tag="line" x1={16 + gap}       y1="16" x2={16 + gap + len} y2="16" strokeLinecap="round" />
          {showDot && <Dot cx={16} cy={16} />}
        </svg>
      );
    case 'chevron':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Stroke tag="line" x1="6"  y1="22" x2="16" y2="12" strokeLinecap="round" />
          <Stroke tag="line" x1="16" y1="12" x2="26" y2="22" strokeLinecap="round" />
          {showDot && <Dot cx={16} cy={16} />}
        </svg>
      );
    default: {
      const vb = Math.max(32, (gap + len + 4) * 2);
      const c  = vb / 2;
      return (
        <svg width={size} height={size} viewBox={`0 0 ${vb} ${vb}`} fill="none">
          <Stroke tag="line" x1={c} y1={c - gap - len} x2={c} y2={c - gap} strokeLinecap="round" />
          <Stroke tag="line" x1={c} y1={c + gap}       x2={c} y2={c + gap + len} strokeLinecap="round" />
          <Stroke tag="line" x1={c - gap - len} y1={c} x2={c - gap} y2={c} strokeLinecap="round" />
          <Stroke tag="line" x1={c + gap}       y1={c} x2={c + gap + len} y2={c} strokeLinecap="round" />
          {showDot && <Dot cx={c} cy={c} />}
        </svg>
      );
    }
  }
}

/* ════════════════════════ 3D KEY CAP ═══════════════════════════════════ */

function KeyCap({
  label, pressed, width = 44, height = 44, accent, fsize = '0.78rem',
}: { label: React.ReactNode; pressed: boolean; width?: number; height?: number; accent: string; fsize?: string }) {
  return (
    <div style={{ width, height, position: 'relative', userSelect: 'none', flexShrink: 0 }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 7, backgroundColor: pressed ? accent + '40' : '#0d0d0d', transition: 'background-color 0.06s' }} />
      <div style={{
        position: 'absolute', inset: 0, borderRadius: 7,
        backgroundColor: pressed ? accent : '#1c1c1c',
        border: `1px solid ${pressed ? accent : accent + '3a'}`,
        color: pressed ? BG : accent,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: fsize, fontWeight: 600, letterSpacing: '0.04em',
        transform: pressed ? 'translateY(2px)' : 'translateY(-1px)',
        boxShadow: pressed ? `0 0 18px ${accent}77, 0 1px 0 ${accent}` : '0 3px 0 #080808, inset 0 1px 0 rgba(255,255,255,0.06)',
        transition: 'all 0.06s ease',
      }}>{label}</div>
    </div>
  );
}

/* ════════════════════ CUSTOM-ASSIGN KEY ════════════════════════════════ */

function CustomAssignKey({
  value, pressed, accent, onAssign, keySize = 44,
}: { value: string; pressed: boolean; accent: string; onAssign: (k: string) => void; keySize?: number }) {
  const [assigning, setAssigning] = useState(false);
  useEffect(() => {
    if (!assigning) return;
    const handler = (e: KeyboardEvent) => {
      e.preventDefault();
      if (e.key === 'Escape') { setAssigning(false); return; }
      if (e.key.length === 1) { onAssign(e.key.toLowerCase()); setAssigning(false); }
    };
    window.addEventListener('keydown', handler, { capture: true });
    return () => window.removeEventListener('keydown', handler, { capture: true });
  }, [assigning, onAssign]);

  return (
    <div style={{ position: 'relative', cursor: 'pointer', userSelect: 'none', flexShrink: 0 }}
      title={assigning ? 'Press any key…' : 'Click to reassign'} onClick={() => !assigning && setAssigning(true)}>
      <KeyCap label={assigning ? '?' : value.toUpperCase()} pressed={!assigning && pressed}
        width={keySize} height={keySize} accent={assigning ? '#ffffff55' : accent} fsize="0.7rem" />
      {!assigning && (
        <div style={{ position: 'absolute', top: -3, right: -3, width: 10, height: 10, borderRadius: '50%', backgroundColor: accent + 'aa', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.38rem', color: BG, fontWeight: 700, pointerEvents: 'none' }}>✎</div>
      )}
      {assigning && (
        <div style={{ position: 'absolute', top: -20, left: '50%', transform: 'translateX(-50%)', backgroundColor: accent, color: BG, fontSize: '0.45rem', padding: '2px 5px', borderRadius: 3, whiteSpace: 'nowrap', pointerEvents: 'none', zIndex: 10 }}>PRESS KEY</div>
      )}
    </div>
  );
}

/* ═══════════════════ ANGLED MOUSE BUTTON ════════════════════════════════ */
/*  M1 → / shape (left edge angled)   M2 → \ shape (right edge angled)    */

function AngleMouseButton({
  label, sub, active, accent, side, W = 82, H = 54,
}: { label: string; sub?: string; active: boolean; accent: string; side: 'left' | 'right' | 'center'; W?: number; H?: number }) {
  const inset = 16;
  const path =
    side === 'left'   ? `M ${inset},0 L ${W},0 L ${W},${H} L 0,${H} Z`
    : side === 'right' ? `M 0,0 L ${W - inset},0 L ${W},${H} L 0,${H} Z`
    : `M 0,0 L ${W},0 L ${W},${H} L 0,${H} Z`;

  return (
    <div style={{ position: 'relative', width: W, height: H, userSelect: 'none', flexShrink: 0 }}>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <path d={path} fill={active ? accent + '1c' : CARD2}
          stroke={active ? accent : accent + '2e'} strokeWidth="1.5"
          style={{ filter: active ? `drop-shadow(0 0 6px ${accent}88)` : 'none', transition: 'all 0.07s ease' }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, paddingLeft: side === 'left' ? inset / 2 : 0, paddingRight: side === 'right' ? inset / 2 : 0 }}>
        <span style={{ color: active ? accent : accent + '44', fontSize: '0.68rem', fontWeight: 700, transition: 'color 0.07s' }}>{label}</span>
        {sub && <span style={{ color: active ? accent + 'aa' : accent + '28', fontSize: '0.5rem', transition: 'color 0.07s' }}>{sub}</span>}
      </div>
    </div>
  );
}

function ScrollButton({
  active, scrollUp, scrollDown, accent, H = 54,
}: { active: boolean; scrollUp: boolean; scrollDown: boolean; accent: string; H?: number }) {
  return (
    <div style={{
      width: 38, height: H, borderRadius: 5, flexShrink: 0,
      backgroundColor: active ? accent + '1c' : CARD2,
      border: `1.5px solid ${active ? accent : accent + '2e'}`,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3,
      boxShadow: active ? `0 0 12px ${accent}66` : 'none', transition: 'all 0.07s',
    }}>
      <div style={{ fontSize: '0.55rem', color: scrollUp ? accent : accent + '33', lineHeight: 1, transition: 'color 0.1s' }}>▲</div>
      <div style={{
        width: 14, height: 20, borderRadius: 7,
        backgroundColor: active ? accent : accent + '22',
        border: `1px solid ${active ? accent : accent + '44'}`,
        boxShadow: active ? `0 0 6px ${accent}` : 'none', transition: 'all 0.07s',
      }} />
      <div style={{ fontSize: '0.55rem', color: scrollDown ? accent : accent + '33', lineHeight: 1, transition: 'color 0.1s' }}>▼</div>
    </div>
  );
}

/* ══════════════════ MINIMAL MOUSE BUTTONS ══════════════════════════════ */

function MinimalMouseButtons({
  left, right, middle, m4, m5, scrollUp, scrollDown, shown, accent,
}: {
  left: boolean; right: boolean; middle: boolean; m4: boolean; m5: boolean;
  scrollUp: boolean; scrollDown: boolean;
  shown: { m1: boolean; m2: boolean; m3: boolean; m4: boolean; m5: boolean };
  accent: string;
}) {
  const hasMain = shown.m1 || shown.m3 || shown.m2;
  const hasSide = shown.m4 || shown.m5;
  if (!hasMain && !hasSide) {
    return null;
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'center' }}>
      {hasMain && (
        <div style={{ display: 'flex', gap: 3, alignItems: 'stretch' }}>
          {shown.m1 && <AngleMouseButton label="M1" sub="LEFT"  active={left}   accent={accent} side="left"   />}
          {shown.m3 && <ScrollButton active={middle} scrollUp={scrollUp} scrollDown={scrollDown} accent={accent} />}
          {shown.m2 && <AngleMouseButton label="M2" sub="RIGHT" active={right}  accent={accent} side="right"  />}
        </div>
      )}
      {hasSide && (
        <div style={{ display: 'flex', gap: 4 }}>
          {shown.m4 && <AngleMouseButton label="M4" sub="BACK" active={m4} accent={accent} side="center" W={82} H={34} />}
          {shown.m5 && <AngleMouseButton label="M5" sub="FWD"  active={m5} accent={accent} side="center" W={82} H={34} />}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════ UI PRIMITIVES ══════════════════════════════════ */

function Slider({ label, value, min, max, step, display, onChange, accent }: {
  label: string; value: number; min: number; max: number; step: number;
  display: string; onChange: (v: number) => void; accent: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
        <span style={{ color: '#ffffff55', fontSize: '0.67rem', letterSpacing: '0.07em' }}>{label}</span>
        <span style={{ color: accent, fontSize: '0.67rem' }}>{display}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ width: '100%', height: '3px', background: `linear-gradient(to right, ${accent} ${pct}%, #222 ${pct}%)`, borderRadius: 2, outline: 'none' }} />
    </div>
  );
}

function Toggle({ on, onChange, accent }: { on: boolean; onChange: (v: boolean) => void; accent: string }) {
  return (
    <button onClick={() => onChange(!on)} style={{ width: 40, height: 22, borderRadius: 11, flexShrink: 0, cursor: 'pointer', backgroundColor: on ? accent : '#222', border: `1px solid ${on ? accent : '#333'}`, position: 'relative', transition: 'all 0.2s' }}>
      <div style={{ position: 'absolute', width: 16, height: 16, borderRadius: '50%', backgroundColor: on ? BG : '#555', top: 2, left: on ? 20 : 2, transition: 'left 0.2s' }} />
    </button>
  );
}

function SLabel({ children, accent }: { children: React.ReactNode; accent: string }) {
  return (
    <div style={{ color: accent + 'aa', fontSize: '0.6rem', letterSpacing: '0.13em', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ color: accent + '44' }}>▸</span>{children}
    </div>
  );
}

function CardBox({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ backgroundColor: CARD, borderRadius: 8, border: '1px solid rgba(255,255,255,0.05)', padding: '14px 16px', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)', ...style }}>
      {children}
    </div>
  );
}

function PositionControls({ widget, onUpdate, accent }: {
  widget: Widget; onUpdate: (u: Partial<Widget>) => void; accent: string;
}) {
  if (widget.centered) return null;
  const numInput = (val: number, set: (n: number) => void, label: string) => (
    <label style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
      <span style={{ color: accent + '88', fontSize: '0.55rem', letterSpacing: '0.1em', width: 14 }}>{label}</span>
      <input
        type="number" value={Math.round(val)}
        onChange={(e) => { const n = Number(e.target.value); if (!Number.isNaN(n)) set(n); }}
        style={{ flex: 1, minWidth: 0, padding: '6px 8px', borderRadius: 5, backgroundColor: CARD2, border: '1px solid #2a2a2a', color: '#fff', fontSize: '0.66rem', outline: 'none', fontFamily: "'JetBrains Mono', monospace" }}
      />
    </label>
  );
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ color: accent + '88', fontSize: '0.6rem', letterSpacing: '0.1em', marginBottom: 6 }}>▸ POSITION ON DISPLAY (PX)</div>
      <div style={{ display: 'flex', gap: 8 }}>
        {numInput(widget.x, (n) => onUpdate({ x: n }), 'X')}
        {numInput(widget.y, (n) => onUpdate({ y: n }), 'Y')}
      </div>
    </div>
  );
}

function PinBtn({ pinned, onClick, accent }: { pinned: boolean; onClick: () => void; accent: string }) {
  return (
    <button onClick={onClick} style={{ padding: '4px 10px', borderRadius: 4, cursor: 'pointer', fontSize: '0.6rem', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 4, backgroundColor: pinned ? accent : 'transparent', border: `1px solid ${accent}55`, color: pinned ? BG : accent, transition: 'all 0.15s' }}>
      <Pin size={9} />{pinned ? 'SAVED' : 'PIN'}
    </button>
  );
}

/* ══════════════════════ CROSSHAIRS PANEL ════════════════════════════════ */

const CH_PRESETS = ['classic', 'dot', 'cross', 'circle', 't', 'chevron'];

function CrosshairsPanel({ widget, onUpdate, onPin, accent }: {
  widget: Widget; onUpdate: (u: Partial<Widget>) => void; onPin: () => void; accent: string;
}) {
  const gap   = widget.gap        ?? 5;
  const len   = widget.lineLength ?? 10;
  const thick = widget.thickness  ?? 1.5;
  const resolvedColor = (!widget.chColor || widget.chColor === '__accent__') ? accent : widget.chColor;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 style={{ color: '#fff', fontSize: '0.9rem', letterSpacing: '0.15em', margin: 0, marginBottom: 4 }}>CROSSHAIR MANAGER</h2>
        <p  style={{ color: '#ffffff44', fontSize: '0.68rem', margin: 0 }}>Locked to screen center • Fully customizable</p>
      </div>

      {widget.src ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 8, border: `1px solid ${accent}55`, backgroundColor: `${accent}10` }}>
          <img src={widget.src} alt="" style={{ width: 42, height: 42, objectFit: 'contain', borderRadius: 4, backgroundColor: '#0a0a0a' }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: '#fff', fontSize: '0.66rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{widget.imageName || 'Custom image'}</div>
            <div style={{ color: accent + 'aa', fontSize: '0.55rem', marginTop: 2, letterSpacing: '0.05em' }}>OVERRIDES PRESET</div>
          </div>
          <button onClick={() => onUpdate({ src: undefined, imageName: undefined })}
            style={{ padding: '6px 10px', borderRadius: 5, cursor: 'pointer', backgroundColor: 'transparent', border: '1px solid #444', color: '#ff6b6b', fontSize: '0.58rem', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 4 }}>
            <X size={10} /> REMOVE
          </button>
        </div>
      ) : (
        <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '18px 16px', cursor: 'pointer', borderRadius: 8, border: `1.5px dashed ${accent}33`, backgroundColor: `${accent}06` }}>
          <input type="file" accept="image/png,image/gif,image/jpeg,image/webp" className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = (ev) => onUpdate({ src: ev.target?.result as string, imageName: file.name });
              reader.readAsDataURL(file);
              e.target.value = '';
            }}
          />
          <Upload size={20} style={{ color: accent }} />
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: '#fff', fontSize: '0.72rem' }}>Upload Custom Crosshair</div>
            <div style={{ color: '#ffffff33', fontSize: '0.6rem', marginTop: 2 }}>PNG / GIF / JPG / WEBP — overrides preset</div>
          </div>
        </label>
      )}

      {/* Shape presets */}
      <CardBox>
        <SLabel accent={accent}>SHAPE PRESET</SLabel>
        <div style={{ display: 'flex', gap: 7 }}>
          {CH_PRESETS.map((p) => (
            <button key={p} onClick={() => onUpdate({ preset: p })} style={{ flex: 1, padding: '10px 4px', borderRadius: 6, cursor: 'pointer', backgroundColor: widget.preset === p ? `${accent}22` : CARD2, border: `1px solid ${widget.preset === p ? accent : '#222'}`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, transition: 'all 0.15s' }}>
              <CrosshairSVG preset={p} size={20} color={widget.preset === p ? resolvedColor : '#ffffff33'} gap={gap} len={len} thick={thick} showDot={widget.showDot} />
              <span style={{ color: widget.preset === p ? accent : '#ffffff33', fontSize: '0.48rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{p.replace('-','‑')}</span>
            </button>
          ))}
        </div>
      </CardBox>

      {/* Color picker */}
      <CardBox>
        <SLabel accent={accent}>CROSSHAIR COLOR</SLabel>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          {CH_COLORS.map((c) => {
            const isAccentOpt  = c.hex === '__accent__';
            const displayColor = isAccentOpt ? accent : c.hex;
            const current      = widget.chColor ?? '__accent__';
            const isSelected   = current === c.hex;
            return (
              <button key={c.hex} title={c.name} onClick={() => onUpdate({ chColor: c.hex })} style={{ width: 26, height: 26, borderRadius: 5, cursor: 'pointer', flexShrink: 0, backgroundColor: displayColor, border: isSelected ? '2px solid #fff' : '2px solid transparent', boxShadow: isSelected ? `0 0 10px ${displayColor}99` : 'none', transition: 'all 0.15s', position: 'relative' }}>
                {isAccentOpt && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.55rem', color: BG, fontWeight: 700 }}>A</div>}
                {isSelected && !isAccentOpt && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Check size={10} color={c.hex === '#FFFFFF' ? BG : '#fff'} /></div>}
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <div style={{ width: 26, height: 26, borderRadius: 5, backgroundColor: resolvedColor, border: '1px solid rgba(255,255,255,0.15)', flexShrink: 0 }} />
          <input defaultValue={widget.chColor && widget.chColor !== '__accent__' ? widget.chColor : ''}
            placeholder="#FFFFFF"
            onBlur={(e) => { const v = e.target.value; if (/^#[0-9A-Fa-f]{6}$/.test(v)) onUpdate({ chColor: v }); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { const v = (e.target as HTMLInputElement).value; if (/^#[0-9A-Fa-f]{6}$/.test(v)) onUpdate({ chColor: v }); } }}
            style={{ flex: 1, padding: '5px 8px', borderRadius: 5, backgroundColor: CARD2, border: '1px solid #2a2a2a', color: '#fff', fontSize: '0.68rem', outline: 'none', letterSpacing: '0.05em' }} />
        </div>
      </CardBox>

      {/* Preview — opacity applied once, no filter */}
      <CardBox style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '8px 14px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <SLabel accent={accent}>LIVE PREVIEW</SLabel>
          <PinBtn pinned={widget.pinned} onClick={onPin} accent={accent} />
        </div>
        <div style={{ height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundImage: `radial-gradient(circle at 50% 50%, #1a1a1a 0%, ${BG} 100%)`, position: 'relative' }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: `linear-gradient(${accent}0c 1px, transparent 1px), linear-gradient(90deg, ${accent}0c 1px, transparent 1px)`, backgroundSize: '28px 28px', pointerEvents: 'none' }} />
          <div style={{ opacity: widget.opacity, transform: `scale(${widget.scale})`, position: 'relative', zIndex: 1 }}>
            {widget.src ? (
              <img src={widget.src} alt="" draggable={false} style={{ maxWidth: 96, maxHeight: 96, objectFit: 'contain', display: 'block' }} />
            ) : (
              <CrosshairSVG preset={widget.preset ?? 'classic'} size={56} color={resolvedColor}
                gap={gap} len={len} thick={thick} showDot={widget.showDot}
                outline={widget.outline} outlineColor={widget.outlineColor ?? '#000000'} outlineThick={widget.outlineThick ?? 1}
                dotSize={widget.dotSize} dotColor={widget.dotColor} />
            )}
          </div>
        </div>
      </CardBox>

      {/* Adjustments — hidden when a custom image overrides the SVG presets */}
      {!widget.src && (
        <CardBox>
          <SLabel accent={accent}>ADJUSTMENTS</SLabel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Slider label="OPACITY"     value={widget.opacity} min={0}    max={1}  step={0.01} display={`${Math.round(widget.opacity * 100)}%`} onChange={(v) => onUpdate({ opacity: v })} accent={accent} />
            <Slider label="SCALE"       value={widget.scale}   min={0.25} max={4}  step={0.05} display={`${widget.scale.toFixed(2)}×`}           onChange={(v) => onUpdate({ scale: v })}   accent={accent} />
            <Slider label="CENTER GAP"  value={gap}            min={0}    max={18} step={0.5}  display={`${gap}px`}                               onChange={(v) => onUpdate({ gap: v })}     accent={accent} />
            <Slider label="LINE LENGTH" value={len}            min={2}    max={28} step={0.5}  display={`${len}px`}                               onChange={(v) => onUpdate({ lineLength: v })} accent={accent} />
            <Slider label="THICKNESS"   value={thick}          min={0.5}  max={5}  step={0.25} display={`${thick}px`}                             onChange={(v) => onUpdate({ thickness: v })} accent={accent} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 2, borderTop: '1px solid rgba(255,255,255,0.04)' }}>
              <div>
                <div style={{ color: '#fff', fontSize: '0.7rem' }}>CENTER DOT</div>
                <div style={{ color: '#ffffff33', fontSize: '0.6rem', marginTop: 2 }}>Show filled dot at origin</div>
              </div>
              <Toggle on={widget.showDot ?? false} onChange={(v) => onUpdate({ showDot: v })} accent={accent} />
            </div>
            {widget.showDot && (
              <Slider label="DOT SIZE" value={widget.dotSize ?? thick * 1.5} min={0.5} max={8} step={0.25}
                display={`${(widget.dotSize ?? thick * 1.5).toFixed(2)}px`}
                onChange={(v) => onUpdate({ dotSize: v })} accent={accent} />
            )}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4, borderTop: '1px solid rgba(255,255,255,0.04)' }}>
              <div>
                <div style={{ color: '#fff', fontSize: '0.7rem' }}>OUTLINE</div>
                <div style={{ color: '#ffffff33', fontSize: '0.6rem', marginTop: 2 }}>Dark border for visibility on any background</div>
              </div>
              <Toggle on={widget.outline ?? false} onChange={(v) => onUpdate({ outline: v })} accent={accent} />
            </div>
            {widget.outline && (
              <>
                <Slider label="OUTLINE THICKNESS" value={widget.outlineThick ?? 1} min={0.5} max={4} step={0.25}
                  display={`${(widget.outlineThick ?? 1).toFixed(2)}px`}
                  onChange={(v) => onUpdate({ outlineThick: v })} accent={accent} />
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ color: accent + '88', fontSize: '0.6rem', letterSpacing: '0.1em', width: 90 }}>OUTLINE COLOR</span>
                  {['#000000','#FFFFFF','#1a1a1a'].map((hex) => {
                    const sel = (widget.outlineColor ?? '#000000').toLowerCase() === hex.toLowerCase();
                    return (
                      <button key={hex} onClick={() => onUpdate({ outlineColor: hex })}
                        style={{ width: 22, height: 22, borderRadius: 4, cursor: 'pointer', backgroundColor: hex, border: sel ? `2px solid ${accent}` : '2px solid #2a2a2a', flexShrink: 0 }} />
                    );
                  })}
                  <input defaultValue={widget.outlineColor ?? '#000000'} placeholder="#000000"
                    onBlur={(e) => { const v = e.target.value; if (/^#[0-9A-Fa-f]{6}$/.test(v)) onUpdate({ outlineColor: v }); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { const v = (e.target as HTMLInputElement).value; if (/^#[0-9A-Fa-f]{6}$/.test(v)) onUpdate({ outlineColor: v }); } }}
                    style={{ flex: 1, padding: '5px 8px', borderRadius: 5, backgroundColor: CARD2, border: '1px solid #2a2a2a', color: '#fff', fontSize: '0.62rem', outline: 'none' }} />
                </div>
              </>
            )}
          </div>
        </CardBox>
      )}

      {widget.src && (
        <CardBox>
          <SLabel accent={accent}>IMAGE ADJUSTMENTS</SLabel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Slider label="OPACITY" value={widget.opacity} min={0} max={1} step={0.01} display={`${Math.round(widget.opacity * 100)}%`} onChange={(v) => onUpdate({ opacity: v })} accent={accent} />
            <Slider label="SCALE"   value={widget.scale}   min={0.05} max={6} step={0.025} display={`${widget.scale.toFixed(3)}×`} onChange={(v) => onUpdate({ scale: v })} accent={accent} />
          </div>
        </CardBox>
      )}
    </div>
  );
}

/* ═══════════════════════ VISUALIZERS PANEL ═════════════════════════════ */

function VisualizersPanel({ wasdW, mouseW, onPinWasd, onPinMouse, onUpdateWasd, onUpdateMouse,
  pressedKeys, mouseButtons, scrollUp, scrollDown, accent,
  onTestKey, onTestKeyUp, onTestMouse, onTestMouseUp,
  inputHooksEnabled, onGotoSettings,
}: {
  wasdW: Widget; mouseW: Widget;
  onPinWasd: () => void; onPinMouse: () => void;
  onUpdateWasd: (u: Partial<Widget>) => void; onUpdateMouse: (u: Partial<Widget>) => void;
  pressedKeys: Set<string>;
  mouseButtons: { left: boolean; right: boolean; middle: boolean; m4: boolean; m5: boolean };
  scrollUp: boolean; scrollDown: boolean; accent: string;
  onTestKey: (k: string) => void; onTestKeyUp: (k: string) => void;
  onTestMouse: (b: string) => void; onTestMouseUp: (b: string) => void;
  inputHooksEnabled: boolean;
  onGotoSettings: () => void;
}) {
  const KS  = 44; const GAP = 6;
  const showCL  = wasdW.showCustomLeft  ?? true;
  const showCR  = wasdW.showCustomRight ?? true;
  const showSp  = wasdW.showSpace       ?? true;
  const leftKey = wasdW.customLeft      ?? 'q';
  const rightKey= wasdW.customRight     ?? 'e';
  const extraKeys = wasdW.extraKeys     ?? [];
  const shown   = mouseW.mouseButtonsShown ?? DEFAULT_MOUSE_BTNS;

  const addExtraKey = () => onUpdateWasd({ extraKeys: [...extraKeys, { id: Date.now().toString(), key: 'f' }] });
  const removeExtraKey = (id: string) => onUpdateWasd({ extraKeys: extraKeys.filter(k => k.id !== id) });
  const updateExtraKey = (id: string, key: string) => onUpdateWasd({ extraKeys: extraKeys.map(k => k.id === id ? { ...k, key } : k) });
  const setMouseShown = (field: string, val: boolean) => onUpdateMouse({ mouseButtonsShown: { ...shown, [field]: val } });

  const testKeys = ['W','A','S','D', showCL ? leftKey.toUpperCase() : null, showCR ? rightKey.toUpperCase() : null, showSp ? '␣' : null].filter(Boolean) as string[];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 style={{ color: '#fff', fontSize: '0.9rem', letterSpacing: '0.15em', margin: 0, marginBottom: 4 }}>INPUT VISUALIZERS</h2>
        <p  style={{ color: '#ffffff44', fontSize: '0.68rem', margin: 0 }}>Real-time overlay • Configure WASD &amp; mouse widgets</p>
      </div>

      {!inputHooksEnabled && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '12px 14px', borderRadius: 8,
          backgroundColor: '#FFB70312',
          border: '1px solid #FFB70355',
        }}>
          <div style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: '#FFB70322', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#FFB703', fontSize: '1rem', fontWeight: 700 }}>!</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: '#fff', fontSize: '0.7rem', letterSpacing: '0.04em', marginBottom: 3 }}>VISUALIZERS ARE DISABLED</div>
            <div style={{ color: '#ffffff77', fontSize: '0.6rem', lineHeight: 1.5 }}>
              The WASD &amp; mouse visualizers stay silent until <b style={{ color: '#FFB703' }}>GAME INPUT MIRROR</b> is turned on in Settings. The toggle uses a low-level OS input hook — disabled by default for anti-cheat safety.
            </div>
          </div>
          <button onClick={onGotoSettings}
            style={{ padding: '7px 12px', borderRadius: 5, cursor: 'pointer', backgroundColor: '#FFB70322', border: '1px solid #FFB70388', color: '#FFB703', fontSize: '0.6rem', letterSpacing: '0.1em', fontFamily: "'JetBrains Mono', monospace", whiteSpace: 'nowrap', flexShrink: 0 }}>
            GO TO SETTINGS ↗
          </button>
        </div>
      )}

      {/* ─── WASD ─── */}
      <CardBox style={{ opacity: inputHooksEnabled ? 1 : 0.45, pointerEvents: inputHooksEnabled ? 'auto' : 'none', transition: 'opacity 0.2s' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <SLabel accent={accent}>KEY LAYOUT</SLabel>
          <PinBtn pinned={wasdW.pinned} onClick={onPinWasd} accent={accent} />
        </div>

        {/* Live key display */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: GAP, marginBottom: 14 }}>
          <div style={{ display: 'flex', gap: GAP, alignItems: 'center' }}>
            {showCL
              ? <CustomAssignKey value={leftKey} pressed={pressedKeys.has(leftKey)} accent={accent} keySize={KS} onAssign={(k) => onUpdateWasd({ customLeft: k })} />
              : <div style={{ width: KS }} />}
            <KeyCap label="W" pressed={pressedKeys.has('w')} width={KS} height={KS} accent={accent} />
            {showCR
              ? <CustomAssignKey value={rightKey} pressed={pressedKeys.has(rightKey)} accent={accent} keySize={KS} onAssign={(k) => onUpdateWasd({ customRight: k })} />
              : <div style={{ width: KS }} />}
          </div>
          <div style={{ display: 'flex', gap: GAP }}>
            <KeyCap label="A" pressed={pressedKeys.has('a')} width={KS} height={KS} accent={accent} />
            <KeyCap label="S" pressed={pressedKeys.has('s')} width={KS} height={KS} accent={accent} />
            <KeyCap label="D" pressed={pressedKeys.has('d')} width={KS} height={KS} accent={accent} />
          </div>
          {showSp && <KeyCap label="SPACE" pressed={pressedKeys.has(' ') || pressedKeys.has('space')} width={KS * 3 + GAP * 2} height={34} accent={accent} fsize="0.56rem" />}
          {/* Extra keys row */}
          {extraKeys.length > 0 && (
            <div style={{ display: 'flex', gap: GAP, flexWrap: 'wrap', justifyContent: 'center' }}>
              {extraKeys.map(ek => (
                <KeyCap key={ek.id} label={ek.key.toUpperCase()} pressed={pressedKeys.has(ek.key.toLowerCase())} width={KS} height={KS} accent={accent} />
              ))}
            </div>
          )}
        </div>

        {/* Toggles: custom left, custom right, space */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 12 }}>
          {[
            { label: `CUSTOM LEFT KEY (${leftKey.toUpperCase()})`,  val: showCL,  set: (v: boolean) => onUpdateWasd({ showCustomLeft: v }) },
            { label: `CUSTOM RIGHT KEY (${rightKey.toUpperCase()})`, val: showCR, set: (v: boolean) => onUpdateWasd({ showCustomRight: v }) },
            { label: 'SPACE BAR',                                    val: showSp,  set: (v: boolean) => onUpdateWasd({ showSpace: v }) },
          ].map(({ label, val, set }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', borderRadius: 6, backgroundColor: CARD2 }}>
              <span style={{ color: '#ffffff66', fontSize: '0.62rem' }}>{label}</span>
              <Toggle on={val} onChange={set} accent={accent} />
            </div>
          ))}
        </div>

        {/* Extra keys management */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ color: accent + '88', fontSize: '0.6rem', letterSpacing: '0.1em' }}>▸ EXTRA KEYS</span>
            <button onClick={addExtraKey} style={{ width: 22, height: 22, borderRadius: 4, cursor: 'pointer', backgroundColor: accent + '22', border: `1px solid ${accent}55`, color: accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Plus size={11} />
            </button>
          </div>
          {extraKeys.length === 0 && (
            <div style={{ color: '#ffffff22', fontSize: '0.6rem', padding: '6px 0' }}>No extra keys — click + to add</div>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {extraKeys.map(ek => (
              <div key={ek.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <CustomAssignKey value={ek.key} pressed={pressedKeys.has(ek.key.toLowerCase())} accent={accent} keySize={38} onAssign={(k) => updateExtraKey(ek.id, k)} />
                <button onClick={() => removeExtraKey(ek.id)} style={{ width: 18, height: 18, borderRadius: 3, cursor: 'pointer', backgroundColor: 'transparent', border: '1px solid #333', color: '#ff4d4d66', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <X size={9} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Position on overlay */}
        <PositionControls widget={wasdW} onUpdate={onUpdateWasd} accent={accent} />

        {/* Test buttons */}
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {testKeys.map((k) => {
            const real = k === '␣' ? 'space' : k.toLowerCase();
            return (
              <button key={k} onMouseDown={() => onTestKey(real)} onMouseUp={() => onTestKeyUp(real)} onMouseLeave={() => onTestKeyUp(real)}
                style={{ flex: 1, minWidth: 28, padding: '5px 0', borderRadius: 5, cursor: 'pointer', backgroundColor: pressedKeys.has(real) ? accent + '22' : CARD2, border: `1px solid ${pressedKeys.has(real) ? accent + '66' : '#222'}`, color: pressedKeys.has(real) ? accent : '#ffffff44', fontSize: '0.58rem', transition: 'all 0.06s' }}>
                {k}
              </button>
            );
          })}
        </div>
      </CardBox>

      {/* ─── MOUSE ─── */}
      <CardBox style={{ opacity: inputHooksEnabled ? 1 : 0.45, pointerEvents: inputHooksEnabled ? 'auto' : 'none', transition: 'opacity 0.2s' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <SLabel accent={accent}>MOUSE BUTTONS</SLabel>
          <PinBtn pinned={mouseW.pinned} onClick={onPinMouse} accent={accent} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
          <MinimalMouseButtons
            left={mouseButtons.left} right={mouseButtons.right} middle={mouseButtons.middle}
            m4={mouseButtons.m4} m5={mouseButtons.m5}
            scrollUp={scrollUp} scrollDown={scrollDown}
            shown={shown} accent={accent}
          />
        </div>

        {/* Per-button toggles */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ color: accent + '88', fontSize: '0.6rem', letterSpacing: '0.1em', marginBottom: 6 }}>▸ BUTTON VISIBILITY</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {[
              { id: 'm1', label: 'M1 — LEFT CLICK'    },
              { id: 'm2', label: 'M2 — RIGHT CLICK'   },
              { id: 'm3', label: 'M3 — SCROLL / CLICK' },
              { id: 'm4', label: 'M4 — BACK'           },
              { id: 'm5', label: 'M5 — FORWARD'        },
            ].map(({ id, label }) => (
              <div key={id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 10px', borderRadius: 5, backgroundColor: CARD2 }}>
                <span style={{ color: (shown as any)[id] ? '#ffffff88' : '#ffffff33', fontSize: '0.62rem', transition: 'color 0.2s' }}>{label}</span>
                <Toggle on={(shown as any)[id]} onChange={(v) => setMouseShown(id, v)} accent={accent} />
              </div>
            ))}
          </div>
        </div>

        {/* Position on overlay */}
        <PositionControls widget={mouseW} onUpdate={onUpdateMouse} accent={accent} />

        {/* Test buttons */}
        <div style={{ display: 'flex', gap: 4 }}>
          {[['left','M1'],['middle','M3'],['right','M2'],['m4','M4'],['m5','M5']].map(([id, label]) => (
            <button key={id} onMouseDown={() => onTestMouse(id)} onMouseUp={() => onTestMouseUp(id)} onMouseLeave={() => onTestMouseUp(id)}
              style={{ flex: 1, padding: '5px 0', borderRadius: 5, cursor: 'pointer', backgroundColor: (mouseButtons as any)[id] ? accent + '22' : CARD2, border: `1px solid ${(mouseButtons as any)[id] ? accent + '66' : '#222'}`, color: (mouseButtons as any)[id] ? accent : '#ffffff44', fontSize: '0.58rem', transition: 'all 0.06s' }}>
              {label}
            </button>
          ))}
        </div>
      </CardBox>
    </div>
  );
}

/* ════════════════════════ LIBRARY PANEL ════════════════════════════════ */

function LibraryPanel({ images, onAdd, onRemove, onUpdate, accent }: {
  images: Widget[]; onAdd: (imgs: Omit<Widget, 'id'>[]) => void;
  onRemove: (id: string) => void; onUpdate: (id: string, u: Partial<Widget>) => void; accent: string;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const results: Omit<Widget, 'id'>[] = [];
    let done = 0;
    files.forEach((file, i) => {
      const r = new FileReader();
      r.onload = (ev) => {
        results.push({ type: 'image', src: ev.target?.result as string, imageName: file.name, label: file.name, x: 120 + i * 20, y: 120 + i * 20, opacity: 1, scale: 1, colorize: false, pinned: false, visible: true });
        if (++done === files.length) onAdd(results);
      };
      r.readAsDataURL(file);
    });
    e.target.value = '';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 style={{ color: '#fff', fontSize: '0.9rem', letterSpacing: '0.15em', margin: 0, marginBottom: 4 }}>OVERLAY LIBRARY</h2>
        <p  style={{ color: '#ffffff44', fontSize: '0.68rem', margin: 0 }}>Add multiple PNG/GIF images — position on canvas</p>
      </div>
      <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '28px 20px', cursor: 'pointer', borderRadius: 8, border: `1.5px dashed ${accent}33`, backgroundColor: `${accent}06` }}>
        <input type="file" accept=".png,.gif,.jpg,.jpeg,.webp" multiple className="hidden" onChange={handleUpload} />
        <Upload size={24} style={{ color: accent }} />
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: '#fff', fontSize: '0.75rem' }}>DRAG &amp; DROP OR CLICK</div>
          <div style={{ color: '#ffffff33', fontSize: '0.62rem', marginTop: 3 }}>PNG • GIF • JPG • WEBP &nbsp;•&nbsp; Multiple files at once</div>
        </div>
      </label>
      {images.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '32px 20px', color: '#ffffff22', fontSize: '0.7rem' }}>
          <FileImage size={30} style={{ marginBottom: 10, opacity: 0.25, display: 'block', margin: '0 auto 10px' }} />No images yet
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SLabel accent={accent}>UPLOADED ({images.length})</SLabel>
          {images.map((img) => {
            const open = expanded === img.id;
            return (
              <CardBox key={img.id} style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', cursor: 'pointer' }} onClick={() => setExpanded(open ? null : img.id)}>
                  <div style={{ width: 36, height: 36, borderRadius: 5, overflow: 'hidden', backgroundColor: CARD2, flexShrink: 0, border: '1px solid #222' }}>
                    {img.src ? <img src={img.src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <FileImage size={16} style={{ color: '#ffffff22', margin: '10px auto', display: 'block' }} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: '#fff', fontSize: '0.7rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{img.imageName ?? img.label}</div>
                    <div style={{ color: '#ffffff33', fontSize: '0.6rem', marginTop: 2 }}>{`${Math.round(img.opacity * 100)}% opacity • ${img.scale.toFixed(1)}× scale`}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button onClick={(e) => { e.stopPropagation(); onUpdate(img.id, { visible: !img.visible }); }} style={{ width: 26, height: 26, borderRadius: 4, cursor: 'pointer', backgroundColor: 'transparent', border: '1px solid #333', color: img.visible ? accent : '#ffffff33', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{img.visible ? <Eye size={12} /> : <EyeOff size={12} />}</button>
                    <button onClick={(e) => { e.stopPropagation(); onRemove(img.id); }} style={{ width: 26, height: 26, borderRadius: 4, cursor: 'pointer', backgroundColor: 'transparent', border: '1px solid #333', color: '#ff4d4d66', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Trash2 size={12} /></button>
                    <div style={{ width: 26, height: 26, borderRadius: 4, backgroundColor: 'transparent', border: '1px solid #333', color: '#ffffff44', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'none' }}><ChevronDown size={12} /></div>
                  </div>
                </div>
                {open && (
                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <Slider label="OPACITY" value={img.opacity} min={0} max={1} step={0.01} display={`${Math.round(img.opacity * 100)}%`} onChange={(v) => onUpdate(img.id, { opacity: v })} accent={accent} />
                    <Slider label="SCALE"   value={img.scale}   min={0.1} max={5} step={0.05} display={`${img.scale.toFixed(2)}×`}             onChange={(v) => onUpdate(img.id, { scale: v })} accent={accent} />
                    <div style={{ display: 'flex', gap: 8 }}>
                      {[['X POS','x'],['Y POS','y']].map(([lbl, field]) => (
                        <div key={field} style={{ flex: 1 }}>
                          <div style={{ color: '#ffffff44', fontSize: '0.6rem', marginBottom: 4 }}>{lbl}</div>
                          <input type="number" value={Math.round((img as any)[field])} onChange={(e) => onUpdate(img.id, { [field]: parseInt(e.target.value) || 0 })} style={{ width: '100%', padding: '5px 8px', borderRadius: 5, backgroundColor: CARD2, border: '1px solid #222', color: '#fff', fontSize: '0.68rem', outline: 'none' }} />
                        </div>
                      ))}
                    </div>
                    <PinBtn pinned={img.pinned} onClick={() => onUpdate(img.id, { pinned: !img.pinned })} accent={accent} />
                  </div>
                )}
              </CardBox>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ════════════════════════ SETTINGS PANEL ════════════════════════════════ */

type UpdateLatest = { version: string; channel?: string; url: string; notes?: string; mandatory?: boolean };
type UpdateStatus =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'latest';   currentVersion: string }
  | { kind: 'newer';    currentVersion: string; latest: UpdateLatest }
  | { kind: 'error';    error: string };

function SettingsPanel({
  accent, onAccentChange,
  overlayEnabled, onToggleOverlay,
  displays, displayId, onSelectDisplay,
  isLocked, onToggleLock,
  inputHooksEnabled, onToggleInputHooks,
  update, onCheckUpdates,
  hasElectron,
}: {
  accent: string;
  onAccentChange: (c: string) => void;
  overlayEnabled: boolean;
  onToggleOverlay: (next: boolean) => void;
  displays: Array<{ id: number; label: string; bounds: { x: number; y: number; width: number; height: number }; isPrimary: boolean; scaleFactor: number }>;
  displayId: number | null;
  onSelectDisplay: (id: number) => void;
  isLocked: boolean;
  onToggleLock: (locked: boolean) => void;
  inputHooksEnabled: boolean;
  onToggleInputHooks: (next: boolean) => void;
  update: UpdateStatus;
  onCheckUpdates: () => void;
  hasElectron: boolean;
}) {
  const [hexInput, setHexInput] = useState(accent);
  const [startup, setStartup]   = useState(false);
  const [editGrid, setEditGrid] = useState(true);
  const [perfMode, setPerfMode] = useState(false);
  const applyHex = (v: string) => { const c = v.startsWith('#') ? v : '#'+v; if (/^#[0-9A-Fa-f]{6}$/.test(c)) onAccentChange(c); };
  const setStartupAndPersist = (v: boolean) => {
    setStartup(v);
    (window as any).electron?.setLaunchOnStartup?.(v);
  };
  const activeDisplayId = displayId ?? displays.find(d => d.isPrimary)?.id ?? displays[0]?.id ?? null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 style={{ color: '#fff', fontSize: '0.9rem', letterSpacing: '0.15em', margin: 0, marginBottom: 4 }}>SETTINGS</h2>
        <p  style={{ color: '#ffffff44', fontSize: '0.68rem', margin: 0 }}>Application preferences &amp; theming</p>
      </div>

      {hasElectron && (
        <CardBox>
          <SLabel accent={accent}>LIVE OVERLAY</SLabel>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
            <div>
              <div style={{ color: '#fff', fontSize: '0.7rem' }}>OVERLAY ACTIVE</div>
              <div style={{ color: '#ffffff33', fontSize: '0.6rem', marginTop: 2 }}>
                {overlayEnabled ? 'Crosshair + widgets visible on selected display' : 'Overlay is disabled'}
              </div>
            </div>
            <Toggle on={overlayEnabled} onChange={onToggleOverlay} accent={accent} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
            <div>
              <div style={{ color: '#fff', fontSize: '0.7rem' }}>CLICK-THROUGH</div>
              <div style={{ color: '#ffffff33', fontSize: '0.6rem', marginTop: 2 }}>
                Always on — clicks pass through to game/desktop. Edit positions in PREVIEW or via X/Y inputs.
              </div>
            </div>
            <div style={{ color: accent + '99', fontSize: '0.55rem', letterSpacing: '0.1em', padding: '4px 8px', border: `1px solid ${accent}44`, borderRadius: 4 }}>ALWAYS ON</div>
          </div>

          <div style={{ paddingTop: 14 }}>
            <div style={{ color: accent + 'aa', fontSize: '0.55rem', letterSpacing: '0.14em', marginBottom: 8 }}>OVERLAY DISPLAY</div>
            {displays.length === 0 && (
              <div style={{ color: '#ffffff44', fontSize: '0.62rem', padding: '8px 0' }}>Detecting displays…</div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {displays.map((d) => {
                const selected = d.id === activeDisplayId;
                return (
                  <button key={d.id} onClick={() => onSelectDisplay(d.id)}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '10px 12px', borderRadius: 6, cursor: 'pointer',
                      backgroundColor: selected ? accent + '15' : CARD2,
                      border: `1px solid ${selected ? accent : '#2a2a2a'}`,
                      color: selected ? '#fff' : '#ffffff88',
                      fontSize: '0.66rem', letterSpacing: '0.06em',
                      textAlign: 'left', fontFamily: "'JetBrains Mono', monospace",
                      transition: 'all 0.15s',
                    }}>
                    <span>
                      {d.label}{d.isPrimary ? ' • PRIMARY' : ''}
                      <span style={{ color: '#ffffff44', marginLeft: 8 }}>
                        {d.bounds.width}×{d.bounds.height}{d.scaleFactor !== 1 ? ` @${d.scaleFactor}x` : ''}
                      </span>
                    </span>
                    {selected && <Check size={12} style={{ color: accent }} />}
                  </button>
                );
              })}
            </div>
          </div>
        </CardBox>
      )}
      <CardBox>
        <SLabel accent={accent}>ACCENT COLOR</SLabel>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {COLOR_PRESETS.map((p) => (
            <button key={p.hex} title={p.name} onClick={() => { onAccentChange(p.hex); setHexInput(p.hex); }} style={{ width: 32, height: 32, borderRadius: 6, cursor: 'pointer', backgroundColor: p.hex, flexShrink: 0, border: accent.toLowerCase() === p.hex.toLowerCase() ? '2px solid #fff' : '2px solid transparent', boxShadow: accent.toLowerCase() === p.hex.toLowerCase() ? `0 0 12px ${p.hex}88` : 'none', transition: 'all 0.15s' }} />
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ width: 32, height: 32, borderRadius: 6, backgroundColor: accent, border: '1px solid rgba(255,255,255,0.15)', flexShrink: 0 }} />
          <input value={hexInput} onChange={(e) => setHexInput(e.target.value)} onBlur={() => applyHex(hexInput)} onKeyDown={(e) => e.key === 'Enter' && applyHex(hexInput)} placeholder="#A984FF" style={{ flex: 1, padding: '7px 10px', borderRadius: 6, backgroundColor: CARD2, border: '1px solid #2a2a2a', color: '#fff', fontSize: '0.72rem', outline: 'none', letterSpacing: '0.05em' }} />
          <button onClick={() => { onAccentChange('#A984FF'); setHexInput('#A984FF'); }} style={{ width: 32, height: 32, borderRadius: 6, cursor: 'pointer', backgroundColor: CARD2, border: '1px solid #2a2a2a', color: '#ffffff44', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><RotateCcw size={13} /></button>
        </div>
        <div style={{ marginTop: 12, height: 3, borderRadius: 2, background: `linear-gradient(90deg, ${accent}, ${accent}44)` }} />
      </CardBox>
      <CardBox>
        <SLabel accent={accent}>GENERAL</SLabel>
        {[
          { label: 'LAUNCH ON STARTUP',   sub: 'Auto-start with system',   val: startup,  set: setStartupAndPersist  },
          { label: 'SHOW EDIT GRID',       sub: 'Grid lines in edit mode', val: editGrid, set: setEditGrid },
          { label: 'PERFORMANCE MODE',      sub: perfMode ? 'Capped to 30 FPS — saves GPU' : 'Unlimited FPS — full smoothness', val: perfMode, set: setPerfMode },
          { label: 'GAME INPUT MIRROR',     sub: inputHooksEnabled ? 'ON — visualizers reflect real input even while a game has focus. ⚠ May trip Vanguard / Valorant. Safe for EAC / BattlEye.' : 'OFF — visualizers only animate while Spice is focused. Recommended for Vanguard-protected games.', val: inputHooksEnabled, set: onToggleInputHooks },
        ].map(({ label, sub, val, set }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
            <div>
              <div style={{ color: '#fff', fontSize: '0.7rem' }}>{label}</div>
              <div style={{ color: '#ffffff33', fontSize: '0.6rem', marginTop: 2 }}>{sub}</div>
            </div>
            <Toggle on={val} onChange={set} accent={accent} />
          </div>
        ))}
      </CardBox>
      {hasElectron && (
        <CardBox>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <SLabel accent={accent}>UPDATES</SLabel>
            <button onClick={onCheckUpdates}
              disabled={update.kind === 'checking'}
              style={{ padding: '5px 10px', borderRadius: 5, cursor: update.kind === 'checking' ? 'default' : 'pointer', backgroundColor: 'transparent', border: `1px solid ${accent}55`, color: accent, fontSize: '0.58rem', letterSpacing: '0.1em', fontFamily: "'JetBrains Mono', monospace", opacity: update.kind === 'checking' ? 0.5 : 1 }}>
              {update.kind === 'checking' ? 'CHECKING…' : 'CHECK NOW ↻'}
            </button>
          </div>

          {update.kind === 'idle' && (
            <div style={{ color: '#ffffff44', fontSize: '0.62rem', padding: '4px 0' }}>
              Click CHECK NOW to look for a newer release.
            </div>
          )}

          {update.kind === 'checking' && (
            <div style={{ color: '#ffffff66', fontSize: '0.62rem', padding: '4px 0' }}>
              Contacting evzero.org…
            </div>
          )}

          {update.kind === 'latest' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
              <Check size={12} style={{ color: '#39FF14' }} />
              <span style={{ color: '#fff', fontSize: '0.66rem' }}>You're on the latest version</span>
              <span style={{ color: '#ffffff44', fontSize: '0.6rem' }}>({update.currentVersion})</span>
            </div>
          )}

          {update.kind === 'error' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
              <X size={12} style={{ color: '#ff6b6b' }} />
              <span style={{ color: '#ffffff77', fontSize: '0.62rem' }}>Couldn't reach update server — {update.error}</span>
            </div>
          )}

          {update.kind === 'newer' && (
            <div style={{
              padding: '12px 14px', borderRadius: 7,
              backgroundColor: accent + '12',
              border: `1px solid ${accent}66`,
              boxShadow: `0 0 18px ${accent}22`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 10 }}>
                <div>
                  <div style={{ color: '#fff', fontSize: '0.72rem', letterSpacing: '0.05em' }}>UPDATE AVAILABLE</div>
                  <div style={{ color: accent, fontSize: '0.62rem', marginTop: 3, letterSpacing: '0.05em' }}>
                    v{update.currentVersion} → v{update.latest.version}{update.latest.channel ? `-${update.latest.channel}` : ''}
                  </div>
                </div>
                <button onClick={() => (window as any).electron?.openExternal?.(update.latest.url)}
                  style={{ padding: '8px 12px', borderRadius: 5, cursor: 'pointer', backgroundColor: accent, color: BG, border: 'none', fontSize: '0.62rem', letterSpacing: '0.12em', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", whiteSpace: 'nowrap', flexShrink: 0, boxShadow: `0 0 12px ${accent}55` }}>
                  DOWNLOAD ↗
                </button>
              </div>
              {update.latest.notes && (
                <div style={{ color: '#ffffff88', fontSize: '0.6rem', whiteSpace: 'pre-line', lineHeight: 1.5, paddingTop: 6, borderTop: `1px solid ${accent}22` }}>
                  {update.latest.notes}
                </div>
              )}
              <div style={{ color: '#ffffff44', fontSize: '0.55rem', marginTop: 8, letterSpacing: '0.06em' }}>
                Opens in your browser. Extract the new ZIP and replace this folder. Settings + profiles are kept.
              </div>
            </div>
          )}
        </CardBox>
      )}

      <CardBox>
        <SLabel accent={accent}>ABOUT SPICE</SLabel>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}>
          <span style={{ color: '#ffffff33', fontSize: '0.65rem' }}>BUILD</span>
          <span style={{ color: accent, fontSize: '0.65rem' }}>v0.1.3-alpha</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}>
          <span style={{ color: '#ffffff33', fontSize: '0.65rem' }}>PRODUCT</span>
          <span style={{ color: accent, fontSize: '0.65rem' }}>Spice by EvZero</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 0' }}>
          <span style={{ color: '#ffffff33', fontSize: '0.65rem' }}>WEBSITE</span>
          <button
            onClick={() => {
              const e = (window as any).electron;
              if (e?.openExternal) e.openExternal('https://evzero.org');
              else window.open('https://evzero.org', '_blank');
            }}
            style={{ color: accent, fontSize: '0.65rem', cursor: 'pointer', backgroundColor: 'transparent', border: 'none', padding: 0, fontFamily: "'JetBrains Mono', monospace", textDecoration: 'underline', textUnderlineOffset: 2 }}>
            evzero.org ↗
          </button>
        </div>
      </CardBox>
    </div>
  );
}

/* ════════════════════════ PROFILES PANEL ════════════════════════════════ */

function AvatarCircle({
  profile, size = 90, accent, editable = false, onChange,
}: { profile: Profile; size?: number; accent: string; editable?: boolean; onChange?: (src: string) => void }) {
  const [hovered, setHovered] = useState(false);
  const initial = (profile.name[0] ?? '?').toUpperCase();

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onChange) return;
    const r = new FileReader();
    r.onload = (ev) => onChange(ev.target?.result as string);
    r.readAsDataURL(file);
    e.target.value = '';
  };

  const inner = (
    <div
      onMouseEnter={() => editable && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: size, height: size, borderRadius: '50%',
        border: `2px solid ${hovered ? accent : accent + '55'}`,
        backgroundColor: accent + '18',
        position: 'relative', overflow: 'hidden',
        boxShadow: hovered ? `0 0 24px ${accent}44` : `0 0 0 4px ${accent}0f`,
        transition: 'all 0.22s ease', flexShrink: 0,
      }}
    >
      {profile.avatar
        ? <img src={profile.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: accent, fontSize: size * 0.36, fontWeight: 700, letterSpacing: '-0.02em' }}>{initial}</div>
      }
      {editable && (
        <div style={{ position: 'absolute', inset: 0, backgroundColor: '#000000aa', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, opacity: hovered ? 1 : 0, transition: 'opacity 0.2s', borderRadius: '50%' }}>
          <Upload size={size * 0.22} color="#fff" />
          <span style={{ color: '#fff', fontSize: '0.5rem', letterSpacing: '0.1em' }}>UPLOAD</span>
        </div>
      )}
    </div>
  );

  if (!editable) return inner;
  return (
    <label style={{ cursor: 'pointer', display: 'block' }}>
      <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
      {inner}
    </label>
  );
}

function ProfilesPanel({
  profiles, activeId, onSetActive, onUpdateProfile, onAddProfile, onDeleteProfile, accent,
}: {
  profiles: Profile[]; activeId: string;
  onSetActive: (id: string) => void;
  onUpdateProfile: (id: string, u: Partial<Profile>) => void;
  onAddProfile: (p: Profile) => void;
  onDeleteProfile: (id: string) => void;
  accent: string;
}) {
  const active = profiles.find(p => p.id === activeId) ?? profiles[0];
  const [editName, setEditName] = useState(active?.name ?? '');
  const [editBio,  setEditBio]  = useState(active?.bio  ?? '');
  const [editAv,   setEditAv]   = useState(active?.avatar);
  const [saved,    setSaved]    = useState(false);

  useEffect(() => {
    setEditName(active?.name ?? '');
    setEditBio(active?.bio   ?? '');
    setEditAv(active?.avatar);
    setSaved(false);
  }, [activeId]);

  const handleSave = () => {
    if (!editName.trim()) return;
    onUpdateProfile(activeId, { name: editName.trim().toUpperCase(), bio: editBio, avatar: editAv });
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  const handleAdd = () => {
    const id = `p-${Date.now()}`;
    onAddProfile({ id, name: `PROFILE ${profiles.length + 1}` });
  };

  const inputBase: React.CSSProperties = {
    width: '100%', padding: '9px 12px', borderRadius: 7,
    backgroundColor: CARD2, border: '1px solid #2a2a2a',
    color: '#fff', fontSize: '0.75rem', outline: 'none',
    letterSpacing: '0.05em', boxSizing: 'border-box', transition: 'border-color 0.2s',
    fontFamily: "'JetBrains Mono', monospace",
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h2 style={{ color: '#fff', fontSize: '0.9rem', letterSpacing: '0.15em', margin: 0, marginBottom: 4 }}>PROFILES</h2>
        <p  style={{ color: '#ffffff44', fontSize: '0.68rem', margin: 0 }}>Manage identities, names &amp; profile pictures</p>
      </div>

      {/* ── Active profile editor ── */}
      <CardBox>
        <SLabel accent={accent}>ACTIVE PROFILE</SLabel>

        {/* Avatar */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 22 }}>
          <AvatarCircle profile={{ ...active, avatar: editAv, name: editName || active.name }} size={96} accent={accent} editable onChange={(src) => setEditAv(src)} />
        </div>

        {/* Name */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ color: '#ffffff44', fontSize: '0.6rem', letterSpacing: '0.08em', marginBottom: 6 }}>DISPLAY NAME</div>
          <input
            value={editName}
            onChange={(e) => setEditName(e.target.value.toUpperCase())}
            onFocus={(e) => (e.target.style.borderColor = accent + '77')}
            onBlur={(e)  => (e.target.style.borderColor = '#2a2a2a')}
            placeholder="ENTER NAME…"
            maxLength={24}
            style={inputBase}
          />
        </div>

        {/* Bio */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ color: '#ffffff44', fontSize: '0.6rem', letterSpacing: '0.08em', marginBottom: 6 }}>BIO <span style={{ color: '#ffffff22' }}>(optional)</span></div>
          <textarea
            value={editBio}
            onChange={(e) => setEditBio(e.target.value)}
            onFocus={(e) => (e.target.style.borderColor = accent + '77')}
            onBlur={(e)  => (e.target.style.borderColor = '#2a2a2a')}
            placeholder="Short description…"
            maxLength={80}
            rows={2}
            style={{ ...inputBase, resize: 'none', lineHeight: 1.6 }}
          />
          <div style={{ color: '#ffffff22', fontSize: '0.55rem', marginTop: 3, textAlign: 'right' }}>{editBio.length}/80</div>
        </div>

        {/* Save */}
        <button onClick={handleSave} style={{
          width: '100%', padding: '9px', borderRadius: 7, cursor: 'pointer',
          backgroundColor: saved ? accent + '28' : accent,
          border: `1px solid ${accent}`,
          color: saved ? accent : BG,
          fontSize: '0.7rem', letterSpacing: '0.12em',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
          transition: 'all 0.22s', fontFamily: "'JetBrains Mono', monospace",
        }}>
          {saved ? <><Check size={13} /> SAVED</> : 'SAVE CHANGES'}
        </button>
      </CardBox>

      {/* ── All profiles grid ── */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <SLabel accent={accent}>ALL PROFILES ({profiles.length})</SLabel>
          <button onClick={handleAdd} style={{ padding: '4px 10px', borderRadius: 5, cursor: 'pointer', backgroundColor: accent + '22', border: `1px solid ${accent}55`, color: accent, fontSize: '0.6rem', display: 'flex', alignItems: 'center', gap: 4, fontFamily: "'JetBrains Mono', monospace" }}>
            <Plus size={10} /> NEW
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {profiles.map((p) => {
            const isActive = p.id === activeId;
            return (
              <div key={p.id} style={{
                backgroundColor: isActive ? accent + '15' : CARD,
                border: `1px solid ${isActive ? accent + '66' : '#222'}`,
                borderRadius: 10, padding: '14px 10px',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 9,
                position: 'relative', transition: 'all 0.15s',
              }}>
                {/* Active dot */}
                {isActive && <div style={{ position: 'absolute', top: 7, right: 7, width: 7, height: 7, borderRadius: '50%', backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }} />}

                <AvatarCircle profile={p} size={48} accent={accent} />

                <div style={{ textAlign: 'center', width: '100%' }}>
                  <div style={{ color: isActive ? '#fff' : '#ffffff77', fontSize: '0.62rem', letterSpacing: '0.04em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
                  {p.bio && <div style={{ color: '#ffffff33', fontSize: '0.54rem', marginTop: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.bio}</div>}
                </div>

                <div style={{ display: 'flex', gap: 5, width: '100%' }}>
                  {isActive ? (
                    <div style={{ flex: 1, textAlign: 'center', color: accent + '99', fontSize: '0.54rem', padding: '4px 0', border: `1px solid ${accent}33`, borderRadius: 4 }}>ACTIVE</div>
                  ) : (
                    <>
                      <button onClick={() => onSetActive(p.id)} style={{ flex: 1, padding: '5px 0', borderRadius: 4, cursor: 'pointer', backgroundColor: accent + '22', border: `1px solid ${accent}55`, color: accent, fontSize: '0.54rem', fontFamily: "'JetBrains Mono', monospace" }}>SET</button>
                      <button onClick={() => onDeleteProfile(p.id)} style={{ width: 24, borderRadius: 4, cursor: 'pointer', backgroundColor: 'transparent', border: '1px solid #333', color: '#ff4d4d66', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Trash2 size={9} /></button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════ COMPACT HUD ═══════════════════════════════════ */

function CompactHUD({ onBack, accent }: { onBack: () => void; accent: string }) {
  return (
    <div style={{ position: 'fixed', top: 16, right: 16, zIndex: 9999 }}>
      <button onClick={onBack}
        style={{ padding: '7px 12px', borderRadius: 6, cursor: 'pointer', fontSize: '0.62rem', letterSpacing: '0.1em', backgroundColor: 'rgba(8,8,8,0.92)', backdropFilter: 'blur(16px)', border: `1px solid ${accent}55`, color: accent, display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'JetBrains Mono', monospace" }}>
        <Settings size={11} /> MANAGER
      </button>
    </div>
  );
}

/* ═══════════════════ DRAGGABLE OVERLAY ITEM ════════════════════════════ */

function DraggableItem({ widget, isLocked, accent, pressedKeys, mouseButtons, scrollUp, scrollDown, onUpdate }: {
  widget: Widget; isLocked: boolean; accent: string;
  pressedKeys: Set<string>;
  mouseButtons: { left: boolean; right: boolean; middle: boolean; m4: boolean; m5: boolean };
  scrollUp: boolean; scrollDown: boolean;
  onUpdate: (u: Partial<Widget>) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);
  const [resizing, setResizing] = useState(false);
  const resizeRef = useRef<{ sx: number; sy: number; os: number } | null>(null);

  // Stable callback ref so drag/resize effects don't tear down on every parent
  // re-render (which was losing mouseup events mid-drag and causing widgets
  // to stick to the cursor).
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;

  useEffect(() => {
    if (!dragging) return;
    const mv = (e: MouseEvent) => {
      if (!dragRef.current) return;
      onUpdateRef.current({ x: dragRef.current.ox + e.clientX - dragRef.current.sx, y: dragRef.current.oy + e.clientY - dragRef.current.sy });
    };
    const up = () => { setDragging(false); dragRef.current = null; };
    window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
    return () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); };
  }, [dragging]);

  useEffect(() => {
    if (!resizing) return;
    const mv = (e: MouseEvent) => {
      if (!resizeRef.current) return;
      const dx = e.clientX - resizeRef.current.sx;
      const dy = e.clientY - resizeRef.current.sy;
      const delta = (dx + dy) / 150;
      const next = Math.max(0.05, Math.min(6, resizeRef.current.os + delta));
      onUpdateRef.current({ scale: next });
    };
    const up = () => { setResizing(false); resizeRef.current = null; };
    window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
    return () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); };
  }, [resizing]);

  if (!widget.visible) return null;

  const pos: React.CSSProperties = widget.centered
    ? { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }
    : { position: 'absolute', left: widget.x, top: widget.y };

  const resolvedChColor = (!widget.chColor || widget.chColor === '__accent__') ? accent : widget.chColor;
  const gap = widget.gap ?? 5, len = widget.lineLength ?? 10, thick = widget.thickness ?? 1.5;
  const leftKey = widget.customLeft ?? 'q', rightKey = widget.customRight ?? 'e';
  const shown = widget.mouseButtonsShown ?? DEFAULT_MOUSE_BTNS;
  const extraKeys = widget.extraKeys ?? [];

  const renderContent = () => {
    if (widget.type === 'crosshair') {
      // Custom uploaded image overrides the preset
      if (widget.src) {
        return <img src={widget.src} alt="" draggable={false}
          style={{ opacity: widget.opacity, transform: `scale(${widget.scale})`, transformOrigin: 'center', maxWidth: 220, maxHeight: 220, objectFit: 'contain', display: 'block' }} />;
      }
      return (
        <div style={{ opacity: widget.opacity, transform: `scale(${widget.scale})` }}>
          <CrosshairSVG preset={widget.preset} size={48} color={resolvedChColor}
            gap={gap} len={len} thick={thick} showDot={widget.showDot}
            outline={widget.outline} outlineColor={widget.outlineColor ?? '#000000'} outlineThick={widget.outlineThick ?? 1}
            dotSize={widget.dotSize} dotColor={widget.dotColor} />
        </div>
      );
    }
    if (widget.type === 'wasd') {
      const ks = 34, g = 4;
      return (
        <div style={{ opacity: widget.opacity, display: 'flex', flexDirection: 'column', gap: g, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: g, alignItems: 'center' }}>
            {(widget.showCustomLeft ?? true) && <KeyCap label={leftKey.toUpperCase()} pressed={pressedKeys.has(leftKey)} width={ks} height={ks} accent={accent} fsize="0.6rem" />}
            <KeyCap label="W" pressed={pressedKeys.has('w')} width={ks} height={ks} accent={accent} fsize="0.6rem" />
            {(widget.showCustomRight ?? true) && <KeyCap label={rightKey.toUpperCase()} pressed={pressedKeys.has(rightKey)} width={ks} height={ks} accent={accent} fsize="0.6rem" />}
          </div>
          <div style={{ display: 'flex', gap: g }}>
            <KeyCap label="A" pressed={pressedKeys.has('a')} width={ks} height={ks} accent={accent} fsize="0.6rem" />
            <KeyCap label="S" pressed={pressedKeys.has('s')} width={ks} height={ks} accent={accent} fsize="0.6rem" />
            <KeyCap label="D" pressed={pressedKeys.has('d')} width={ks} height={ks} accent={accent} fsize="0.6rem" />
          </div>
          {(widget.showSpace ?? true) && <KeyCap label="SPACE" pressed={pressedKeys.has(' ') || pressedKeys.has('space')} width={ks*3+g*2} height={24} accent={accent} fsize="0.46rem" />}
          {extraKeys.length > 0 && (
            <div style={{ display: 'flex', gap: g }}>
              {extraKeys.map(ek => <KeyCap key={ek.id} label={ek.key.toUpperCase()} pressed={pressedKeys.has(ek.key.toLowerCase())} width={ks} height={ks} accent={accent} fsize="0.6rem" />)}
            </div>
          )}
        </div>
      );
    }
    if (widget.type === 'mouse') {
      return (
        <div style={{ opacity: widget.opacity }}>
          <MinimalMouseButtons left={mouseButtons.left} right={mouseButtons.right} middle={mouseButtons.middle}
            m4={mouseButtons.m4} m5={mouseButtons.m5} scrollUp={scrollUp} scrollDown={scrollDown}
            shown={shown} accent={accent} />
        </div>
      );
    }
    if (widget.type === 'image' && widget.src) {
      return <img src={widget.src} alt={widget.imageName} draggable={false} style={{ opacity: widget.opacity, transform: `scale(${widget.scale})`, maxWidth: 200, maxHeight: 200, objectFit: 'contain', display: 'block' }} />;
    }
    return null;
  };

  return (
    <div style={pos}
      onMouseDown={(e) => { if (isLocked || widget.centered) return; setDragging(true); dragRef.current = { sx: e.clientX, sy: e.clientY, ox: widget.x, oy: widget.y }; }}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      className={!isLocked && !widget.centered ? 'cursor-move' : ''}>
      {!isLocked && (hovered || dragging || resizing) && !widget.centered && (
        <>
          <div style={{ position: 'absolute', inset: -7, borderRadius: 5, border: `1.5px solid ${accent}`, boxShadow: `0 0 14px ${accent}44`, pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', top: -20, left: -2, backgroundColor: accent, color: BG, fontSize: '0.5rem', padding: '2px 6px', borderRadius: 3, display: 'flex', alignItems: 'center', gap: 3, pointerEvents: 'none', whiteSpace: 'nowrap' }}>
            <Move size={7} />{widget.label}{widget.type === 'image' ? ` • ${widget.scale.toFixed(2)}×` : ''}
          </div>
          {widget.type === 'image' && (
            <div
              onMouseDown={(e) => {
                e.stopPropagation();
                setResizing(true);
                resizeRef.current = { sx: e.clientX, sy: e.clientY, os: widget.scale };
              }}
              title="Drag to resize"
              style={{
                position: 'absolute', bottom: -9, right: -9,
                width: 14, height: 14, borderRadius: 3,
                backgroundColor: accent, border: `2px solid ${BG}`,
                cursor: 'nwse-resize',
                boxShadow: `0 0 8px ${accent}aa`,
                zIndex: 2,
              }}
            />
          )}
        </>
      )}
      {renderContent()}
    </div>
  );
}

/* ══════════════════════════ OVERLAY VIEW ════════════════════════════════ */

function OverlayView({ widgets, isLocked, onToggleLock, onUpdateWidget, onBack, pressedKeys, mouseButtons, scrollUp, scrollDown, accent, inputHooksEnabled }: {
  widgets: Widget[]; isLocked: boolean; onToggleLock: () => void;
  onUpdateWidget: (id: string, u: Partial<Widget>) => void; onBack: () => void;
  pressedKeys: Set<string>;
  mouseButtons: { left: boolean; right: boolean; middle: boolean; m4: boolean; m5: boolean };
  scrollUp: boolean; scrollDown: boolean; accent: string;
  inputHooksEnabled: boolean;
}) {
  // When the input-hook feature is disabled, the WASD/mouse visualizers are
  // entirely off — don't render their layers at all (they'd appear as empty
  // un-animated keycaps otherwise).
  const renderable = widgets.filter((w) =>
    w.visible && (inputHooksEnabled || (w.type !== 'wasd' && w.type !== 'mouse'))
  );
  return (
    <div className="scanlines" style={{ width: '100vw', height: '100vh', overflow: 'hidden', position: 'relative', backgroundColor: '#111', backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 59px, rgba(255,255,255,0.02) 60px), repeating-linear-gradient(90deg, transparent, transparent 59px, rgba(255,255,255,0.02) 60px)' }}>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
        <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.04)', fontFamily: 'monospace', userSelect: 'none' }}>
          <div style={{ fontSize: '2.8rem', letterSpacing: '0.35em', marginBottom: 12 }}>[ GAME SIMULATION ]</div>
          <div style={{ fontSize: '0.85rem', letterSpacing: '0.2em' }}>OVERLAY IS ACTIVE ABOVE THIS LAYER</div>
        </div>
      </div>
      {!isLocked && <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: `linear-gradient(${accent}0c 1px, transparent 1px), linear-gradient(90deg, ${accent}0c 1px, transparent 1px)`, backgroundSize: '50px 50px' }} />}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: isLocked ? 'none' : 'auto' }}>
        {renderable.map((w) => (
          <DraggableItem key={w.id} widget={w} isLocked={isLocked} accent={accent}
            pressedKeys={pressedKeys} mouseButtons={mouseButtons}
            scrollUp={scrollUp} scrollDown={scrollDown}
            onUpdate={(u) => onUpdateWidget(w.id, u)} />
        ))}
      </div>
      <CompactHUD onBack={onBack} accent={accent} />
    </div>
  );
}

/* ══════════════════════════════ LOGIN SCREEN ═══════════════════════════ */

const SPICE_PASSWORD = 'alphatest1';

function LoginScreen({ accent, onUnlock }: { accent: string; onUnlock: () => void }) {
  const [pw, setPw] = useState('');
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const submit = () => {
    if (pw === SPICE_PASSWORD) {
      try { sessionStorage.setItem('spice-unlocked', '1'); } catch {}
      (window as any).electron?.loginComplete?.();
      onUnlock();
    } else {
      setError(true);
      setShake(true);
      setTimeout(() => setShake(false), 420);
      setPw('');
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  };

  return (
    <div style={{
      width: '100vw', height: '100vh', backgroundColor: BG,
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
      position: 'relative', fontFamily: "'JetBrains Mono', monospace",
      backgroundImage: `
        repeating-linear-gradient(0deg, transparent, transparent 39px, rgba(255,255,255,0.012) 40px),
        repeating-linear-gradient(90deg, transparent, transparent 39px, rgba(255,255,255,0.012) 40px)
      `,
    }}>
      {/* Drag region + minimal window controls */}
      <div style={{ height: 38, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 10px', borderBottom: '1px solid rgba(255,255,255,0.04)', WebkitAppRegion: 'drag', position: 'relative', zIndex: 5 } as React.CSSProperties}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <SpiceLogo size={14} color={accent + 'aa'} />
          <span style={{ color: '#ffffff66', fontSize: '0.6rem', letterSpacing: '0.2em' }}>SPICE</span>
        </div>
        <div style={{ display: 'flex', gap: 2, WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          <button onClick={() => (window as any).electron?.minimize?.()} title="Minimize"
            style={{ width: 30, height: 26, borderRadius: 4, cursor: 'pointer', backgroundColor: 'transparent', border: 'none', color: '#ffffff77', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#ffffff77'; }}>
            <Minus size={13} strokeWidth={1.6} />
          </button>
          <button onClick={() => (window as any).electron?.close?.()} title="Close"
            style={{ width: 30, height: 26, borderRadius: 4, cursor: 'pointer', backgroundColor: 'transparent', border: 'none', color: '#ffffff77', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#e81123'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#ffffff77'; }}>
            <X size={13} strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Ambient glow */}
      <div style={{ position: 'absolute', top: '15%', left: '50%', transform: 'translateX(-50%)', width: '70%', height: '70%', borderRadius: '50%', background: `radial-gradient(circle, ${accent}14 0%, transparent 65%)`, pointerEvents: 'none', zIndex: 0 }} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26, position: 'relative', zIndex: 1, padding: '0 28px' }}>
        {/* Brand mark */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <div style={{ position: 'relative' }}>
            <div style={{ position: 'absolute', inset: -14, borderRadius: '50%', background: `radial-gradient(circle, ${accent}22 0%, transparent 70%)`, pointerEvents: 'none' }} />
            <SpiceLogo size={44} color={accent} />
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: '#fff', fontSize: '1.05rem', letterSpacing: '0.42em', fontWeight: 600 }}>SPICE</div>
            <div style={{ color: accent + '99', fontSize: '0.52rem', letterSpacing: '0.3em', marginTop: 5 }}>BY EVZERO</div>
          </div>
        </div>

        {/* Auth form */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 11, width: '100%', maxWidth: 280, animation: shake ? 'spice-shake 0.42s' : undefined }}>
          <div style={{ color: '#ffffff44', fontSize: '0.5rem', letterSpacing: '0.2em' }}>[ AUTHENTICATION REQUIRED ]</div>
          <input
            ref={inputRef}
            type="password"
            value={pw}
            onChange={(e) => { setPw(e.target.value); if (error) setError(false); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
            placeholder="••••••••"
            autoComplete="off"
            spellCheck={false}
            style={{
              width: '100%',
              padding: '12px 14px',
              borderRadius: 6,
              backgroundColor: '#0F0F0F',
              border: `1px solid ${error ? '#ff4d6d' : accent + '33'}`,
              color: '#fff',
              fontSize: '0.85rem',
              letterSpacing: '0.35em',
              fontFamily: "'JetBrains Mono', monospace",
              outline: 'none',
              textAlign: 'center',
              transition: 'border-color 0.18s, box-shadow 0.18s',
              boxShadow: error ? '0 0 16px #ff4d6d44' : 'none',
            }}
            onFocus={(e) => { if (!error) { e.currentTarget.style.borderColor = accent + 'cc'; e.currentTarget.style.boxShadow = `0 0 18px ${accent}33`; } }}
            onBlur={(e) => { if (!error) { e.currentTarget.style.borderColor = accent + '33'; e.currentTarget.style.boxShadow = 'none'; } }}
          />
          <button
            onClick={submit}
            style={{
              width: '100%', padding: '10px 14px', marginTop: 2,
              borderRadius: 6, cursor: 'pointer',
              backgroundColor: accent, color: BG, border: 'none',
              fontSize: '0.65rem', letterSpacing: '0.22em', fontWeight: 700,
              fontFamily: "'JetBrains Mono', monospace",
              boxShadow: `0 0 18px ${accent}55, 0 3px 10px rgba(0,0,0,0.5)`,
              transition: 'transform 0.08s, box-shadow 0.18s',
            }}
            onMouseDown={(e) => (e.currentTarget.style.transform = 'translateY(1px)')}
            onMouseUp={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
          >
            UNLOCK ↳
          </button>
          <div style={{ minHeight: 14, color: '#ff4d6d', fontSize: '0.58rem', letterSpacing: '0.16em', marginTop: 2 }}>
            {error ? 'ACCESS DENIED — TRY AGAIN' : ''}
          </div>
        </div>
      </div>

      <div style={{ position: 'absolute', bottom: 14, left: 0, right: 0, textAlign: 'center', color: '#ffffff22', fontSize: '0.5rem', letterSpacing: '0.22em', zIndex: 1 }}>
        BUILD v0.1.3-ALPHA
      </div>
    </div>
  );
}

/* ══════════════════════════════ APP ════════════════════════════════════ */

export default function App() {
  const isOverlayMode = typeof window !== 'undefined' && window.location.hash === '#overlay';
  const electron = (typeof window !== 'undefined' ? (window as any).electron : null) as null | {
    isElectron: boolean;
    minimize: () => void; maximize: () => void; close: () => void; quit: () => void;
    getInitialState: () => Promise<any>;
    saveState: (partial: any) => void;
    onStateChanged: (cb: (s: any) => void) => () => void;
    getDisplays: () => Promise<Array<{ id: number; label: string; bounds: { x: number; y: number; width: number; height: number }; isPrimary: boolean; scaleFactor: number }>>;
    setOverlayDisplay: (id: number) => void;
    setOverlayEnabled: (enabled: boolean) => void;
    setOverlayLocked: (locked: boolean) => void;
    setLaunchOnStartup: (enabled: boolean) => void;
    setInputHooksEnabled: (enabled: boolean) => void;
    onGlobalKey?: (cb: (p: { type: 'down' | 'up'; code: number; keycode: number }) => void) => () => void;
    onGlobalMouse?: (cb: (p: { type: 'down' | 'up'; button: number }) => void) => () => void;
    onGlobalScroll?: (cb: (p: { dir: 'up' | 'down' }) => void) => () => void;
    openExternal: (url: string) => void;
    loginComplete: () => void;
    enterPreviewFullscreen: () => void;
    exitPreviewFullscreen: () => void;
    checkUpdates: () => Promise<{ ok: boolean; error?: string; currentVersion?: string; latest?: { version: string; channel?: string; url: string; notes?: string; mandatory?: boolean } }>;
  };

  const [view, setView]               = useState<View>('manager');
  const [activeTab, setActiveTab]     = useState<Tab>('crosshairs');
  const [isLocked, setIsLocked]       = useState(true);
  const [accentColor, setAccentColor] = useState('#A984FF');
  const [minimized, setMinimized]     = useState(false);
  // Login gate — manager only. Overlay window bypasses.
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    if (isOverlayMode) return true;
    try { return sessionStorage.getItem('spice-unlocked') === '1'; } catch { return true; }
  });

  const [profiles, setProfiles] = useState<Profile[]>([
    { id: 'p-default', name: 'DEFAULT', bio: 'My main gaming profile' },
  ]);
  const [activeProfileId, setActiveProfileId] = useState('p-default');
  const activeProfile = profiles.find(p => p.id === activeProfileId) ?? profiles[0];

  const [pressedKeys,  setPressedKeys]  = useState<Set<string>>(new Set());
  const [mouseButtons, setMouseButtons] = useState({ left: false, right: false, middle: false, m4: false, m5: false });
  const [scrollUp,   setScrollUp]   = useState(false);
  const [scrollDown, setScrollDown] = useState(false);
  const scrollTimer = useRef<ReturnType<typeof setTimeout>>();

  const [widgets, setWidgets] = useState<Widget[]>([
    { id: 'crosshair-1', type: 'crosshair', x: 0, y: 0, centered: true, opacity: 0.95, scale: 1, colorize: false, pinned: false, visible: true, label: 'CROSSHAIR', preset: 'classic', gap: 5, lineLength: 10, thickness: 1.5, showDot: false, chColor: '__accent__' },
    { id: 'wasd-1', type: 'wasd', x: 30, y: 340, opacity: 1, scale: 1, colorize: false, pinned: false, visible: true, label: 'WASD KEYS', showSpace: true, showCustomLeft: true, customLeft: 'q', showCustomRight: true, customRight: 'e', extraKeys: [] },
    { id: 'mouse-1', type: 'mouse', x: 30, y: 180, opacity: 1, scale: 1, colorize: false, pinned: false, visible: true, label: 'MOUSE', mouseButtonsShown: DEFAULT_MOUSE_BTNS },
  ]);

  // Overlay window controls (state mirrors the main process / electron-store)
  const [overlayEnabled, setOverlayEnabled] = useState(false);
  const [overlayDisplayId, setOverlayDisplayId] = useState<number | null>(null);
  const [displays, setDisplays] = useState<Array<{ id: number; label: string; bounds: { x: number; y: number; width: number; height: number }; isPrimary: boolean; scaleFactor: number }>>([]);
  const [hydrated, setHydrated] = useState(false);
  const [inputHooksEnabled, setInputHooksEnabled] = useState(false);

  // Update check state — populated on mount (silent) and on manual refresh
  type UpdateLatest = { version: string; channel?: string; url: string; notes?: string; mandatory?: boolean };
  type UpdateStatus =
    | { kind: 'idle' }
    | { kind: 'checking' }
    | { kind: 'latest';   currentVersion: string }
    | { kind: 'newer';    currentVersion: string; latest: UpdateLatest }
    | { kind: 'error';    error: string };
  const [update, setUpdate] = useState<UpdateStatus>({ kind: 'idle' });

  // Hydrate from electron-store on mount, subscribe to live updates from the
  // main process. Both manager and overlay windows run this — the overlay
  // window simply renders whatever state it receives.
  useEffect(() => {
    if (!electron?.isElectron) { setHydrated(true); return; }

    let cancelled = false;
    electron.getInitialState().then((s: any) => {
      if (cancelled || !s) { setHydrated(true); return; }
      if (Array.isArray(s.profiles) && s.profiles.length) setProfiles(s.profiles);
      if (s.activeProfileId) setActiveProfileId(s.activeProfileId);
      if (Array.isArray(s.widgets) && s.widgets.length) setWidgets(s.widgets);
      if (typeof s.accentColor === 'string') setAccentColor(s.accentColor);
      if (s.overlay) {
        setOverlayEnabled(!!s.overlay.enabled);
        setOverlayDisplayId(s.overlay.displayId ?? null);
        setIsLocked(s.overlay.locked !== false);
      }
      if (s.settings) {
        setInputHooksEnabled(!!s.settings.inputHooksEnabled);
      }
      setHydrated(true);
    }).catch(() => setHydrated(true));

    const off = electron.onStateChanged((s: any) => {
      if (!s) return;
      if (Array.isArray(s.widgets)) setWidgets(s.widgets);
      if (typeof s.accentColor === 'string') setAccentColor(s.accentColor);
      if (Array.isArray(s.profiles)) setProfiles(s.profiles);
      if (s.activeProfileId) setActiveProfileId(s.activeProfileId);
      if (s.overlay) {
        setOverlayEnabled(!!s.overlay.enabled);
        setOverlayDisplayId(s.overlay.displayId ?? null);
        setIsLocked(s.overlay.locked !== false);
      }
      if (s.settings) {
        setInputHooksEnabled(!!s.settings.inputHooksEnabled);
      }
    });

    electron.getDisplays?.().then((d) => { if (!cancelled && Array.isArray(d)) setDisplays(d); });

    return () => { cancelled = true; off?.(); };
  }, []);

  // Persist state to electron-store. Only the manager window writes; the
  // overlay window is a read-only consumer. Debounced to avoid spamming IPC
  // during slider drags.
  useEffect(() => {
    if (isOverlayMode || !electron?.isElectron || !hydrated) return;
    const t = setTimeout(() => {
      electron.saveState({ widgets, accentColor, profiles, activeProfileId });
    }, 250);
    return () => clearTimeout(t);
  }, [widgets, accentColor, profiles, activeProfileId, hydrated, isOverlayMode]);

  useEffect(() => { document.documentElement.style.setProperty('--spice-accent', accentColor); }, [accentColor]);

  // Local DOM keystroke listener — only active when the input-hook feature
  // is ENABLED. This keeps the visualizers entirely silent when the user
  // has the anti-cheat-safe mode on.
  useEffect(() => {
    if (!inputHooksEnabled) return;
    const down = (e: KeyboardEvent) => {
      if (['INPUT','TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
      if (e.key.length === 1) setPressedKeys((p) => new Set(p).add(e.key.toLowerCase()));
      else if (e.key === ' ') setPressedKeys((p) => new Set(p).add('space'));
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key === ' ' ? 'space' : e.key.toLowerCase();
      setPressedKeys((p) => { const n = new Set(p); n.delete(k); return n; });
    };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [inputHooksEnabled]);

  useEffect(() => {
    if (!inputHooksEnabled) return;
    const onWheel = (e: WheelEvent) => {
      clearTimeout(scrollTimer.current);
      if (e.deltaY < 0) { setScrollUp(true); setScrollDown(false); }
      else { setScrollDown(true); setScrollUp(false); }
      scrollTimer.current = setTimeout(() => { setScrollUp(false); setScrollDown(false); }, 350);
    };
    window.addEventListener('wheel', onWheel);
    return () => window.removeEventListener('wheel', onWheel);
  }, [inputHooksEnabled]);

  // When the user disables input mirror, immediately clear any held-down
  // state so visualizers don't get stuck in a half-pressed look.
  useEffect(() => {
    if (inputHooksEnabled) return;
    setPressedKeys(new Set());
    setMouseButtons({ left: false, right: false, middle: false, m4: false, m5: false });
    setScrollUp(false); setScrollDown(false);
  }, [inputHooksEnabled]);

  // Compare two semver-ish strings ("0.1.4-alpha" vs "0.1.3"). Returns
  // 1 if a > b, -1 if a < b, 0 if equal. Strips channel suffix.
  const cmpVersion = (a: string, b: string): number => {
    const norm = (v: string) => v.replace(/^v/, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
    const A = norm(a), B = norm(b);
    const len = Math.max(A.length, B.length);
    for (let i = 0; i < len; i++) {
      const x = A[i] ?? 0, y = B[i] ?? 0;
      if (x > y) return 1;
      if (x < y) return -1;
    }
    return 0;
  };

  const runUpdateCheck = async () => {
    if (!electron?.checkUpdates) return;
    setUpdate({ kind: 'checking' });
    const res = await electron.checkUpdates();
    if (!res.ok || !res.latest) {
      setUpdate({ kind: 'error', error: res.error ?? 'unknown error' });
      return;
    }
    const cur = res.currentVersion ?? '0.0.0';
    if (cmpVersion(res.latest.version, cur) > 0) {
      setUpdate({ kind: 'newer', currentVersion: cur, latest: res.latest });
    } else {
      setUpdate({ kind: 'latest', currentVersion: cur });
    }
  };

  // Auto-check on launch (silent — failures keep the UI on 'idle' and the
  // user can retry via the manual button).
  useEffect(() => {
    if (isOverlayMode || !electron?.checkUpdates) return;
    const t = setTimeout(() => {
      electron.checkUpdates().then((res) => {
        if (!res.ok || !res.latest) return;
        const cur = res.currentVersion ?? '0.0.0';
        if (cmpVersion(res.latest.version, cur) > 0) {
          setUpdate({ kind: 'newer', currentVersion: cur, latest: res.latest });
        } else {
          setUpdate({ kind: 'latest', currentVersion: cur });
        }
      }).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [isOverlayMode]);

  // Optional global input hooks (off by default, opt-in via Settings).
  // When enabled in main.cjs, uiohook fires events on a system-wide hook
  // and the visualizers animate from real input even while a game has
  // focus. When disabled, only the local window listeners above feed the
  // visualizers (keys + test buttons in the Mouse panel).
  useEffect(() => {
    const e = (window as any).electron;
    if (!e?.onGlobalKey) return;
    const codeToKey = (code: number) => {
      if (code === 32) return 'space';
      if (code >= 65 && code <= 90) return String.fromCharCode(code).toLowerCase();
      if (code >= 48 && code <= 57) return String.fromCharCode(code);
      return null;
    };
    const offKey = e.onGlobalKey((p: { type: 'down' | 'up'; code: number }) => {
      const k = codeToKey(p.code);
      if (!k) return;
      setPressedKeys((prev) => {
        const n = new Set(prev);
        if (p.type === 'down') n.add(k); else n.delete(k);
        return n;
      });
    });
    const offMouse = e.onGlobalMouse((p: { type: 'down' | 'up'; button: number }) => {
      const map: Record<number, string> = { 1: 'left', 2: 'right', 3: 'middle', 4: 'm4', 5: 'm5' };
      const btn = map[p.button];
      if (!btn) return;
      setMouseButtons((prev) => ({ ...prev, [btn]: p.type === 'down' }));
    });
    const offScroll = e.onGlobalScroll((p: { dir: 'up' | 'down' }) => {
      clearTimeout(scrollTimer.current);
      if (p.dir === 'up') { setScrollUp(true); setScrollDown(false); }
      else { setScrollDown(true); setScrollUp(false); }
      scrollTimer.current = setTimeout(() => { setScrollUp(false); setScrollDown(false); }, 350);
    });
    return () => { offKey?.(); offMouse?.(); offScroll?.(); };
  }, []);

  const updateWidget = (id: string, u: Partial<Widget>) => setWidgets((p) => p.map((w) => w.id === id ? { ...w, ...u } : w));
  const addImages    = (imgs: Omit<Widget,'id'>[]) => setWidgets((p) => [...p, ...imgs.map((img) => ({ ...img, id: `img-${Date.now()}-${Math.random().toString(36).slice(2)}` }))]);
  const removeWidget = (id: string) => setWidgets((p) => p.filter((w) => w.id !== id));

  const crosshair    = widgets.find((w) => w.type === 'crosshair')!;
  const wasdW        = widgets.find((w) => w.type === 'wasd')!;
  const mouseW       = widgets.find((w) => w.type === 'mouse')!;
  const imageWidgets = widgets.filter((w) => w.type === 'image');

  const NAV: { id: Tab; label: string; Icon: typeof Crosshair }[] = [
    { id: 'profiles',    label: 'PROFILES',    Icon: User       },
    { id: 'crosshairs',  label: 'CROSSHAIRS',  Icon: Crosshair  },
    { id: 'visualizers', label: 'VISUALIZERS', Icon: Keyboard   },
    { id: 'library',     label: 'LIBRARY',     Icon: ImageIcon  },
    { id: 'settings',    label: 'SETTINGS',    Icon: Settings   },
  ];

  /* ── Login gate — only the manager window requires it ── */
  if (!isOverlayMode && !unlocked) {
    return <LoginScreen accent={accentColor} onUnlock={() => setUnlocked(true)} />;
  }

  /* ── Overlay-window mode — transparent, click-through, widgets only ── */
  if (isOverlayMode) {
    return (
      <div style={{ width: '100vw', height: '100vh', backgroundColor: 'transparent', position: 'relative', overflow: 'hidden', pointerEvents: 'none' }}>
        {widgets
          .filter((w) => w.visible && (inputHooksEnabled || (w.type !== 'wasd' && w.type !== 'mouse')))
          .map((w) => (
            <DraggableItem
              key={w.id} widget={w}
              isLocked={isLocked}
              accent={accentColor}
              pressedKeys={pressedKeys}
              mouseButtons={mouseButtons}
              scrollUp={scrollUp} scrollDown={scrollDown}
              onUpdate={(u) => setWidgets(p => p.map(x => x.id === w.id ? { ...x, ...u } : x))}
            />
          ))}
      </div>
    );
  }

  /* ── Minimized state — full "game in focus" screen + restore pill ── */
  if (minimized && view !== 'overlay') {
    return (
      <div style={{
        width: '100vw', height: '100vh', backgroundColor: '#080808',
        backgroundImage: `
          repeating-linear-gradient(0deg, transparent, transparent 59px, rgba(255,255,255,0.015) 60px),
          repeating-linear-gradient(90deg, transparent, transparent 59px, rgba(255,255,255,0.015) 60px)
        `,
        fontFamily: "'JetBrains Mono', monospace",
        position: 'relative', overflow: 'hidden',
      }}>
        {/* Ambient glow */}
        <div style={{ position: 'absolute', top: '-20%', right: '-10%', width: '50%', height: '50%', borderRadius: '50%', background: `radial-gradient(circle, ${accentColor}09 0%, transparent 65%)`, pointerEvents: 'none' }} />

        {/* Center message */}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, pointerEvents: 'none', userSelect: 'none' }}>
          <SpiceLogo size={32} color={accentColor + '33'} />
          <div style={{ color: 'rgba(255,255,255,0.06)', fontSize: '0.7rem', letterSpacing: '0.25em' }}>SPICE IS MINIMIZED</div>
          <div style={{ color: 'rgba(255,255,255,0.03)', fontSize: '0.55rem', letterSpacing: '0.15em' }}>YOUR GAME IS IN FOCUS</div>
        </div>

        {/* Restore pill — bottom right */}
        <div
          onClick={() => setMinimized(false)}
          style={{
            position: 'absolute', bottom: 22, right: 22,
            backgroundColor: accentColor, color: BG,
            padding: '9px 18px', borderRadius: 8, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 8,
            fontSize: '0.7rem', letterSpacing: '0.12em',
            boxShadow: `0 0 30px ${accentColor}55, 0 4px 20px rgba(0,0,0,0.7)`,
            userSelect: 'none', transition: 'box-shadow 0.2s',
          }}
          onMouseEnter={e => (e.currentTarget.style.boxShadow = `0 0 42px ${accentColor}88, 0 4px 20px rgba(0,0,0,0.7)`)}
          onMouseLeave={e => (e.currentTarget.style.boxShadow = `0 0 30px ${accentColor}55, 0 4px 20px rgba(0,0,0,0.7)`)}
        >
          <SpiceLogo size={14} color={BG} />
          SPICE — RESTORE
        </div>
      </div>
    );
  }

  /* ── Overlay view ── */
  if (view === 'overlay') {
    // Preview is permanently editable — no lock toggle. Always pass false for
    // isLocked so widgets are always draggable in the in-window preview.
    return (
      <OverlayView widgets={widgets} isLocked={false}
        onToggleLock={() => {}}
        onUpdateWidget={updateWidget}
        inputHooksEnabled={inputHooksEnabled}
        onBack={() => { electron?.exitPreviewFullscreen?.(); setView('manager'); }}
        pressedKeys={pressedKeys}
        mouseButtons={mouseButtons} scrollUp={scrollUp} scrollDown={scrollDown}
        accent={accentColor} />
    );
  }

  /* ── Manager view ── */
  return (
    <div style={{ width: '100vw', height: '100vh', backgroundColor: BG, display: 'flex', flexDirection: 'column', overflow: 'hidden', fontFamily: "'JetBrains Mono', monospace", position: 'relative' }}>
      {/* Ambient glows */}
      <div style={{ position: 'fixed', top: '-30%', right: '-15%', width: '55%', height: '55%', borderRadius: '50%', background: `radial-gradient(circle, ${accentColor}0c 0%, transparent 65%)`, pointerEvents: 'none', zIndex: 0 }} />
      <div style={{ position: 'fixed', bottom: '-25%', left: '-10%', width: '45%', height: '45%', borderRadius: '50%', background: `radial-gradient(circle, ${accentColor}07 0%, transparent 65%)`, pointerEvents: 'none', zIndex: 0 }} />

      {/* Title bar */}
      <div style={{ height: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 14px', borderBottom: '1px solid rgba(255,255,255,0.06)', backgroundColor: `${PANEL}f0`, backdropFilter: 'blur(12px)', flexShrink: 0, position: 'relative', zIndex: 10, WebkitAppRegion: 'drag' } as React.CSSProperties}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <SpiceLogo size={20} color={accentColor} />
          <span style={{ color: '#fff', letterSpacing: '0.22em', fontSize: '0.8rem' }}>SPICE</span>
          <span style={{ color: `${accentColor}77`, fontSize: '0.65rem' }}>by EvZero</span>
          <div style={{ backgroundColor: `${accentColor}22`, border: `1px solid ${accentColor}44`, color: accentColor, fontSize: '0.5rem', padding: '2px 7px', borderRadius: 3, letterSpacing: '0.1em' }}>ALPHA</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          {electron?.isElectron && (
            <button
              onClick={() => {
                const next = !overlayEnabled;
                setOverlayEnabled(next);
                electron.setOverlayEnabled(next);
              }}
              title={overlayEnabled ? 'Stop the live desktop overlay' : 'Project the overlay onto the selected display'}
              style={{
                height: 28, padding: '0 12px', borderRadius: 5, cursor: 'pointer',
                backgroundColor: overlayEnabled ? '#ff4d6d' : accentColor,
                color: BG, border: 'none',
                display: 'flex', alignItems: 'center', gap: 6,
                fontSize: '0.62rem', letterSpacing: '0.12em',
                fontFamily: "'JetBrains Mono', monospace",
                boxShadow: `0 0 14px ${overlayEnabled ? '#ff4d6d' : accentColor}55`,
                transition: 'all 0.15s',
              }}>
              {overlayEnabled ? <><EyeOff size={12} /> STOP</> : <><Eye size={12} /> GO LIVE</>}
            </button>
          )}
          <button onClick={() => { electron?.enterPreviewFullscreen?.(); setView('overlay'); }} title="Preview overlay layout fullscreen on the selected display"
            style={{ height: 28, padding: '0 10px', borderRadius: 5, cursor: 'pointer', backgroundColor: 'transparent', border: `1px solid ${accentColor}44`, color: accentColor + 'cc', display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.6rem', letterSpacing: '0.1em', fontFamily: "'JetBrains Mono', monospace", transition: 'all 0.15s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = accentColor; e.currentTarget.style.color = accentColor; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = accentColor + '44'; e.currentTarget.style.color = accentColor + 'cc'; }}>
            <Eye size={11} /> PREVIEW
          </button>
          <div style={{ width: 1, height: 18, backgroundColor: 'rgba(255,255,255,0.08)', margin: '0 4px' }} />
          {/* Minimize → native window minimize, fall back to in-app pill in browser */}
          <button onClick={() => {
              const e = (window as any).electron;
              if (e?.minimize) e.minimize();
              else setMinimized(true);
            }} title="Minimize"
            style={{ width: 32, height: 28, borderRadius: 4, cursor: 'pointer', backgroundColor: 'transparent', border: 'none', color: '#ffffff99', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.12s' }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#ffffff99'; }}>
            <Minus size={14} strokeWidth={1.6} />
          </button>
          <button onClick={() => (window as any).electron?.maximize?.()} title="Maximize"
            style={{ width: 32, height: 28, borderRadius: 4, cursor: 'pointer', backgroundColor: 'transparent', border: 'none', color: '#ffffff99', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.12s' }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#ffffff99'; }}>
            <Square size={11} strokeWidth={1.6} />
          </button>
          <button onClick={() => (window as any).electron?.close?.()} title="Close to tray — overlay keeps running"
            style={{ width: 32, height: 28, borderRadius: 4, cursor: 'pointer', backgroundColor: 'transparent', border: 'none', color: '#ffffff99', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.12s' }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#e81123'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#ffffff99'; }}>
            <X size={14} strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative', zIndex: 1 }}>
        {/* Sidebar */}
        <div style={{ width: 190, backgroundColor: `${PANEL}cc`, backdropFilter: 'blur(8px)', borderRight: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
          {/* Profile chip — click to go to profiles tab */}
          <div style={{ padding: '14px 12px 8px' }}>
            <button onClick={() => setActiveTab('profiles')} style={{
              width: '100%', backgroundColor: `${accentColor}0f`,
              border: `1px solid ${accentColor}22`, borderRadius: 8,
              padding: '8px 10px', display: 'flex', alignItems: 'center', gap: 9,
              cursor: 'pointer', transition: 'border-color 0.2s',
              textAlign: 'left',
            }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = accentColor + '55')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = accentColor + '22')}
            >
              {/* Mini avatar */}
              <div style={{ width: 30, height: 30, borderRadius: '50%', backgroundColor: accentColor + '22', border: `1px solid ${accentColor}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
                {activeProfile.avatar
                  ? <img src={activeProfile.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <span style={{ color: accentColor, fontSize: '0.82rem', fontWeight: 700 }}>{(activeProfile.name[0] ?? '?').toUpperCase()}</span>
                }
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ color: '#fff', fontSize: '0.65rem', letterSpacing: '0.05em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{activeProfile.name}</div>
                <div style={{ color: accentColor + '77', fontSize: '0.55rem', marginTop: 1 }}>Active Profile</div>
              </div>
            </button>
          </div>
          <div style={{ padding: '4px 8px', flex: 1 }}>
            <div style={{ color: `${accentColor}44`, fontSize: '0.55rem', letterSpacing: '0.14em', padding: '6px 6px', marginBottom: 2 }}>NAVIGATE</div>
            {NAV.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button key={id} onClick={() => setActiveTab(id)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', marginBottom: 1, borderRadius: 6, cursor: 'pointer', backgroundColor: active ? `${accentColor}15` : 'transparent', border: `1px solid ${active ? `${accentColor}44` : 'transparent'}`, borderLeft: active ? `2px solid ${accentColor}` : '2px solid transparent', color: active ? accentColor : '#ffffff44', fontSize: '0.65rem', letterSpacing: '0.08em', textAlign: 'left', transition: 'all 0.15s' }}>
                  <Icon size={12} style={{ flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{label}</span>
                  {active && <ChevronRight size={10} />}
                </button>
              );
            })}
          </div>
          <div style={{ padding: '10px 12px', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
            <div style={{ color: `${accentColor}44`, fontSize: '0.55rem', letterSpacing: '0.12em', marginBottom: 8 }}>OVERLAY WIDGETS</div>
            {[...widgets.filter(w => w.type !== 'image'), ...imageWidgets.slice(0, 2)].map((w) => (
              <div key={w.id} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <div style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: w.visible ? (w.pinned ? accentColor : accentColor + '88') : '#333', flexShrink: 0 }} />
                <span style={{ color: '#ffffff44', fontSize: '0.58rem', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{w.label}</span>
                {w.pinned && <Pin size={8} style={{ color: `${accentColor}66`, flexShrink: 0 }} />}
              </div>
            ))}
            {imageWidgets.length > 2 && <div style={{ color: `${accentColor}44`, fontSize: '0.55rem', marginTop: 2 }}>+{imageWidgets.length - 2} more images</div>}
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '22px 24px' }}>
          {activeTab === 'profiles'    && (
            <ProfilesPanel
              profiles={profiles} activeId={activeProfileId}
              onSetActive={(id) => setActiveProfileId(id)}
              onUpdateProfile={(id, u) => setProfiles(p => p.map(x => x.id === id ? { ...x, ...u } : x))}
              onAddProfile={(p) => setProfiles(prev => [...prev, p])}
              onDeleteProfile={(id) => {
                if (profiles.length === 1) return;
                setProfiles(p => p.filter(x => x.id !== id));
                if (activeProfileId === id) setActiveProfileId(profiles.find(x => x.id !== id)!.id);
              }}
              accent={accentColor}
            />
          )}
          {activeTab === 'crosshairs'  && <CrosshairsPanel  widget={crosshair} onUpdate={(u) => updateWidget(crosshair.id, u)} onPin={() => updateWidget(crosshair.id, { pinned: !crosshair.pinned })} accent={accentColor} />}
          {activeTab === 'visualizers' && <VisualizersPanel wasdW={wasdW} mouseW={mouseW} onPinWasd={() => updateWidget(wasdW.id, { pinned: !wasdW.pinned })} onPinMouse={() => updateWidget(mouseW.id, { pinned: !mouseW.pinned })} onUpdateWasd={(u) => updateWidget(wasdW.id, u)} onUpdateMouse={(u) => updateWidget(mouseW.id, u)} pressedKeys={pressedKeys} mouseButtons={mouseButtons} scrollUp={scrollUp} scrollDown={scrollDown} accent={accentColor} onTestKey={(k) => setPressedKeys((p) => new Set(p).add(k))} onTestKeyUp={(k) => setPressedKeys((p) => { const n = new Set(p); n.delete(k); return n; })} onTestMouse={(b) => setMouseButtons((p) => ({ ...p, [b]: true }))} onTestMouseUp={(b) => setMouseButtons((p) => ({ ...p, [b]: false }))} inputHooksEnabled={inputHooksEnabled} onGotoSettings={() => setActiveTab('settings')} />}
          {activeTab === 'library'     && <LibraryPanel     images={imageWidgets} onAdd={addImages} onRemove={removeWidget} onUpdate={updateWidget} accent={accentColor} />}
          {activeTab === 'settings'    && (
            <SettingsPanel
              accent={accentColor} onAccentChange={setAccentColor}
              overlayEnabled={overlayEnabled}
              onToggleOverlay={(next) => {
                setOverlayEnabled(next);
                electron?.setOverlayEnabled?.(next);
              }}
              displays={displays}
              displayId={overlayDisplayId}
              onSelectDisplay={(id) => {
                setOverlayDisplayId(id);
                electron?.setOverlayDisplay?.(id);
              }}
              isLocked={isLocked}
              onToggleLock={(locked) => {
                setIsLocked(locked);
                electron?.setOverlayLocked?.(locked);
              }}
              inputHooksEnabled={inputHooksEnabled}
              onToggleInputHooks={(next) => {
                setInputHooksEnabled(next);
                electron?.setInputHooksEnabled?.(next);
              }}
              update={update}
              onCheckUpdates={runUpdateCheck}
              hasElectron={!!electron?.isElectron}
            />
          )}
        </div>
      </div>

    </div>
  );
}
