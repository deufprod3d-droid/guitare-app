import { useEffect, useRef, useState } from 'react';
import { STRINGS, midiOf, noteName } from '../music.js';
import { ac, detectPitch, pluck } from '../audio.js';
import { useStored } from '../store.js';

// Position des mécaniques sur une tête 3+3 (Mi grave en bas à gauche)
const PEGS = [
  { x: 52, y: 262, post: [134, 262] },
  { x: 52, y: 186, post: [134, 186] },
  { x: 52, y: 110, post: [134, 110] },
  { x: 268, y: 110, post: [186, 110] },
  { x: 268, y: 186, post: [186, 186] },
  { x: 268, y: 262, post: [186, 262] },
];
const NUT_X = [134, 144.4, 154.8, 165.2, 175.6, 186];

function Headstock({ fr, active, near, onPick }) {
  return (
    <svg className="headstock" viewBox="0 0 320 380" role="group" aria-label="Cordes de la guitare">
      <defs>
        <linearGradient id="hs" x1="0" x2="1">
          <stop offset="0" stopColor="#262626" />
          <stop offset="1" stopColor="#121212" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="372" rx="70" ry="6" className="hs-shadow" />
      <rect x="124" y="330" width="72" height="44" fill="#151515" />
      <path d="M124 332 L98 62 Q96 30 128 26 L192 26 Q224 30 222 62 L196 332 Z" fill="url(#hs)" stroke="#3a3a3a" strokeWidth="1.5" />
      <path d="M124 332 L98 62 Q96 30 128 26" fill="none" stroke="#4a4a4a" strokeWidth="1" />
      {PEGS.map((p, i) => (
        <g key={i}>
          <line x1={p.post[0]} y1={p.post[1]} x2={p.x + (p.x < 160 ? 24 : -24)} y2={p.y} className="hs-shaft" />
          <line x1={NUT_X[i]} y1="332" x2={p.post[0]} y2={p.post[1]} className="hs-str" strokeWidth={2.4 - i * 0.3} />
          <circle cx={p.post[0]} cy={p.post[1]} r="6" className="hs-post" />
        </g>
      ))}
      <rect x="120" y="328" width="80" height="9" rx="2" className="hs-nut" />
      {PEGS.map((p, i) => {
        const s = STRINGS[i];
        const cls = 'peg' + (active === i ? ' on' : '') + (near === i ? ' near' : '');
        return (
          <g key={'p' + i} className={cls} tabIndex={0} role="button"
            aria-label={`Corde ${s.n}, ${s.label} : jouer la note de référence`}
            onClick={() => onPick(i)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(i); } }}>
            <rect x={p.x - 34} y={p.y - 26} width="68" height="52" rx="22" />
            <text x={p.x} y={p.y + 2} className="peg-note">{fr ? s.fr : s.en}</text>
            <text x={p.x} y={p.y + 18} className="peg-n">corde {s.n}</text>
          </g>
        );
      })}
    </svg>
  );
}

// Tête 6 en ligne (type RG) : toutes les mécaniques du même côté, Mi grave près du sillet
const PEGS6 = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 52, y: 292 - i * 50, post: [150 - i * 2, 292 - i * 50] }));

