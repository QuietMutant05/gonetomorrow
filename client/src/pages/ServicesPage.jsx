import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { STATE_LABELS } from '../constants.js';
import { useTeam } from '../useTeam.js';
import { nameOf } from '../utils/names.js';

export function ServicesPage() {
  const { team, error, change } = useTeam();

  function handleDelete(service) {
    if (!window.confirm(`Delete ${service.name}? This can't be undone.`)) return;
    change(() => api.deleteService(service.id));
  }

  return (
    <>
      <div className="title-row">
        <h1>Services</h1>
        <Link to="/services/new" className="button">
          Add service
        </Link>
      </div>
      <ErrorMessage message={error} />

      {!team && !error && <p className="muted">Loading…</p>}
      {team?.services.length === 0 && (
        <p className="empty">No services yet. Add the first thing your team keeps running.</p>
      )}
      <ul className="cards">
        {team?.services.map((service) => (
          <li key={service.id} className="card">
            <div>
              <h2>
                {service.name} {service.isSample && <span className="tag">Sample</span>}
              </h2>
              <p className="muted">
                {service.importance} importance
                {service.dependsOn.length > 0 &&
                  `, needs ${service.dependsOn.map((id) => nameOf(team.services, id)).join(', ')}`}
              </p>
            </div>
            <div>
              <p>{service.owners.map((id) => nameOf(team.people, id)).join(', ') || 'No owner'}</p>
              <p className={`tag tag-${service.state}`}>{STATE_LABELS[service.state]}</p>
            </div>
            <div className="card-links">
              <Link to={`/services/${service.id}/edit`}>Edit</Link>
              <button type="button" className="button-danger" onClick={() => handleDelete(service)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
