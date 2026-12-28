import { STATE_LABELS } from '../constants.js';
import { CARD, layoutMap } from '../utils/mapLayout.js';
import { nameOf } from '../utils/names.js';

// Draws the services as cards and the "needs" links as lines behind them.
// `states` says how each service is doing, for example { "<service id>": "down" }.
export function ServiceMap({ team, states, ownersLeft }) {
  const { positions, lines, width, height } = layoutMap(team.services);

  return (
    <div className="map-scroll">
      <div className="map" style={{ width, height }}>
        <svg width={width} height={height} aria-hidden="true">
          {lines.map((line) => (
            <path key={line.id} d={line.path} className={`map-line line-${states[line.from]}`} />
          ))}
        </svg>
        <ul>
          {team.services.map((service) => (
            <li
              key={service.id}
              className={`map-card state-${states[service.id]}`}
              style={{
                left: positions[service.id].x,
                top: positions[service.id].y,
                width: CARD.width,
                height: CARD.height,
              }}
            >
              <strong>{service.name}</strong>
              <span className="map-owners">
                {ownersLeft[service.id].map((id) => nameOf(team.people, id)).join(', ') || 'Nobody'}
              </span>
              <span className="map-state">{STATE_LABELS[states[service.id]]}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
