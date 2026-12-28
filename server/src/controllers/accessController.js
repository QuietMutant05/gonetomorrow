import { httpError } from '../middleware/httpError.js';
import { Access } from '../models/Access.js';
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

// DELETE /api/access/:id
export async function deleteAccess(req, res) {
  const access = await Access.findOneAndDelete({ _id: req.params.id, account: req.userId });
  if (!access) throw httpError(404, 'Access not found');
  res.status(204).end();
}
