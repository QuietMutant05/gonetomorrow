// The team's risk from 0 to 100, today and, when someone is chosen, after they have gone.
export function RiskScore({ now, after }) {
  const shown = after ?? now;
  return (
    <div className="score">
      <p className="score-label">{after === undefined ? 'Risk today' : 'Risk without them'}</p>
      <p className="score-number">
        {after !== undefined && <span className="score-before">{now} →</span>} {shown}
        <span className="score-max"> / 100</span>
      </p>
      <div className="score-bar">
        <div style={{ width: `${shown}%` }} />
      </div>
      <p className="score-help">Share of the work that hangs on one person or nobody</p>
    </div>
  );
}
