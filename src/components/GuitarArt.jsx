// Dessins des deux guitares, à l'horizontale, manche vers la droite.
// Une seule source de lumière en haut à gauche : reflet sur la caisse, ombre portée dessous.

const STR_Y = [139.5, 143.5, 147.5, 151.5, 155.5, 159.5];
const fretX = (n, nut, scale) => nut - scale * (1 - 2 ** (-n / 12)); // frettes vers le corps

function Frets({ nut, scale, from, count = 20, y1 = 134, y2 = 166 }) {
  const out = [];
  for (let n = 1; n <= count; n++) {
    const x = fretX(n, nut, scale);
    if (x < from) break;
    out.push(<line key={n} x1={x} x2={x} y1={y1} y2={y2} className="ga-fret" />);
  }
  const dots = [3, 5, 7, 9, 15, 17].map((n) => (fretX(n - 0.5, nut, scale) > from
    ? <circle key={n} cx={fretX(n - 0.5, nut, scale)} cy="150" r="2.6" className="ga-dot" /> : null));
  const d12 = fretX(11.5, nut, scale);
  return <>{out}{dots}{d12 > from && <><circle cx={d12} cy="143" r="2.6" className="ga-dot" /><circle cx={d12} cy="157" r="2.6" className="ga-dot" /></>}</>;
}

export function AcousticArt({ className = '' }) {
  return (
    <svg className={'guitar-art ' + className} viewBox="0 0 780 300" role="img" aria-label="Guitare électro-acoustique noire à pan coupé">
      <defs>
        <radialGradient id="ga-ac" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#2e2e2e" />
          <stop offset="1" stopColor="#0d0d0d" />
        </radialGradient>
      </defs>
      <ellipse cx="230" cy="282" rx="210" ry="10" className="ga-shadow" />
      {/* caisse avec pan coupé côté aigu, près du manche */}
      <path className="ga-body" fill="url(#ga-ac)" d="M335 128 C335 92 300 62 262 66 C235 69 228 92 205 92 C180 92 165 38 110 38 C55 38 28 95 28 150 C28 205 55 262 110 262 C165 262 180 208 205 208 C228 208 240 234 268 234 C296 234 306 214 298 192 C312 184 335 186 335 172 Z" />
      <path className="ga-bind" d="M335 128 C335 92 300 62 262 66 C235 69 228 92 205 92 C180 92 165 38 110 38 C55 38 28 95 28 150 C28 205 55 262 110 262 C165 262 180 208 205 208 C228 208 240 234 268 234 C296 234 306 214 298 192 C312 184 335 186 335 172 Z" />
      <path className="ga-shine" d="M60 90 C80 58 120 50 150 62" />
      {/* rosace et bouche */}
      <circle cx="262" cy="150" r="38" className="ga-rosette" />
      <circle cx="262" cy="150" r="30" className="ga-hole" />
      {/* chevalet */}
      <rect x="104" y="116" width="30" height="68" rx="8" className="ga-bridge" />
      <rect x="122" y="130" width="3" height="40" rx="1.5" className="ga-saddle" />
      {/* manche */}
      <rect x="292" y="134" width="350" height="32" rx="2" className="ga-board" />
      <Frets nut={640} scale={640 - 124} from={292} />
      <rect x="637" y="132" width="6" height="36" rx="1.5" className="ga-nut" />
      {/* tête 3+3 */}
      <path className="ga-head" d="M643 134 L668 120 L748 116 Q762 117 762 130 L762 170 Q762 183 748 184 L668 180 L643 166 Z" />
      {[680, 708, 736].map((x) => (
        <g key={x}>
          <rect x={x - 5} y="102" width="10" height="16" rx="3" className="ga-key" />
          <rect x={x - 5} y="182" width="10" height="16" rx="3" className="ga-key" />
          <circle cx={x} cy="130" r="4" className="ga-post" />
          <circle cx={x} cy="170" r="4" className="ga-post" />
        </g>
      ))}
      {STR_Y.map((y, i) => (
        <path key={i} className="ga-str" strokeWidth={1.5 - i * 0.15}
          d={`M124 ${y} L640 ${y} L${[736, 708, 680, 680, 708, 736][i]} ${i < 3 ? 130 : 170}`} />
      ))}
    </svg>
  );
}

export function ElectricArt({ className = '' }) {
  const body = 'M300 122 C318 104 342 74 336 54 C318 46 282 70 246 80 C206 90 160 42 100 50 C48 58 24 108 28 150 C32 196 58 246 112 248 C168 250 204 214 244 220 C276 224 298 252 320 244 C334 236 322 204 300 178 Z';
  return (
    <svg className={'guitar-art ' + className} viewBox="0 0 780 300" role="img" aria-label="Guitare électrique noire mate à deux micros et vibrato">
      <defs>
        <radialGradient id="ga-el" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#333" />
          <stop offset="1" stopColor="#141414" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="270" rx="190" ry="9" className="ga-shadow" />
      <path className="ga-body" fill="url(#ga-el)" d={body} />
      <path className="ga-bind thin" d={body} />
      <path className="ga-shine" d="M60 96 C78 66 108 56 138 62" />
      {/* manche */}
      <rect x="282" y="134" width="360" height="32" rx="2" className="ga-board" />
      <Frets nut={640} scale={640 - 112} from={282} count={24} />
      <rect x="637" y="132" width="6" height="36" rx="1.5" className="ga-lock" />
      {/* tête 6 en ligne, mécaniques côté graves (en haut) */}
      <path className="ga-head" d="M643 134 L664 122 L742 104 Q760 100 766 112 L770 122 Q722 146 700 160 L643 166 Z" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = 668 + i * 16;
        const y = 121 - i * 3.4;
        return (
          <g key={i}>
            <rect x={x - 4.5} y={y - 22} width="9" height="14" rx="3" className="ga-key" />
            <circle cx={x} cy={y + 2} r="3.4" className="ga-post" />
          </g>
        );
      })}
      {/* micros humbuckers */}
      {[170, 262].map((x) => (
        <g key={x}>
          <rect x={x - 15} y="124" width="30" height="52" rx="4" className="ga-pickup" />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <g key={k}>
              <circle cx={x - 6} cy={132 + k * 7.2} r="2" className="ga-pole" />
              <circle cx={x + 6} cy={132 + k * 7.2} r="2" className="ga-pole" />
            </g>
          ))}
        </g>
      ))}
      {/* vibrato à double blocage */}
      <rect x="92" y="126" width="46" height="48" rx="6" className="ga-trem" />
      {STR_Y.map((y, i) => <rect key={i} x="104" y={y - 1.8} width="24" height="3.6" rx="1" className="ga-saddle-el" />)}
      {STR_Y.map((y, i) => <circle key={'f' + i} cx="97" cy={y} r="2.2" className="ga-fine" />)}
      <path d="M118 176 C118 200 96 214 70 226" className="ga-arm" />
      {/* boutons et sélecteur */}
      <circle cx="104" cy="212" r="9" className="ga-knob" />
      <circle cx="132" cy="222" r="9" className="ga-knob" />
      <rect x="196" y="196" width="22" height="5" rx="2" className="ga-switch" />
      <rect x="205" y="190" width="4" height="12" rx="2" className="ga-switch-tip" />
      {STR_Y.map((y, i) => (
        <path key={i} className="ga-str" strokeWidth={1.4 - i * 0.14}
          d={`M116 ${y} L640 ${y} L${668 + i * 16} ${121 - i * 3.4 + 2}`} />
      ))}
    </svg>
  );
}
