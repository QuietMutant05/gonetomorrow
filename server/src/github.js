import { httpError } from './middleware/httpError.js';

// Reads the public history of a repo and suggests who knows which folder.
// Nothing here is saved, and only names are passed on, never emails.

const MAX_FOLDERS = 12;
const MAX_PEOPLE_PER_FOLDER = 3;

// Accepts "https://github.com/expressjs/express" and the short form "expressjs/express".
// Only these two parts are ever used, so a link can't make the server call any other site.
export function parseRepoLink(text) {
  const match = text
    .trim()
    .match(/^(?:https?:\/\/(?:www\.)?github\.com\/)?([\w-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/i);
  return match ? { owner: match[1], repo: match[2] } : null;
}

export async function findWhoKnowsWhat({ owner, repo }) {
  const base = `https://api.github.com/repos/${owner}/${repo}`;
  const files = await fetchJson(`${base}/contents`);
  const folders = files
    .filter((file) => file.type === 'dir' && !file.name.startsWith('.'))
    .map((file) => file.name);

  // One request for each folder: its latest 100 commits. GitHub allows 60 requests an hour
  // without a log-in, so a big repo takes 13 of them.
  const results = await Promise.all(
    folders.slice(0, MAX_FOLDERS).map(async (folder) => {
      const path = encodeURIComponent(folder);
      const commits = await fetchJson(`${base}/commits?path=${path}&per_page=100`);
      return { folder, people: mostActivePeople(commits) };
    }),
  );
  return {
    repo: `${owner}/${repo}`,
    folders: results.filter((result) => result.people.length > 0),
    skippedFolders: Math.max(0, folders.length - MAX_FOLDERS),
  };
}

// The people with the most commits, like GROUP BY author ORDER BY COUNT(*) DESC LIMIT 3.
export function mostActivePeople(commits) {
  const counts = new Map();
  for (const { author, commit } of commits) {
    // `author` is the GitHub account. It is empty when the commit's email has no account.
    const name = author?.login ?? commit.author?.name;
    const isBot = author?.type === 'Bot' || name?.endsWith('[bot]');
    if (!name || isBot) continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_PEOPLE_PER_FOLDER)
    .map(([name]) => name);
}

async function fetchJson(url) {
  let response;
  try {
    response = await fetch(url, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'gonetomorrow-app' },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw httpError(502, 'GitHub could not be reached. Try again in a moment.');
  }

  if (response.status === 404) throw httpError(404, 'That repo was not found, or it is private');
  if (response.status === 403 || response.status === 429) {
    throw httpError(429, 'GitHub’s hourly limit is used up. Try again in an hour.');
  }
  if (!response.ok) throw httpError(502, 'GitHub gave an unexpected answer. Try again later.');
  return response.json();
}
