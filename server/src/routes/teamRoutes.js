import { Router } from 'express';
import { createAccess, removeAccess } from '../controllers/accessController.js';
import { importFolders, lookUpRepo } from '../controllers/githubController.js';
import {
  cancelHandover,
  finishNextStep,
  getHistory,
  startHandover,
} from '../controllers/handoverController.js';
import { createPerson, deletePerson, updatePerson } from '../controllers/personController.js';
import { createService, deleteService, updateService } from '../controllers/serviceController.js';
import { createSampleTeam, getImpact, getPlan, getTeam } from '../controllers/teamController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import {
  accessRules,
  handoverRules,
  historyRules,
  idRule,
  importRules,
  impactRules,
  personRules,
  planRules,
  repoLinkRules,
  serviceRules,
} from '../validators/teamValidators.js';

export const teamRoutes = Router();

// Every route below needs a logged-in user.
teamRoutes.use(requireAuth);

teamRoutes.get('/team', getTeam);
teamRoutes.post('/team/sample', createSampleTeam);
teamRoutes.get('/impact', impactRules, validate, getImpact);
teamRoutes.get('/plan', planRules, validate, getPlan);

teamRoutes.get('/github', repoLinkRules, validate, lookUpRepo);
teamRoutes.post('/github/import', importRules, validate, importFolders);

teamRoutes.post('/people', personRules, validate, createPerson);
teamRoutes.put('/people/:id', idRule, personRules, validate, updatePerson);
teamRoutes.delete('/people/:id', idRule, validate, deletePerson);

teamRoutes.post('/services', serviceRules, validate, createService);
teamRoutes.put('/services/:id', idRule, serviceRules, validate, updateService);
teamRoutes.delete('/services/:id', idRule, validate, deleteService);

teamRoutes.post('/access', accessRules, validate, createAccess);
teamRoutes.delete('/access/:id', idRule, validate, removeAccess);

teamRoutes.get('/history', historyRules, validate, getHistory);
teamRoutes.post('/handovers', handoverRules, validate, startHandover);
teamRoutes.patch('/handovers/:id/steps', idRule, validate, finishNextStep);
teamRoutes.delete('/handovers/:id', idRule, validate, cancelHandover);
