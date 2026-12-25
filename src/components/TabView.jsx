import { useEffect, useMemo, useRef } from 'react';
import { TUNING, STRINGS } from '../music.js';
import { pluck } from '../audio.js';
import { timeline } from '../riffs.js';

const W = 38;      // largeur d'une croche
const X0 = 44;     // marge des noms de cordes
const Y0 = 40;     // première corde (Mi aigu)
const GAP = 24;    // écart entre cordes
const yOf = (s) => Y0 + (5 - s) * GAP; // Mi aigu en haut, comme une vraie tablature

// Joue un évènement de tablature (les notes « x » ne sonnent pas) ; renvoie les sons lancés
export function playEvent(e, t = 0) {
  const vol = e.t ? 0.32 : 0.45;
  const notes = e.n.filter(([, f]) => typeof f === 'number');
  return notes.map(([s, f], i) => pluck(TUNING[s] + f, t + i * 0.006, notes.length > 1 ? vol * 0.75 : vol, e.pm ? 0.18 : 0));
}

// Durée écrite sous une note : ronde, blanche, noire ou croche (pointée si besoin)
const DUR = { 1: ['croche'], 2: ['noire'], 3: ['noire', 1], 4: ['blanche'], 6: ['blanche', 1], 8: ['ronde'] };
function Duration({ x, y, d }) {
  const [kind, dot] = DUR[d] ?? ['noire'];
  const hollow = kind === 'ronde' || kind === 'blanche';
  return (
    <g className="tab-dur">
      <ellipse cx={x} cy={y} rx="6" ry="4.5" className={hollow ? 'hollow' : ''} />
      {kind !== 'ronde' && <line x1={x + 5.5} x2={x + 5.5} y1={y} y2={y - 22} />}
      {kind === 'croche' && <path d={`M${x + 5.5} ${y - 22} q8 5 5 14`} />}
      {dot && <circle cx={x + 12} cy={y} r="1.8" />}
    </g>
  );
}

// Silence de même durée
function Rest({ x, y, d }) {
  if (d >= 4) return <g className="tab-dur"><line x1={x - 11} x2={x + 11} y1={y - 10} y2={y - 10} /><rect x={x - 6} y={d >= 8 ? y - 10 : y - 16} width="12" height="6" /></g>;
  if (d === 1) return <g className="tab-dur"><circle cx={x - 3} cy={y - 14} r="2.6" /><path d={`M${x - 3} ${y - 13} q5 3 8 -4 L${x} ${y + 3}`} /></g>;
  return <g className="tab-dur"><path d={`M${x - 3} ${y - 21} l6 8 q-7 5 0 11 q-9 -3 -4 6`} /></g>;
}

// rhythm : écrit la durée des notes et le compte « 1 et 2 et » ; onPick : note touchée
// marks : état de chaque note ('ok' | 'bad'), hiStr : corde à mettre en avant
export default function TabView({ events, cur = -1, marks, fr, label = 'Tablature', hiStr = null, onString, bar = 8, rhythm = false, onPick }) {
  const { starts, total } = useMemo(() => timeline({ events }), [events]);
  const width = X0 + Math.max(total, 4) * W + 20;
  const height = Y0 + 5 * GAP + (rhythm ? 84 : 34);
  const yDur = yOf(0) + 46;
  const hit = useMemo(() => new Set(starts.filter((_, i) => events[i].n.length)), [starts, events]);
  const wrap = useRef(null);
  // Garde la note en cours visible
  useEffect(() => {
    if (cur < 0 || !wrap.current || starts[cur] == null) return;
    const x = X0 + starts[cur] * W;
    const el = wrap.current;
    if (x < el.scrollLeft + 40 || x > el.scrollLeft + el.clientWidth - 80) el.scrollTo({ left: Math.max(0, x - 120), behavior: 'smooth' });
  }, [cur, starts]);

  return (
    <div className="scroll tab-wrap" ref={wrap}>
      <svg className="tab" viewBox={`0 0 ${width} ${height}`} style={{ width, minWidth: width }} role="img" aria-label={label}>
        {Array.from({ length: Math.floor(total / bar) + 1 }, (_, b) => (
          <line key={'b' + b} x1={X0 + b * bar * W} x2={X0 + b * bar * W} y1={yOf(5)} y2={yOf(0)} className="tab-bar" />
        ))}
        {STRINGS.map((s, i) => (
          <g key={i} className={'tab-string' + (hiStr === i ? ' hi' : '') + (onString ? ' click' : '')} onClick={onString ? () => onString(i) : undefined}>
            {onString && <rect x={0} y={yOf(i) - GAP / 2} width={width} height={GAP} className="tab-hit" />}
            <line x1={X0} x2={X0 + Math.max(total, 4) * W} y1={yOf(i)} y2={yOf(i)} className="tab-line" />
            <text x={X0 - 14} y={yOf(i) + 5} className="tab-str">{i === 5 ? (fr ? 'mi' : 'e') : fr ? s.fr : s.en}</text>
          </g>
        ))}
        {events.map((e, k) => {
          const x = X0 + starts[k] * W + W / 2;
          const on = k === cur;
          const mk = marks?.[k];
          return (
            <g key={k} className={'tab-ev' + (on ? ' on' : '') + (mk ? ' ' + mk : '')} onClick={() => { playEvent(e, 0); onPick?.(k); }}>
              {on && <rect x={x - W / 2 + 2} y={yOf(5) - 14} width={W * e.d - 4} height={5 * GAP + 28} rx="8" className="tab-now" />}
              {e.pm && <text x={x} y={Y0 - 18} className="tab-tech">PM</text>}
              {e.t && <text x={x} y={Y0 - 18} className="tab-tech">{e.t}</text>}
              {e.n.map(([s, f]) => (
                <g key={s}>
                  <rect x={x - 12} y={yOf(s) - 11} width="24" height="22" rx="5" className="tab-bg" />
                  <text x={x} y={yOf(s) + 6} className="tab-fret">{f}</text>
                </g>
              ))}
              {rhythm && (e.n.length ? <Duration x={x} y={yDur} d={e.d} /> : <Rest x={x} y={yDur} d={e.d} />)}
            </g>
          );
        })}
        {rhythm && Array.from({ length: total }, (_, i) => (
          <text key={'c' + i} x={X0 + i * W + W / 2} y={yDur + 28} className={'tab-count' + (hit.has(i) ? ' hit' : '')}>{i % 2 ? 'et' : (i % bar) / 2 + 1}</text>
        ))}
      </svg>
    </div>
  );
}
