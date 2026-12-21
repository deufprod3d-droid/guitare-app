import { useId } from 'react';

// Dessins de boutons d'ampli et de pédale, en SVG. Les reflets restent fixes,
// le corps (moletage, pointeur) tourne avec la valeur.
const P = (cx, cy, r, deg) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};

// Bouton « rack » : corps noir, couronne de graduations qui s'allument jusqu'à la valeur, halo rouge
function GlowKnob({ size, ang, uid, off }) {
  const c = size / 2;
  const R = size * 0.3;
  const n = 41;
  const lit = Math.round(((ang + 135) / 270) * (n - 1));
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true" className="knob-art glow">
      <defs>
        <radialGradient id={uid + 'b'} cx="40%" cy="32%" r="75%"><stop offset="0" stopColor="#3b3b3d" /><stop offset=".5" stopColor="#161617" /><stop offset="1" stopColor="#070707" /></radialGradient>
        <radialGradient id={uid + 'h'} cx="50%" cy="50%" r="50%"><stop offset=".55" stopColor="var(--glow)" stopOpacity={off ? 0 : 0.55} /><stop offset="1" stopColor="var(--glow)" stopOpacity="0" /></radialGradient>
        <linearGradient id={uid + 'r'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a5a5e" /><stop offset=".5" stopColor="#1a1a1b" /><stop offset="1" stopColor="#3a3a3c" /></linearGradient>
      </defs>
      <circle cx={c} cy={c} r={R * 1.55} fill={`url(#${uid}h)`} />
      {Array.from({ length: n }, (_, i) => {
        const a = -135 + (270 / (n - 1)) * i;
        const [x1, y1] = P(c, c, R * 1.2, a);
        const [x2, y2] = P(c, c, R * (i % 10 === 0 ? 1.5 : 1.4), a);
        const on = !off && i <= lit;
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={on ? 'tick on' : 'tick'} strokeWidth={i % 10 === 0 ? 1.6 : 1} />;
      })}
      <circle cx={c} cy={c} r={R * 1.08} fill={`url(#${uid}r)`} />
      <circle cx={c} cy={c} r={R} fill={`url(#${uid}b)`} />
      <circle cx={c} cy={c} r={R * 0.72} fill="none" stroke="#000" strokeOpacity=".6" />
      <g transform={`rotate(${ang} ${c} ${c})`}>
        <circle cx={c} cy={c - R * 0.78} r={size * 0.028} className="knob-dot" />
      </g>
      <ellipse cx={c - R * 0.2} cy={c - R * 0.45} rx={R * 0.55} ry={R * 0.32} fill="#fff" opacity=".07" />
    </svg>
  );
}

