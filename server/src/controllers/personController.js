import { httpError } from '../middleware/httpError.js';
import { Access } from '../models/Access.js';
import { Handover } from '../models/Handover.js';
import { Person } from '../models/Person.js';
import { Service } from '../models/Service.js';
import { toPlainPerson } from '../teamStore.js';

// `account` always comes from the log-in token, never from the request body,
// and every query includes it, so one account can't reach another one's data.

// POST /api/people
export async function createPerson(req, res) {
  const { name, role } = req.body;
  const person = await Person.create({ account: req.userId, name, role });
  res.status(201).json({ person: toPlainPerson(person) });
}

// PUT /api/people/:id
export async function updatePerson(req, res) {
  const { name, role } = req.body;
  const person = await Person.findOneAndUpdate(
    { _id: req.params.id, account: req.userId },
    { name, role },
    { returnDocument: 'after', runValidators: true },
  );
  if (!person) throw httpError(404, 'Person not found');
  res.json({ person: toPlainPerson(person) });
}

// DELETE /api/people/:id
export async function deletePerson(req, res) {
  const { id } = req.params;
  // Deleting someone must not hide access that is still open.
  const openAccess = await Access.countDocuments({ account: req.userId, person: id });
  if (openAccess > 0) {
    throw httpError(409, `Mark their access as removed first (${openAccess} left)`);
  }

  const person = await Person.findOneAndDelete({ _id: id, account: req.userId });
  if (!person) throw httpError(404, 'Person not found');

  // MongoDB has no ON DELETE CASCADE, so clean up what pointed to this person.
  await Service.updateMany({ account: req.userId }, { $pull: { owners: id } });
  await Handover.deleteMany({ account: req.userId, person: id });
  res.status(204).end();
}
