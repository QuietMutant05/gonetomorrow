import { STATE_LABELS } from '../constants.js';
import { CARD, layoutMap } from '../utils/mapLayout.js';
import { nameOf } from '../utils/names.js';

// Draws the services as cards and the "needs" links as lines behind them.
// `states` holds one entry for each service id: { state, ownersLeft, step, causeId }.
export function ServiceMap({ team, states }) {
  const { positions, lines, width, height } = layoutMap(team.services);

  return (
    <div className="map-scroll">
      <div className="map" style={{ width, height }}>
        <svg width={width} height={height} aria-hidden="true">
          {lines.map((line) => (
            <path
              key={line.id}
              d={line.path}
              className={isBroken(states[line.from]) ? 'map-line line-broken' : 'map-line'}
            />
          ))}
        </svg>
        <ul>
          {team.services.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              team={team}
              status={states[service.id]}
              position={positions[service.id]}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

function isBroken({ state }) {
  return state === 'down' || state === 'hit';
}

function ServiceCard({ service, team, status, position }) {
  const { state, ownersLeft, step = 0, causeId } = status;
  const label = causeId ? `Needs ${nameOf(team.services, causeId)}` : STATE_LABELS[state];

  return (
    <li
      className={`map-card state-${state}`}
      style={{
        left: position.x,
        top: position.y,
        width: CARD.width,
        height: CARD.height,
        // Each step away turns red a little later, so you can watch the trouble spread.
        transitionDelay: `${step * 0.35}s`,
      }}
    >
      <strong>{service.name}</strong>
      <span className="map-owners">
        {ownersLeft.map((id) => nameOf(team.people, id)).join(', ') || 'Nobody'}
      </span>
      <span className="map-state">{label}</span>
    </li>
  );
}
