import { nameOf } from '../utils/names.js';

// What to do about it: who should learn what, and which access to remove.
export function ImpactPanel({ team, impact }) {
  const who = impact.awayIds.map((id) => nameOf(team.people, id)).join(' and ');

  return (
    <div className="columns">
      <section className="panel">
        <h2>Hand over</h2>
        {impact.handovers.length === 0 ? (
          <p className="muted">Nothing. Every service {who} runs has two other people on it.</p>
        ) : (
          <ul className="plain-list">
            {impact.handovers.map((handover) => (
              <HandoverItem key={handover.serviceId} team={team} handover={handover} />
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h2>Access to remove</h2>
        {impact.accessToRemove.length === 0 ? (
          <p className="muted">No access is listed for {who}.</p>
        ) : (
          <ul className="plain-list">
            {impact.accessToRemove.map((item) => (
              <li key={item.id} className="row">
                <span>
                  <strong>{item.system}</strong>
                  <small>{nameOf(team.people, item.personId)}</small>
                </span>
                <span className="tag">{item.level}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function HandoverItem({ team, handover }) {
  const { serviceId, urgent, backup } = handover;
  return (
    <li>
      <p>
        <strong>{nameOf(team.services, serviceId)}</strong>{' '}
        <span className={urgent ? 'tag tag-down' : 'tag tag-thin'}>
          {urgent ? 'Before they go' : 'One person left'}
        </span>
      </p>
      {backup ? (
        <p>
          Teach <strong>{nameOf(team.people, backup.personId)}</strong>.{' '}
          <span className="muted">{backup.reason}.</span>
        </p>
      ) : (
        <p className="muted">There is nobody else in the team to teach.</p>
      )}
    </li>
  );
}
