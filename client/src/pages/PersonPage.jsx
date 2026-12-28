import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { Field } from '../components/Field.jsx';
import { ACCESS_LEVELS } from '../constants.js';
import { useTeam } from '../useTeam.js';
import { servicesRunBy } from '../utils/names.js';

export function PersonPage() {
  const { id } = useParams();
  const { team, error, change } = useTeam();
  const person = team?.people.find((item) => item.id === id);

  if (!team) return error ? <ErrorMessage message={error} /> : <p className="muted">Loading…</p>;
  if (!person) {
    return (
      <div className="empty">
        <h1>Person not found</h1>
        <Link to="/people">Back to people</Link>
      </div>
    );
  }

  const runs = servicesRunBy(team, id);
  return (
    <>
      <p>
        <Link to="/people">People</Link>
      </p>
      <h1>{person.name}</h1>
      <ErrorMessage message={error} />
      <DetailsForm person={person} change={change} />

      <section className="panel">
        <h2>Runs</h2>
        {runs.length === 0 && <p className="muted">Nothing yet. Owners are set on each service.</p>}
        <ul className="plain-list">
          {runs.map((service) => (
            <li key={service.id}>
              <Link to={`/services/${service.id}/edit`}>{service.name}</Link>
            </li>
          ))}
        </ul>
      </section>

      <AccessSection personId={id} team={team} change={change} />
      <DeleteButton person={person} />
    </>
  );
}

function DetailsForm({ person, change }) {
  const [name, setName] = useState(person.name);
  const [role, setRole] = useState(person.role);

  function handleSubmit(event) {
    event.preventDefault();
    change(() => api.updatePerson(person.id, { name, role }));
  }

  return (
    <form className="panel inline-form" onSubmit={handleSubmit}>
      <Field
        label="Name"
        value={name}
        maxLength={60}
        required
        onChange={(event) => setName(event.target.value)}
      />
      <Field
        label="Role"
        value={role}
        maxLength={60}
        onChange={(event) => setRole(event.target.value)}
      />
      <button type="submit" className="button">
        Save
      </button>
    </form>
  );
}

function AccessSection({ personId, team, change }) {
  const [system, setSystem] = useState('');
  const [level, setLevel] = useState(ACCESS_LEVELS[0]);
  const items = team.access.filter((item) => item.personId === personId);

  async function handleSubmit(event) {
    event.preventDefault();
    const saved = await change(() => api.createAccess({ person: personId, system, level }));
    if (saved) setSystem('');
  }

  return (
    <section className="panel">
      <h2>Can get into</h2>
      {items.length === 0 && <p className="muted">No access listed yet.</p>}
      <ul className="plain-list">
        {items.map((item) => (
          <li key={item.id} className="row">
            <strong>{item.system}</strong>
            <span>
              <span className="tag">{item.level}</span>{' '}
              <button
                type="button"
                className="button-danger"
                aria-label={`Mark access to ${item.system} as removed`}
                onClick={() => change(() => api.removeAccess(item.id))}
              >
                Mark as removed
              </button>
            </span>
          </li>
        ))}
      </ul>
      <form className="inline-form" onSubmit={handleSubmit}>
        <Field
          label="System"
          placeholder="AWS production"
          value={system}
          maxLength={60}
          required
          onChange={(event) => setSystem(event.target.value)}
        />
        <Field
          label="Level"
          as="select"
          value={level}
          onChange={(event) => setLevel(event.target.value)}
        >
          {ACCESS_LEVELS.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </Field>
        <button type="submit" className="button-plain">
          Add access
        </button>
      </form>
    </section>
  );
}

function DeleteButton({ person }) {
  const navigate = useNavigate();
  const [error, setError] = useState('');

  async function handleDelete() {
    if (!window.confirm(`Delete ${person.name} and their access list? This can't be undone.`)) {
      return;
    }
    try {
      await api.deletePerson(person.id);
      navigate('/people');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <ErrorMessage message={error} />
      <button type="button" className="button-danger" onClick={handleDelete}>
        Delete {person.name}
      </button>
    </div>
  );
}
