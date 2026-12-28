import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { ImpactPanel } from '../components/ImpactPanel.jsx';
import { PersonPicker } from '../components/PersonPicker.jsx';
import { RiskScore } from '../components/RiskScore.jsx';
import { ServiceMap } from '../components/ServiceMap.jsx';
import { useTeam } from '../useTeam.js';

export function MapPage() {
  const { team, error, change } = useTeam();
  const [awayIds, setAwayIds] = useState([]);
  const [answer, setAnswer] = useState(null);
  const [impactError, setImpactError] = useState('');

  // Ask the server again whenever the choice of people changes.
  useEffect(() => {
    if (awayIds.length === 0) return;
    let ignore = false;
    api
      .getImpact(awayIds)
      .then((data) => {
        if (ignore) return;
        setAnswer(data);
        setImpactError('');
      })
      .catch((err) => !ignore && setImpactError(err.message));
    return () => {
      ignore = true;
    };
  }, [awayIds]);

  function handleToggle(id) {
    setAwayIds(awayIds.includes(id) ? [] : [id]);
  }

  if (!team) {
    return error ? <ErrorMessage message={error} /> : <p className="muted">Loading…</p>;
  }
  if (team.people.length === 0 && team.services.length === 0) {
    return <EmptyTeam error={error} onLoadSample={() => change(api.loadSampleTeam)} />;
  }

  // The answer counts only if it is for the people chosen now. Until it arrives, the map shows today.
  const impact = answer?.awayIds.join() === awayIds.join() ? answer : null;
  const states = {};
  const ownersLeft = {};
  for (const service of team.services) {
    const result = impact?.services.find((item) => item.id === service.id);
    states[service.id] = result?.state ?? service.state;
    ownersLeft[service.id] = result?.ownersLeft ?? service.owners;
  }

  return (
    <>
      <div className="title-row">
        <div>
          <h1>Who leaves tomorrow?</h1>
          <p className="muted">Press a teammate to see what stops without them.</p>
          {team.people.some((person) => person.isSample) && (
            <p className="tag">Sample team: these people are made up</p>
          )}
        </div>
        <RiskScore now={team.score} after={impact?.scoreAfter} />
      </div>

      <ErrorMessage message={error || impactError} />
      <PersonPicker people={team.people} awayIds={awayIds} onToggle={handleToggle} />
      <ServiceMap team={team} states={states} ownersLeft={ownersLeft} />
      <p className="muted map-help">Each line runs from a service to one that needs it.</p>
      {impact && <ImpactPanel team={team} impact={impact} />}
    </>
  );
}

function EmptyTeam({ error, onLoadSample }) {
  return (
    <div className="empty">
      <h1>Find out who your team can’t lose</h1>
      <p>Add your people and the services they run, or look around with a made-up team first.</p>
      <ErrorMessage message={error} />
      <div className="empty-actions">
        <button type="button" className="button" onClick={onLoadSample}>
          Load the sample team
        </button>
        <Link to="/people" className="button-plain">
          Add my own team
        </Link>
      </div>
    </div>
  );
}
