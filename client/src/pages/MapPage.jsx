import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { ImpactPanel } from '../components/ImpactPanel.jsx';
import { PersonPicker } from '../components/PersonPicker.jsx';
import { PlanPanel } from '../components/PlanPanel.jsx';
import { RiskScore } from '../components/RiskScore.jsx';
import { ServiceMap } from '../components/ServiceMap.jsx';
import { WhatIfControls } from '../components/WhatIfControls.jsx';
import { useTeam } from '../useTeam.js';

export function MapPage() {
  const { team, error, saving, change } = useTeam();
  const [protect, setProtect] = useState('High');
  const [awayIds, setAwayIds] = useState([]);
  const [days, setDays] = useState(null);
  const [answer, setAnswer] = useState(null);
  const [impactError, setImpactError] = useState('');

  // Ask the server again whenever the people, the number of days or the team change.
  useEffect(() => {
    if (awayIds.length === 0) return;
    let ignore = false;
    api
      .getImpact(awayIds, days)
      .then((data) => {
        if (ignore) return;
        setAnswer(data);
        setImpactError('');
      })
      .catch((err) => !ignore && setImpactError(err.message));
    return () => {
      ignore = true;
    };
  }, [awayIds, days, team]);

  function handleToggle(id) {
    const isAway = awayIds.includes(id);
    setAwayIds(isAway ? awayIds.filter((other) => other !== id) : [...awayIds, id]);
  }

  if (!team) {
    return error ? <ErrorMessage message={error} /> : <p className="muted">Loading…</p>;
  }
  if (team.people.length === 0 && team.services.length === 0) {
    return (
      <EmptyTeam error={error} saving={saving} onLoadSample={() => change(api.loadSampleTeam)} />
    );
  }

  // The answer counts only if it is for the people and days chosen now.
  // Until it arrives, the map shows today.
  const isCurrent = answer?.awayIds.join() === awayIds.join() && answer.days === days;
  const impact = isCurrent ? answer : null;
  const states = Object.fromEntries(
    (impact?.services ?? team.services).map((item) => [item.id, item]),
  );

  return (
    <>
      <div className="title-row">
        <div>
          <h1>Who leaves tomorrow?</h1>
          <p className="muted">Press one or more teammates to see what stops without them.</p>
          {team.people.some((person) => person.isSample) && (
            <p className="tag">Sample team: these people are made up</p>
          )}
        </div>
        <RiskScore now={team.score} after={impact?.scoreAfter} days={impact?.days} />
      </div>

      <ErrorMessage message={error || impactError} />
      <PersonPicker people={team.people} awayIds={awayIds} onToggle={handleToggle} />
      <WhatIfControls days={days} onChange={setDays} />
      {team.services.length === 0 ? (
        <p className="empty">
          No services yet.{' '}
          <Link to="/services/new">Add the first thing your team keeps running.</Link>
        </p>
      ) : (
        <>
          <ServiceMap team={team} states={states} />
          <p className="muted map-help">Each line runs from a service to one that needs it.</p>
        </>
      )}
      {impact ? (
        <ImpactPanel team={team} impact={impact} change={change} />
      ) : (
        <PlanPanel team={team} protect={protect} onProtectChange={setProtect} change={change} />
      )}
    </>
  );
}

function EmptyTeam({ error, saving, onLoadSample }) {
  return (
    <div className="empty">
      <h1>Find out who your team can’t lose</h1>
      <p>Add your people and the services they run, or look around with a made-up team first.</p>
      <ErrorMessage message={error} />
      <div className="empty-actions">
        <button type="button" className="button" disabled={saving} onClick={onLoadSample}>
          Load the sample team
        </button>
        <Link to="/people" className="button-plain">
          Add my own team
        </Link>
      </div>
    </div>
  );
}