// kind : glow | skirt | gold | chicken | chrome | cream | pedal
export default function KnobArt({ kind, size, ang, ticks = true, ink = '#fff', off }) {
  const uid = useId().replace(/:/g, '');
  if (kind === 'glow') return <GlowKnob size={size} ang={ang} uid={uid} off={off} />;
  const c = size / 2;
  const R = size * (ticks ? 0.33 : 0.42); // rayon du bouton
  const g = (n) => `${uid}-${n}`;
  const knurl = (r, n, w, col) => Array.from({ length: n }, (_, i) => {
    const [x1, y1] = P(c, c, r * 0.86, (360 / n) * i);
    const [x2, y2] = P(c, c, r, (360 / n) * i);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth={w} />;
  });

  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true" className="knob-art">
      <defs>
        <radialGradient id={g('blk')} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#4a4a4a" /><stop offset=".55" stopColor="#151515" /><stop offset="1" stopColor="#050505" /></radialGradient>
        <radialGradient id={g('gold')} cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#fff3c4" /><stop offset=".35" stopColor="#e0b850" /><stop offset=".8" stopColor="#9a7420" /><stop offset="1" stopColor="#6e5214" /></radialGradient>
        <radialGradient id={g('chrome')} cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#ffffff" /><stop offset=".3" stopColor="#d7dade" /><stop offset=".7" stopColor="#7d8388" /><stop offset="1" stopColor="#3e4246" /></radialGradient>
        <radialGradient id={g('cream')} cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#fffaf0" /><stop offset=".6" stopColor="#e9dcc0" /><stop offset="1" stopColor="#a89a7c" /></radialGradient>
        <linearGradient id={g('hl')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".45" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <radialGradient id={g('sh')} cx="50%" cy="55%" r="50%"><stop offset=".7" stopColor="#000" stopOpacity=".55" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      </defs>

      {ticks && Array.from({ length: 11 }, (_, i) => {
        const a = -135 + 27 * i;
        const [x1, y1] = P(c, c, R * 1.12, a);
        const [x2, y2] = P(c, c, R * (i % 5 === 0 ? 1.3 : 1.22), a);
        const [tx, ty] = P(c, c, R * 1.46, a);
        return (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={ink} strokeWidth={i % 5 === 0 ? 1.6 : 1} opacity=".85" />
            {size >= 70 && i % 2 === 0 && <text x={tx} y={ty} fill={ink} fontSize={size * 0.085} textAnchor="middle" dominantBaseline="central" className="knob-num">{i}</text>}
          </g>
        );
      })}

      {/* ombre portée */}
      <circle cx={c} cy={c + size * 0.03} r={R * 1.05} fill={`url(#${g('sh')})`} />

      <g transform={`rotate(${ang} ${c} ${c})`}>
        {kind === 'skirt' && (<>
          <circle cx={c} cy={c} r={R} fill={`url(#${g('blk')})`} stroke="#000" />
          {knurl(R * 0.98, 36, 0.6, '#2c2c2c')}
          <circle cx={c} cy={c} r={R * 0.62} fill="#0d0d0d" stroke="#333" strokeWidth=".8" />
          <circle cx={c} cy={c} r={R * 0.58} fill={`url(#${g('blk')})`} />
          <line x1={c} y1={c - R * 0.98} x2={c} y2={c - R * 0.66} stroke="#f2f2f2" strokeWidth={size * 0.03} strokeLinecap="round" />
        </>)}
        {kind === 'gold' && (<>
          <circle cx={c} cy={c} r={R} fill="#0b0b0b" stroke="#000" />
          {knurl(R * 0.99, 40, 0.9, '#3a3a3a')}
          <circle cx={c} cy={c} r={R * 0.7} fill={`url(#${g('gold')})`} stroke="#5a430f" strokeWidth=".8" />
          <circle cx={c} cy={c} r={R * 0.52} fill="none" stroke="#7a5c18" strokeWidth=".6" opacity=".6" />
          <line x1={c} y1={c - R * 0.98} x2={c} y2={c - R * 0.55} stroke="#111" strokeWidth={size * 0.035} strokeLinecap="round" />
        </>)}
        {kind === 'chicken' && (<>
          <circle cx={c} cy={c} r={R * 0.62} fill={`url(#${g('blk')})`} stroke="#000" />
          <path d={`M ${c - R * 0.32} ${c + R * 0.5} Q ${c - R * 0.36} ${c - R * 0.2} ${c - R * 0.12} ${c - R * 0.95} L ${c} ${c - R * 1.08} L ${c + R * 0.12} ${c - R * 0.95} Q ${c + R * 0.36} ${c - R * 0.2} ${c + R * 0.32} ${c + R * 0.5} Q ${c} ${c + R * 0.7} ${c - R * 0.32} ${c + R * 0.5} Z`} fill={`url(#${g('cream')})`} stroke="#6b5f48" strokeWidth=".8" />
          <line x1={c} y1={c - R * 0.98} x2={c} y2={c - R * 0.45} stroke="#3a3326" strokeWidth={size * 0.02} strokeLinecap="round" />
        </>)}
        {kind === 'chrome' && (<>
          <circle cx={c} cy={c} r={R} fill={`url(#${g('chrome')})`} stroke="#2e3134" />
          {knurl(R * 0.99, 48, 0.7, '#4b5055')}
          <circle cx={c} cy={c} r={R * 0.72} fill={`url(#${g('chrome')})`} stroke="#6a6f74" strokeWidth=".6" />
          <circle cx={c} cy={c - R * 0.56} r={size * 0.025} fill="#111" />
        </>)}
        {kind === 'cream' && (<>
          <circle cx={c} cy={c} r={R} fill={`url(#${g('cream')})`} stroke="#5e5444" />
          {knurl(R * 0.99, 30, 0.6, '#b9ab8c')}
          <circle cx={c} cy={c} r={R * 0.74} fill={`url(#${g('cream')})`} />
          <line x1={c} y1={c - R * 0.98} x2={c} y2={c - R * 0.45} stroke="#2a2218" strokeWidth={size * 0.035} strokeLinecap="round" />
        </>)}
        {kind === 'pedal' && (<>
          <circle cx={c} cy={c} r={R} fill={`url(#${g('blk')})`} stroke="#000" />
          {knurl(R * 0.99, 28, 0.8, '#3a3a3a')}
          <circle cx={c} cy={c} r={R * 0.66} fill={`url(#${g('blk')})`} stroke="#2a2a2a" />
          <line x1={c} y1={c - R * 0.96} x2={c} y2={c - R * 0.4} stroke="#f5f5f5" strokeWidth={size * 0.05} strokeLinecap="round" />
        </>)}
      </g>

      {/* reflet fixe */}
      <ellipse cx={c - R * 0.15} cy={c - R * 0.42} rx={R * 0.6} ry={R * 0.38} fill={`url(#${g('hl')})`} opacity={kind === 'chicken' ? 0.35 : 0.6} pointerEvents="none" />
    </svg>
  );
}
