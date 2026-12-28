import { httpError } from '../middleware/httpError.js';
import { Access } from '../models/Access.js';
import { LogEntry } from '../models/LogEntry.js';
import { Person } from '../models/Person.js';
import { toPlainAccess } from '../teamStore.js';

// POST /api/access
export async function createAccess(req, res) {
  const { person, system, level } = req.body;
  if (!(await Person.exists({ _id: person, account: req.userId }))) {
    throw httpError(404, 'Person not found');
  }
  const access = await Access.create({ account: req.userId, person, system, level });
  res.status(201).json({ access: toPlainAccess(access) });
}

// DELETE /api/access/:id: takes it off the list and keeps a note of it in the history.
// It can't change the real system. The user does that, and records it here.
export async function removeAccess(req, res) {
  const access = await Access.findOneAndDelete({
    _id: req.params.id,
    account: req.userId,
  }).populate('person');
  if (!access) throw httpError(404, 'Access not found');

  await LogEntry.create({
    account: req.userId,
    kind: 'access',
    text: `${access.level} access to ${access.system} was removed from ${access.person.name}.`,
  });
  res.status(204).end();
}
