import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { nameOf } from '../utils/names.js';
import { ErrorMessage } from './ErrorMessage.jsx';
import { StartHandoverButton } from './StartHandoverButton.jsx';

const PROTECT_LABELS = {
  High: 'the most important services',
  Medium: 'medium and high importance',
  Low: 'every service',
};

// The smartest fix: the fewest handovers after which no single person leaving stops these services.
export function PlanPanel({ team, change }) {
  const [protect, setProtect] = useState('High');
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState('');

  // `team` is in the list below so that the plan is worked out again after every change.
  useEffect(() => {
    let ignore = false;
    api
      .getPlan(protect)
      .then((data) => {
        if (ignore) return;
        setPlan(data);
        setError('');
      })
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, [protect, team]);

  return (
    <section className="panel">
      <div className="title-row">
        <div>
          <h2>The smartest fix</h2>
          <p className="muted">
            The fewest handovers after which no single person leaving can stop what you protect.
          </p>
        </div>
        <label>
          Protect{' '}
          <select value={protect} onChange={(event) => setProtect(event.target.value)}>
            {Object.entries(PROTECT_LABELS).map(([level, label]) => (
              <option key={level} value={level}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ErrorMessage message={error} />
      {plan && <PlanSteps plan={plan} team={team} change={change} />}
    </section>
  );
}

function PlanSteps({ plan, team, change }) {
  const { steps, isPossible, scoreNow, scoreAfter } = plan;
  return (
    <>
      {!isPossible && (
        <p>The team is too small: some services need a second person who isn’t here yet.</p>
      )}
      {steps.length === 0 && isPossible && (
        <p>Nothing to do. One person leaving can’t stop any of these.</p>
      )}
      {steps.length > 0 && (
        <>
          <p>
            <strong>
              {steps.length} {steps.length === 1 ? 'handover takes' : 'handovers take'} the risk
              from {scoreNow} to {scoreAfter}.
            </strong>
          </p>
          <ol className="plan-list">
            {steps.map((step) => (
              <li key={`${step.serviceId}-${step.personId}`}>
                Teach <strong>{nameOf(team.people, step.personId)}</strong> to run{' '}
                <strong>{nameOf(team.services, step.serviceId)}</strong>{' '}
                <span className="tag">Risk {step.scoreAfter}</span>
                <small>{step.reason}</small>
                <StartHandoverButton
                  serviceId={step.serviceId}
                  personId={step.personId}
                  team={team}
                  change={change}
                />
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
