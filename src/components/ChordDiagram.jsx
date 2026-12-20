const SX = (i) => 16 + i * 18; // x d'une corde
const FY = (f) => 28 + f * 22; // y d'une frette

export default function ChordDiagram({ chord, width = 120 }) {
  const { frets, fingers, barre } = chord;
  const showFingers = width >= 100;
  return (
    <svg className="diagram" viewBox="0 0 122 150" width={width} role="img"
      aria-label={`Diagramme ${chord.name} : ${frets.map((f) => (f < 0 ? 'x' : f)).join(' ')}`}>
      <rect x={SX(0)} y={FY(0)} width={SX(5) - SX(0)} height={FY(5) - FY(0)} className="d-board" />
      {[1, 2, 3, 4, 5].map((f) => (
        <line key={f} x1={SX(0)} x2={SX(5)} y1={FY(f)} y2={FY(f)} className="d-fret" />
      ))}
      <rect x={SX(0) - 1} y={FY(0) - 4} width={SX(5) - SX(0) + 2} height="5" className="d-nut" />
      {frets.map((_, i) => (
        <line key={i} x1={SX(i)} x2={SX(i)} y1={FY(0)} y2={FY(5)} className="d-string" strokeWidth={1.8 - i * 0.2} />
      ))}
      {frets.map((f, i) =>
        f === 0 ? <circle key={i} cx={SX(i)} cy="13" r="5" className="d-open" />
        : f < 0 ? <text key={i} x={SX(i)} y="18" className="d-mute">×</text>
        : null)}
      {barre && (
        <rect x={SX(barre.from) - 8} y={FY(barre.fret - 0.5) - 8} rx="8"
          width={SX(barre.to) - SX(barre.from) + 16} height="16" className="d-dot" />
      )}
      {frets.map((f, i) => {
        if (f <= 0) return null;
        const onBarre = barre && f === barre.fret && i >= barre.from && i <= barre.to;
        const y = FY(f - 0.5);
        return (
          <g key={i}>
            {!onBarre && <circle cx={SX(i)} cy={y} r="8" className="d-dot" />}
            {showFingers && (!onBarre || i === barre.from) && fingers[i] > 0 && (
              <text x={SX(i)} y={y + 4} className="d-finger">{fingers[i]}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
