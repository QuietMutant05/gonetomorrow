import { httpError } from '../middleware/httpError.js';
import { findImpact } from '../logic/impact.js';
import { findPlan } from '../logic/plan.js';
import { findStates, riskScore } from '../logic/risk.js';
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

// GET /api/impact?away=id1,id2 or, for a holiday, /api/impact?away=id1&days=14
export async function getImpact(req, res) {
  const team = await loadTeam(req.userId);
  const awayIds = req.query.away.split(',');
  const everyoneExists = awayIds.every((id) => team.people.some((person) => person.id === id));
  if (!everyoneExists) throw httpError(404, 'Person not found');
  const days = req.query.days ? Number(req.query.days) : undefined;
  res.json(findImpact(team, awayIds, days));
}

// GET /api/plan?protect=High
export async function getPlan(req, res) {
  res.json(findPlan(await loadTeam(req.userId), req.query.protect));
}

async function describeTeam(accountId) {
  const team = await loadTeam(accountId);
  const states = findStates(team.services);
  return {
    ...team,
    services: team.services.map((service, index) => ({ ...service, ...states[index] })),
    score: riskScore(team.services, states),
  };
}
