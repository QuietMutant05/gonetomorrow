import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { HANDOVER_STEPS } from '../constants.js';
import { useTeam } from '../useTeam.js';
import { nameOf } from '../utils/names.js';

// The buttons above the history. `kind` is null for every kind.
const HISTORY_FILTERS = [
  { kind: null, label: 'All', empty: 'Finished handovers and removed access show up here.' },
  { kind: 'handover', label: 'Handovers', empty: 'Finished handovers show up here.' },
  { kind: 'access', label: 'Access', empty: 'Removed access shows up here.' },
];

export function HandoversPage() {
  const { team, error, change } = useTeam();
  const [filter, setFilter] = useState(HISTORY_FILTERS[0]);
  const [entries, setEntries] = useState([]);
  const [historyError, setHistoryError] = useState('');

  // `team` changes after every finished step, and then the history is read again.
  useEffect(() => {
    let ignore = false;
    api
      .getHistory(filter.kind)
      .then((data) => {
        if (ignore) return;
        setEntries(data.entries);
        setHistoryError('');
      })
      .catch((err) => !ignore && setHistoryError(err.message));
    return () => {
      ignore = true;
    };
  }, [filter, team]);

  return (
    <>
      <div>
        <h1>Handovers</h1>
        <p className="muted">
          A backup counts only after the last step. Until then the service still hangs on its owner.
        </p>
      </div>
      <ErrorMessage message={error || historyError} />
      {!team && !error && <p className="muted">Loading…</p>}
      {team?.handovers.length === 0 && (
        <p className="empty">
          None in progress. <Link to="/">Start one from the map.</Link>
        </p>
      )}
      <div className="columns">
        {team?.handovers.map((handover) => (
          <HandoverCard key={handover.id} handover={handover} team={team} change={change} />
        ))}
      </div>

      <section className="panel">
        <h2>History</h2>
        <div className="what-if" role="group" aria-label="Which history?">
          {HISTORY_FILTERS.map((option) => (
            <button
              key={option.label}
              type="button"
              className="choice"
              aria-pressed={option === filter}
              onClick={() => setFilter(option)}
            >
              {option.label}
            </button>
          ))}
        </div>
        {entries.length === 0 && <p className="muted">{filter.empty}</p>}
        <ul className="plain-list history">
          {entries.map((entry) => (
            <li key={entry.id}>
              <time className="muted" dateTime={entry.createdAt}>
                {formatTime(entry.createdAt)}
              </time>
              <span>{entry.text}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function HandoverCard({ handover, team, change }) {
  const [saving, setSaving] = useState(false);
  const personName = nameOf(team.people, handover.personId);
  const serviceName = nameOf(team.services, handover.serviceId);
  const doneCount = handover.stepsDoneAt.filter(Boolean).length;

  async function handleDone() {
    setSaving(true);
    await change(() => api.finishNextStep(handover.id));
    setSaving(false);
  }

  function handleCancel() {
    if (!window.confirm(`Stop teaching ${personName} to run ${serviceName}?`)) return;
    change(() => api.cancelHandover(handover.id));
  }

  return (
    <section className="panel">
      <div>
        <h2>
          {personName} learns {serviceName}
        </h2>
        <p className="muted">
          {doneCount} of {HANDOVER_STEPS.length} steps done
        </p>
      </div>
      <ol className="steps">
        {HANDOVER_STEPS.map((step, index) => (
          <li key={step} className={index < doneCount ? 'done' : undefined}>
            {step}
            {index < doneCount && <small>Done {formatTime(handover.stepsDoneAt[index])}</small>}
          </li>
        ))}
      </ol>
      <div className="form-actions">
        <button type="button" className="button" disabled={saving} onClick={handleDone}>
          Step {doneCount + 1} is done
        </button>
        <button type="button" className="button-danger" onClick={handleCancel}>
          Stop
        </button>
      </div>
    </section>
  );
}

function formatTime(date) {
  return new Date(date).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
