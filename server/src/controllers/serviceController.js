import { httpError } from '../middleware/httpError.js';
import { wouldMakeCircle } from '../logic/graph.js';
import { Handover } from '../models/Handover.js';
import { Service } from '../models/Service.js';
import { loadTeam, toPlainService } from '../teamStore.js';

// POST /api/services
export async function createService(req, res) {
  await checkLinks(req);
  const service = await Service.create({ ...pickFields(req.body), account: req.userId });
  res.status(201).json({ service: toPlainService(service) });
}

// PUT /api/services/:id
export async function updateService(req, res) {
  await checkLinks(req, req.params.id);
  const service = await Service.findOneAndUpdate(
    { _id: req.params.id, account: req.userId },
    pickFields(req.body),
    { returnDocument: 'after', runValidators: true },
  );
  if (!service) throw httpError(404, 'Service not found');
  res.json({ service: toPlainService(service) });
}

// DELETE /api/services/:id
export async function deleteService(req, res) {
  const { id } = req.params;
  const service = await Service.findOneAndDelete({ _id: id, account: req.userId });
  if (!service) throw httpError(404, 'Service not found');
  await Service.updateMany({ account: req.userId }, { $pull: { dependsOn: id } });
  await Handover.deleteMany({ account: req.userId, service: id });
  res.status(204).end();
}

function pickFields({ name, importance, owners, dependsOn, safeDays }) {
  return { name, importance, owners, dependsOn, safeDays };
}

// The owners and the needed services have to exist in this account.
async function checkLinks(req, serviceId) {
  const team = await loadTeam(req.userId);
  const { owners, dependsOn } = req.body;

  if (!owners.every((id) => team.people.some((person) => person.id === id))) {
    throw httpError(400, 'One of the owners is no longer in the team');
  }
  if (!dependsOn.every((id) => team.services.some((service) => service.id === id))) {
    throw httpError(400, 'One of the needed services no longer exists');
  }
  if (serviceId && wouldMakeCircle(team.services, serviceId, dependsOn)) {
    throw httpError(400, 'These services would need each other in a circle');
  }
}
