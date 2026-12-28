import { Link } from 'react-router-dom';
import { api } from '../api.js';

// Starts a handover, or links to it when it has already started.
export function StartHandoverButton({ serviceId, personId, team, change }) {
  const hasStarted = team.handovers.some(
    (handover) => handover.serviceId === serviceId && handover.personId === personId,
  );
  if (hasStarted) return <Link to="/handovers">In progress</Link>;

  return (
    <button
      type="button"
      className="button-small"
      onClick={() => change(() => api.startHandover({ service: serviceId, person: personId }))}
    >
      Start handover
    </button>
  );
}
