import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { Field } from '../components/Field.jsx';
import { useTeam } from '../useTeam.js';
import { servicesOnlyRunBy, servicesRunBy } from '../utils/names.js';

export function PeoplePage() {
  const { team, error, saving, change } = useTeam();
  const [name, setName] = useState('');
  const [role, setRole] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const saved = await change(() => api.createPerson({ name, role }));
    if (saved) {
      setName('');
      setRole('');
    }
  }

  return (
    <>
      <h1>People</h1>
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
        <button type="submit" className="button" disabled={saving}>
          Add person
        </button>
      </form>
      <ErrorMessage message={error} />

      {!team && !error && <p className="muted">Loading…</p>}
      {team?.people.length === 0 && (
        <p className="empty">Nobody yet. Add the first person above.</p>
      )}
      <ul className="cards">
        {team?.people.map((person) => (
          <PersonCard key={person.id} person={person} team={team} />
        ))}
      </ul>
    </>
  );
}

function PersonCard({ person, team }) {
  const runs = servicesRunBy(team, person.id).map((service) => service.name);
  const onlyTheyRun = servicesOnlyRunBy(team, person.id).length;
  const accessCount = team.access.filter((item) => item.personId === person.id).length;

  return (
    <li className="card">
      <div>
        <h2>
          <Link to={`/people/${person.id}`}>{person.name}</Link>{' '}
          {person.isSample && <span className="tag">Sample</span>}
        </h2>
        <p className="muted">{person.role}</p>
      </div>
      <div>
        <p>{runs.length > 0 ? `Runs ${runs.join(', ')}` : 'Runs nothing yet'}</p>
        <p>Only they can run: {onlyTheyRun}</p>
        <p className="muted">
          Access to {accessCount} {accessCount === 1 ? 'system' : 'systems'}
        </p>
      </div>
    </li>
  );
}
