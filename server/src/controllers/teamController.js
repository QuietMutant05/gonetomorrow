import { httpError } from '../middleware/httpError.js';
import { findImpact } from '../logic/impact.js';
import { riskScore, serviceState } from '../logic/risk.js';
import { Person } from '../models/Person.js';
import { addSampleTeam } from '../sampleTeam.js';
import { loadTeam } from '../teamStore.js';

// GET /api/team: everything the screens need, plus today's risk score and state of each service.
export async function getTeam(req, res) {
  res.json(await describeTeam(req.userId));
}

// POST /api/team/sample
export async function createSampleTeam(req, res) {
  if (await Person.exists({ account: req.userId })) {
    throw httpError(409, 'The sample team can only be added to an empty team');
  }
  await addSampleTeam(req.userId);
  res.status(201).json(await describeTeam(req.userId));
}

// GET /api/impact?away=id1,id2
export async function getImpact(req, res) {
  const team = await loadTeam(req.userId);
  const awayIds = req.query.away.split(',');
  const everyoneExists = awayIds.every((id) => team.people.some((person) => person.id === id));
  if (!everyoneExists) throw httpError(404, 'Person not found');
  res.json(findImpact(team, awayIds));
}

async function describeTeam(accountId) {
  const team = await loadTeam(accountId);
  return {
    ...team,
    services: team.services.map((service) => ({ ...service, state: serviceState(service) })),
    score: riskScore(team.services),
  };
}