function Headstock6({ fr, active, near, onPick }) {
  return (
    <svg className="headstock" viewBox="0 0 320 400" role="group" aria-label="Cordes de la guitare">
      <defs>
        <linearGradient id="hs6" x1="0" x2="1">
          <stop offset="0" stopColor="#2a2a2a" />
          <stop offset="1" stopColor="#161616" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="392" rx="70" ry="6" className="hs-shadow" />
      <rect x="124" y="350" width="72" height="44" fill="#151515" />
      <path d="M124 352 L112 300 L110 40 Q110 18 132 16 L150 14 Q212 40 236 96 L212 120 L196 352 Z" fill="url(#hs6)" stroke="#5a5a5a" strokeWidth="1.5" />
      {PEGS6.map((p, i) => (
        <g key={i}>
          <line x1={p.post[0]} y1={p.post[1]} x2={p.x + 24} y2={p.y} className="hs-shaft" />
          <line x1={NUT_X[i]} y1="352" x2={p.post[0] + 4} y2={p.post[1]} className="hs-str" strokeWidth={2.4 - i * 0.3} />
          <circle cx={p.post[0]} cy={p.post[1]} r="6" className="hs-post" />
        </g>
      ))}
      <rect x="120" y="340" width="80" height="16" rx="3" className="hs-lock" />
      {[128, 152, 176].map((x) => <rect key={x} x={x} y="336" width="16" height="10" rx="2" className="hs-clamp" />)}
      {PEGS6.map((p, i) => {
        const st = STRINGS[i];
        const cls = 'peg' + (active === i ? ' on' : '') + (near === i ? ' near' : '');
        return (
          <g key={'p' + i} className={cls} tabIndex={0} role="button"
            aria-label={`Corde ${st.n}, ${st.label} : jouer la note de référence`}
            onClick={() => onPick(i)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(i); } }}>
            <rect x={p.x - 34} y={p.y - 22} width="68" height="44" rx="20" />
            <text x={p.x} y={p.y + 1} className="peg-note">{fr ? st.fr : st.en}</text>
            <text x={p.x} y={p.y + 16} className="peg-n">corde {st.n}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Gauge({ cents }) {
  const has = cents != null;
  const c = has ? Math.max(-50, Math.min(50, cents)) : 0;
  const ang = (c / 50) * 60;
  const ok = has && Math.abs(cents) < 5;
  const ticks = [];
  for (let v = -50; v <= 50; v += 10) {
    const a = ((v / 50) * 60 - 90) * (Math.PI / 180);
    const r1 = v % 50 === 0 || v === 0 ? 104 : 112;
    ticks.push(<line key={v} x1={150 + Math.cos(a) * r1} y1={160 + Math.sin(a) * r1}
      x2={150 + Math.cos(a) * 124} y2={160 + Math.sin(a) * 124} className="g-tick" />);
  }
  return (
    <svg className={'gauge' + (ok ? ' ok' : '')} viewBox="0 0 300 180" aria-hidden="true">
      <path d="M 42.5 98 A 124 124 0 0 1 257.5 98" className="g-arc" />
      <path d="M 137 36.7 A 124 124 0 0 1 163 36.7" className="g-zone" />
      {ticks}
      <text x="30" y="118" className="g-lbl">−50</text>
      <text x="150" y="26" className="g-lbl">0</text>
      <text x="270" y="118" className="g-lbl">+50</text>
      <g style={{ transform: `rotate(${ang}deg)`, transformOrigin: '150px 160px' }} className={'needle' + (has ? '' : ' idle')}>
        <line x1="150" y1="160" x2="150" y2="44" />
      </g>
      <circle cx="150" cy="160" r="9" className="g-hub" />
    </svg>
  );
}

export default function Tuner({ fr, guitar }) {
  const elec = guitar?.id === 'electrique';
  const Head = elec ? Headstock6 : Headstock;
  const [target, setTarget] = useState(null);
  const [repeat, setRepeat] = useStored('tuner-repeat', false);
  const [mic, setMic] = useState('off'); // off | on | error
  const [freq, setFreq] = useState(null);
  const stream = useRef(null);
  const raf = useRef(0);

  function stopMic() {
    cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setFreq(null);
    setMic('off');
  }

  async function startMic() {
    try {
      const c = ac();
      const s = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      stream.current = s;
      const an = c.createAnalyser();
      an.fftSize = 2048;
      c.createMediaStreamSource(s).connect(an);
      const buf = new Float32Array(an.fftSize);
      const hist = [];
      let last = 0;
      let miss = 0;
      const loop = (ts) => {
        raf.current = requestAnimationFrame(loop);
        if (ts - last < 45) return;
        last = ts;
        an.getFloatTimeDomainData(buf);
        const f = detectPitch(buf, c.sampleRate);
        if (f > 60 && f < 1100) {
          miss = 0;
          hist.push(f);
          if (hist.length > 5) hist.shift();
          const sorted = [...hist].sort((a, b) => a - b);
          setFreq(sorted[sorted.length >> 1]);
        } else if (++miss > 30) {
          hist.length = 0;
          setFreq(null);
        }
      };
      raf.current = requestAnimationFrame(loop);
      setMic('on');
    } catch {
      setMic('error');
    }
  }

  useEffect(() => () => {
    cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((t) => t.stop());
  }, []);

  // Répéter la note de référence toutes les 2,5 s
  useEffect(() => {
    if (!repeat || target == null) return undefined;
    const id = setInterval(() => pluck(STRINGS[target].midi), 2500);
    return () => clearInterval(id);
  }, [repeat, target]);

  const m = freq ? midiOf(freq) : null;
  let near = null;
  if (m != null) {
    near = STRINGS.reduce((best, s, i) => (Math.abs(s.midi - m) < Math.abs(STRINGS[best].midi - m) ? i : best), 0);
  }
  const ref = target ?? near;
  const cents = m != null && ref != null ? (m - STRINGS[ref].midi) * 100 : null;
  const ok = cents != null && Math.abs(cents) < 5;
  const msg = cents == null
    ? (mic === 'on' ? 'Joue une corde à vide…' : 'Touche une mécanique pour entendre la note')
    : ok ? 'Juste !'
    : cents < 0 ? 'Trop bas : tends un peu la corde'
    : 'Trop haut : détends un peu la corde';

  return (
    <section className="tuner">
      <div className="tuner-hs">
        <Head fr={fr} active={target} near={target == null ? near : null}
          onPick={(i) => { setTarget(i); pluck(STRINGS[i].midi); }} />
      </div>
      <div className="tuner-panel">
        <h2>Accordeur</h2>
        <Gauge cents={cents} />
        <div className={'readout' + (ok ? ' ok' : '') + (m == null ? ' idle' : '')}>
          <span className="note">{m != null ? noteName(m, fr) : ref != null ? (fr ? STRINGS[ref].fr : STRINGS[ref].en) : '–'}</span>
          <span className="cents">{cents != null ? `${cents > 0 ? '+' : ''}${Math.round(cents)} cents` : ''}</span>
          <span className="hz">{freq ? `${freq.toFixed(1)} Hz` : ''}</span>
        </div>
        <p className="msg" aria-live="polite">{msg}</p>
        <div className="row">
          {mic !== 'on'
            ? <button type="button" id="mic-on" className="primary" onClick={startMic}>Activer le micro</button>
            : <button type="button" id="mic-off" className="primary" onClick={stopMic}>Couper le micro</button>}
          <button type="button" id="tuner-auto" aria-pressed={target == null} onClick={() => setTarget(null)}>Corde auto</button>
          <label className="toggle"><input type="checkbox" id="tuner-repeat" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} /> Répéter la note</label>
        </div>
        {mic === 'error' && (
          <p className="note-box">Le micro n’est pas accessible ici (refusé, ou aperçu intégré qui le bloque). Lance l’app en local pour l’accordeur automatique, ou accorde à l’oreille : touche une mécanique, écoute, et tourne jusqu’à ce que les deux sons se fondent.</p>
        )}
        {elec ? (
          <div className="elec-tips">
            <p><b>Vibrato à double blocage.</b> Si les trois pièces du sillet sont serrées, les mécaniques ne servent plus : accorde avec les petites vis du chevalet. Pour un grand écart (cordes neuves), desserre le sillet à la clé Allen, accorde aux mécaniques, resserre, puis finis aux vis du chevalet.</p>
            <p className="muted small">Tendre une corde fait baisser les autres avec ce vibrato : fais plusieurs tours. Débranchée, une électrique sonne peu : rapproche le micro du téléphone ou de l’ordinateur du chevalet.</p>
          </div>
        ) : (
          <p className="muted small">Astuce : accorde toujours en montant vers la note. Si tu la dépasses, redescends un peu et remonte, la corde tiendra mieux.</p>
        )}
      </div>
    </section>
  );
}
