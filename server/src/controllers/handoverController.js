import { HANDOVER_STEPS } from '../constants.js';
import { httpError } from '../middleware/httpError.js';
import { findStates, riskScore } from '../logic/risk.js';
import { Handover } from '../models/Handover.js';
import { LogEntry } from '../models/LogEntry.js';
import { Service } from '../models/Service.js';
import { loadTeam, toPlainHandover } from '../teamStore.js';

// GET /api/history: the latest 100 entries or, for one kind, /api/history?kind=access
export async function getHistory(req, res) {
  const filter = { account: req.userId };
  if (req.query.kind) filter.kind = req.query.kind;
  const entries = await LogEntry.find(filter).sort({ createdAt: -1 }).limit(100);
  res.json({
    entries: entries.map(({ id, kind, text, createdAt }) => ({ id, kind, text, createdAt })),
  });
}

// POST /api/handovers
export async function startHandover(req, res) {
  const team = await loadTeam(req.userId);
  const service = team.services.find((item) => item.id === req.body.service);
  const person = team.people.find((item) => item.id === req.body.person);
  if (!service || !person) throw httpError(404, 'That person or service no longer exists');
  if (service.owners.includes(person.id)) {
    throw httpError(409, `${person.name} can already run ${service.name}`);
  }

  const link = { account: req.userId, service: service.id, person: person.id };
  if (await Handover.exists(link)) throw httpError(409, 'This handover has already started');
  const handover = await Handover.create(link);
  res.status(201).json({ handover: toPlainHandover(handover) });
}

// PATCH /api/handovers/:id/steps: marks the next step as done
export async function finishNextStep(req, res) {
  const handover = await Handover.findOne({ _id: req.params.id, account: req.userId });
  if (!handover) throw httpError(404, 'Handover not found');

  const next = handover.stepsDoneAt.findIndex((date) => date === null);
  handover.stepsDoneAt.set(next, new Date());
  await handover.save();

  const isFinished = next === HANDOVER_STEPS.length - 1;
  if (isFinished) await completeHandover(handover);
  res.json({ handover: toPlainHandover(handover), isFinished });
}

// DELETE /api/handovers/:id: stops one that isn't finished
export async function cancelHandover(req, res) {
  const handover = await Handover.findOneAndDelete({ _id: req.params.id, account: req.userId });
  if (!handover) throw httpError(404, 'Handover not found');
  res.status(204).end();
}

// Only here does a backup become an owner. The history keeps the risk before and after.
async function completeHandover(handover) {
  const account = String(handover.account);
  const before = await loadTeam(account);
  await Service.updateOne(
    { _id: handover.service, account },
    { $addToSet: { owners: handover.person } },
  );
  const after = await loadTeam(account);

  const person = before.people.find((item) => item.id === String(handover.person));
  const service = before.services.find((item) => item.id === String(handover.service));
  await LogEntry.create({
    account,
    kind: 'handover',
    text: `${person.name} finished all ${HANDOVER_STEPS.length} steps and can now run ${service.name}. Risk went from ${scoreOf(before)} to ${scoreOf(after)}.`,
  });
  await handover.deleteOne();
}

function scoreOf(team) {
  return riskScore(team.services, findStates(team.services));
}
