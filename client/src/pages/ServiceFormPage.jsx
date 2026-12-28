import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { CheckboxList } from '../components/CheckboxList.jsx';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { Field } from '../components/Field.jsx';
import { IMPORTANCE_LEVELS } from '../constants.js';
import { useTeam } from '../useTeam.js';

const EMPTY_SERVICE = { name: '', importance: 'Medium', owners: [], dependsOn: [], safeDays: 0 };

// One page for both jobs: /services/new has no id, /services/:id/edit has one.
export function ServiceFormPage() {
  const { id } = useParams();
  const { team, error } = useTeam();

  if (!team) return error ? <ErrorMessage message={error} /> : <p className="muted">Loading…</p>;

  const service = id ? team.services.find((item) => item.id === id) : EMPTY_SERVICE;
  if (!service) {
    return (
      <div className="empty">
        <h1>Service not found</h1>
        <Link to="/services">Back to services</Link>
      </div>
    );
  }
  return <ServiceForm id={id} service={service} team={team} />;
}

function ServiceForm({ id, service, team }) {
  const navigate = useNavigate();
  const [name, setName] = useState(service.name);
  const [importance, setImportance] = useState(service.importance);
  const [owners, setOwners] = useState(service.owners);
  const [dependsOn, setDependsOn] = useState(service.dependsOn);
  const [safeDays, setSafeDays] = useState(service.safeDays);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const values = { name, importance, owners, dependsOn, safeDays };
    try {
      if (id) await api.updateService(id, values);
      else await api.createService(values);
      navigate('/services');
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  return (
    <form className="panel" onSubmit={handleSubmit} noValidate>
      <h1>{id ? `Edit ${service.name}` : 'Add service'}</h1>
      <ErrorMessage message={error?.message} />
      <div className="form-grid">
        <Field
          label="Name"
          value={name}
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
          error={error?.fieldErrors.name}
        />
        <Field
          label="Importance"
          as="select"
          value={importance}
          onChange={(event) => setImportance(event.target.value)}
        >
          {IMPORTANCE_LEVELS.map((level) => (
            <option key={level}>{level}</option>
          ))}
        </Field>
        <Field
          label="Days it can run by itself"
          type="number"
          min={0}
          max={365}
          value={safeDays}
          onChange={(event) => setSafeDays(event.target.value)}
          error={error?.fieldErrors.safeDays}
        />
        <CheckboxList
          legend="Who can run it alone?"
          help="Tick someone only if they could fix it at night without calling anyone."
          items={team.people}
          selected={owners}
          onChange={setOwners}
        />
        <CheckboxList
          legend="What does it need to work?"
          help="If one of these stops, this service is in trouble too."
          items={team.services.filter((other) => other.id !== id)}
          selected={dependsOn}
          onChange={setDependsOn}
        />
      </div>
      <div className="form-actions">
        <button type="submit" className="button" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        <Link to="/services">Cancel</Link>
      </div>
    </form>
  );
}
