import { STRINGS } from '../music.js';

const X0 = 74;   // place des noms de cordes et du 0 (corde à vide)
const FW = 62;   // largeur d'une case
const GAP = 26;  // écart entre cordes
const Y0 = 20;

// Petit manche placé sous une tablature : montre où poser le doigt.
// notes : [[corde, case], ...] à jouer ; all : autres notes de l'exemple (en gris)
// flip : grosse corde en haut, comme on la voit en baissant les yeux sur sa guitare
// onPick(corde, case) : rend chaque case cliquable
export default function MiniNeck({ notes = [], all = [], fr, flip = false, frets = 5, onPick, good, label = 'Manche de guitare' }) {
  const nums = [...all, ...notes].map(([, f]) => f).filter((f) => typeof f === 'number' && f > 0);
  const lo = nums.length ? Math.min(...nums) : 1;
  const hi = nums.length ? Math.max(...nums) : 1;
  const first = hi <= frets ? 1 : Math.max(1, lo - 1);
  const count = Math.max(frets, hi - first + 1);
  const yOf = (s) => Y0 + (flip ? s : 5 - s) * GAP;
  const xOf = (f) => (f === 0 ? X0 - 16 : X0 + (f - first + 0.5) * FW);
  const cols = Array.from({ length: count }, (_, i) => first + i);
  const width = X0 + count * FW + 12;
  const height = Y0 + 5 * GAP + 40;
  const on = new Set(notes.map(([s, f]) => s + ':' + f));
  const ghosts = [...new Set(all.filter(([, f]) => typeof f === 'number').map(([s, f]) => s + ':' + f))].filter((k) => !on.has(k)).map((k) => k.split(':').map(Number));
  const key = (e, s, f) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(s, f); } };

  return (
    <div className="scroll neck-wrap">
      <svg className="neck" viewBox={`0 0 ${width} ${height}`} style={{ width, minWidth: width }} role={onPick ? 'group' : 'img'} aria-label={label}>
        <rect x={X0} y={Y0 - 10} width={count * FW} height={5 * GAP + 20} rx="4" className="neck-board" />
        {cols.map((f) => <line key={f} x1={X0 + (f - first + 1) * FW} x2={X0 + (f - first + 1) * FW} y1={Y0 - 10} y2={Y0 + 5 * GAP + 10} className="neck-fret" />)}
        <line x1={X0} x2={X0} y1={Y0 - 10} y2={Y0 + 5 * GAP + 10} className={first === 1 ? 'neck-nut' : 'neck-fret'} />
        {STRINGS.map((s, i) => (
          <g key={i}>
            <line x1={X0} x2={X0 + count * FW} y1={yOf(i)} y2={yOf(i)} className="neck-str" strokeWidth={3.4 - i * 0.45} />
            <text x={18} y={yOf(i) + 5} className="tab-str">{i === 5 ? (fr ? 'mi' : 'e') : fr ? s.fr : s.en}</text>
          </g>
        ))}
        <text x={X0 - 16} y={height - 8} className="tab-str">0</text>
        {cols.map((f) => <text key={f} x={xOf(f)} y={height - 8} className="tab-str">{f}</text>)}
        {ghosts.map(([s, f]) => <circle key={s + ':' + f} cx={xOf(f)} cy={yOf(s)} r="7" className="neck-ghost" />)}
        {notes.map(([s, f]) => (f === 'x'
          ? <text key={s} x={X0 - 16} y={yOf(s) + 6} className="neck-x">×</text>
          : (
            <g key={s}>
              <circle cx={xOf(f)} cy={yOf(s)} r="11" className={'neck-dot' + (f === 0 ? ' open' : '') + (good ? ' good' : '')} />
              <text x={xOf(f)} y={yOf(s) + 5} className={'neck-num' + (f === 0 ? ' open' : '')}>{f}</text>
            </g>
          )))}
        {onPick && STRINGS.map((s, i) => [0, ...cols].map((f) => (
          <rect key={i + ':' + f} x={f === 0 ? X0 - 32 : X0 + (f - first) * FW + 1} y={yOf(i) - GAP / 2} width={f === 0 ? 31 : FW - 2} height={GAP}
            className="neck-hit" role="button" tabIndex={0} aria-label={`Corde ${s.label}, ${f === 0 ? 'à vide' : 'case ' + f}`}
            onClick={() => onPick(i, f)} onKeyDown={(e) => key(e, i, f)} />
        )))}
      </svg>
    </div>
  );
}
