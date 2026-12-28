import { findWhoKnowsWhat, parseRepoLink } from '../github.js';
import { httpError } from '../middleware/httpError.js';
import { Person } from '../models/Person.js';
import { Service } from '../models/Service.js';

// GET /api/github?link=https://github.com/owner/repo
export async function lookUpRepo(req, res) {
  const repo = parseRepoLink(req.query.link);
  if (!repo) throw httpError(400, 'Paste a link like https://github.com/owner/repo');
  res.json(await findWhoKnowsWhat(repo));
}

// POST /api/github/import: saves only the folders and people that the user ticked.
export async function importFolders(req, res) {
  const account = req.userId;

  for (const { name, people } of req.body.services) {
    const owners = [];
    for (const personName of people) {
      // Upsert: use the person if they are already in the team, otherwise add them.
      const person = await Person.findOneAndUpdate(
        { account, name: personName },
        {},
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
      );
      owners.push(person.id);
    }
    await Service.findOneAndUpdate(
      { account, name },
      { $addToSet: { owners: { $each: owners } } },
      { upsert: true, setDefaultsOnInsert: true },
    );
  }
  res.status(201).json({ added: req.body.services.length });
}
