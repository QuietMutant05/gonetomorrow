# GoneTomorrow

**Click a teammate and see what breaks if they left tomorrow.** Then get the shortest plan to fix it.

![Meera leaves, trouble spreads across the map, and one finished handover lowers the risk](docs/demo.gif)

## The problem

In most small teams there is one person who knows how the servers work. Nobody notices until that person resigns, or goes on holiday the week something fails. By then the knowledge is gone, and their admin access is often still there.

Frigga says it well on its [About page](https://www.frigga.cloud/about): "Infrastructure should not depend on one person, one tool, or one undocumented decision." GoneTomorrow shows where it does, and what to do about it.

Tools such as CodeScene already look at this risk through code history. This app starts from the services a team runs, and adds what they need from each other, who has access to what, and a plan.

## Features

- **Who leaves tomorrow?** Press one or more people. The services that nobody else can run turn red, with the handovers to do and the access to remove.
- **Domino effect.** Services need each other, so the trouble spreads along the map, one step at a time.
- **For good or on holiday.** Each service has a number of days it can run by itself. A two-week holiday can be fine for one service and a problem for another.
- **Risk score.** From 0 to 100: the share of the team's work that isn't safe, with important services counting more.
- **The smartest fix.** The fewest handovers after which no single person leaving can stop what you protect, with who should learn what and why.
- **Handovers you can prove.** A backup counts only after four steps, from reading how it works to fixing a practice failure alone.
- **A history.** Every finished handover and every removed access is written down with its date, and entries are never changed. A person can't be deleted while their access is still open.
- **From GitHub.** Paste a public repo to see who has worked in which folder. Only names are shown, and nothing is saved unless you tick it.
- **Accounts.** Each account has its own team, and nobody else can see it.

| Today, with the plan                                                   | Someone leaves                                              |
| ---------------------------------------------------------------------- | ----------------------------------------------------------- |
| ![The map today and the two handovers to do](docs/screenshots/map.png) | ![The map after Meera leaves](docs/screenshots/leaving.png) |

| A handover                                                               | Who knows which folder (made-up example)                         |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| ![A handover with two of four steps done](docs/screenshots/handover.png) | ![Suggested people for each folder](docs/screenshots/github.png) |

## Technologies

| Part       | Used                                                                   |
| ---------- | ---------------------------------------------------------------------- |
| Database   | MongoDB, with Mongoose for schemas                                     |
| API        | Node.js, Express 5, express-validator, JSON Web Tokens, bcrypt, Helmet |
| Frontend   | React 19, React Router, Vite, plain CSS and SVG                        |
| Tests      | Vitest, Supertest, React Testing Library, GitHub Actions               |
| Running it | Docker Compose, or Node.js and MongoDB on your own computer            |

## Try it in two minutes

With [Docker](https://docs.docker.com/get-started/get-docker/):

```bash
git clone https://github.com/QuietMutant05/gonetomorrow.git
cd gonetomorrow
docker compose up --build
```

Open http://localhost:4000, create an account with any email, and press **Load the sample team**. The sample people are made up.

## Setup without Docker

You need [Node.js](https://nodejs.org) 22.12 or newer, and MongoDB: either [installed on your computer](https://www.mongodb.com/docs/manual/installation/) or a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register).

```bash
git clone https://github.com/QuietMutant05/gonetomorrow.git
cd gonetomorrow
npm install      # one install covers the server and the client
npm run setup    # makes server/.env with a new random secret
```

For Atlas, also open `server/.env` and replace `MONGODB_URI` with your connection string, with `gonetomorrow` after the last slash as the database name.

## Running it

```bash
npm run dev      # the page on http://localhost:5173, the API on port 4000
npm test         # needs MongoDB running
npm run lint
```

`npm run build` and then `npm start` runs it as one server on http://localhost:4000, the way Docker does.

## Architecture

```mermaid
flowchart LR
  A["React app"] -- "JSON over /api<br/>+ log-in token" --> B["Express routes"]
  B --> C["requireAuth<br/>who is asking?"]
  C --> D["validate<br/>is the input right?"]
  D --> E["controllers"]
  E <-- "teamStore" --> F[("MongoDB")]
  E --> G["logic/<br/>risk, domino effect, plan"]
  E -- "public repos only" --> H["GitHub API"]
```

The rules of the app live in `server/src/logic`, as plain functions that know nothing about the database or the web. A controller loads the team, hands it to one of these functions and sends back the answer. That keeps the part that matters most easy to test.

```
server/src/
  logic/           the rules: risk.js, graph.js, impact.js, backup.js, plan.js
  models/          the shape of the data in MongoDB
  routes/          which address runs which functions
  validators/      the rules for each request
  middleware/      log-in check, validation result, log-in limit, error handler
  controllers/     the work each route does
  teamStore.js     loads a whole team as plain objects
  github.js        reads the history of a public repo
client/src/
  pages/           one file for each screen
  components/      the map, the panels and the form fields
  utils/           where each service goes on the map, names
  api.js           every call to the API
  AuthContext.jsx  who is logged in
  useTeam.js       loads the team and reloads it after a change
```

### Data

```mermaid
erDiagram
  USER ||--o{ PERSON : "has a team of"
  USER ||--o{ SERVICE : has
  USER ||--o{ LOGENTRY : "keeps a history of"
  PERSON }o--o{ SERVICE : "can run"
  SERVICE }o--o{ SERVICE : needs
  PERSON ||--o{ ACCESS : "can get into"
  PERSON ||--o{ HANDOVER : learns
  SERVICE ||--o{ HANDOVER : "is taught in"
```

### How the main ideas work

- **State of a service.** Nobody left is `down`, one person is `thin`, two or more is `safe`. During a holiday, a service that can run by itself long enough `waits`.
- **Domino effect.** A breadth-first search starts at every service that is `down` and follows the "needs" links. Whatever it reaches is `hit`.
- **Risk score.** Low, Medium and High count 1, 2 and 3 points. The score is the points of all services that aren't `safe`, divided by all points.
- **Fewest handovers.** The plan takes the services you protect and everything they need, and adds a second person to each one that has fewer than two. No plan can be shorter, because one handover gives one person to one service, and each of these needs its own. A test checks this against 125 small teams by trying every possible plan.
- **Who should learn it.** First someone who already runs a connected service, then whoever runs the fewest. Someone who is already learning it always comes first.

### API

All addresses start with `/api`, and all but the first two need the header `Authorization: Bearer <token>`.

| Method            | Address                         | What it does                                                            |
| ----------------- | ------------------------------- | ----------------------------------------------------------------------- |
| POST              | `/auth/register`, `/auth/login` | Return a token                                                          |
| GET               | `/auth/me`                      | The logged-in user                                                      |
| GET               | `/team`                         | People, services with their state, access, handovers and the risk score |
| POST              | `/team/sample`                  | Fill an empty team with made-up people                                  |
| GET               | `/impact?away=<ids>&days=14`    | What happens without these people. Leave out `days` for good            |
| GET               | `/plan?protect=High`            | The fewest handovers                                                    |
| POST, PUT, DELETE | `/people`, `/people/:id`        | Change the people                                                       |
| POST, PUT, DELETE | `/services`, `/services/:id`    | Change the services                                                     |
| POST, DELETE      | `/access`, `/access/:id`        | Add access, or record that it was removed                               |
| POST, DELETE      | `/handovers`, `/handovers/:id`  | Start or stop a handover                                                |
| PATCH             | `/handovers/:id/steps`          | Finish the next step                                                    |
| GET               | `/history`                      | Finished handovers and removed access                                   |
| GET               | `/github?link=<repo>`           | Who worked in which folder                                              |
| POST              | `/github/import`                | Save the ticked folders and people                                      |

Errors look like `{ "message": "...", "fieldErrors": { "name": "Name is required" } }`, with status 400, 401, 404, 409, 429, 500 or 502.

## Testing

There are 65 tests for the server and 13 for the client. GitHub Actions runs them on every push, with the linter and the production build.

- **Rules:** states, domino effect, holidays, risk score, backup choice and the plan, without a database.
- **API, against a real MongoDB:** every route, bad input, expired and forged tokens, and that one account can't read or change another one's team.
- **GitHub:** with made-up answers in place of the real API, including a missing repo, the hourly limit and no connection.
- **Client:** the map layout, and pressing people, holidays, the plan and starting a handover.

The main workflows were also run in a browser, on desktop and phone sizes, both in development and in the Docker image.

## AI development experience

<!--
TO WRITE BEFORE SUBMITTING, from your own use of Code0. Then delete this comment.
Frigga asks for:
  - AI development experience: explain how you used Code0.
  - 3 to 5 specific tasks where you used Code0 during development. For each one:
    how it helped, what you independently verified, and the final outcome.
-->

> **To be written.** How I used Code0:

### Task 1

- **What I asked Code0:**
- **How it helped:**
- **What I verified myself:**
- **Final outcome:**

### Task 2

- **What I asked Code0:**
- **How it helped:**
- **What I verified myself:**
- **Final outcome:**

### Task 3

- **What I asked Code0:**
- **How it helped:**
- **What I verified myself:**
- **Final outcome:**

## Known limitations

- **It records access, it doesn't change it.** Someone still has to remove the account in AWS or GitHub.
- **It believes what you type.** A person ticked as an owner on the service form counts at once. Only backups added through a handover have to finish the steps.
- **Commits don't prove knowledge.** The GitHub page only makes suggestions. It reads the top folders and the latest 100 commits in each, and GitHub allows 60 requests an hour without a log-in, and one lookup takes up to 13.
- **Two saves at the same moment** can still make two services need each other in a circle. The map copes with it, but the form refuses it only one save at a time.
- **Two people at the same moment.** If two people press the last step of a handover at the same instant, the history can get the entry twice.
- **No transactions.** Deleting a person changes several collections one after another. If the server stopped halfway, some links could be left behind.
- **One log-in per team.** There are no roles, and no way to invite others to the same team.
- **The log-in token** is kept in the browser's `localStorage` for seven days. An `httpOnly` cookie would protect it better against injected scripts. There is no password reset.
- **Big teams.** The map is made for up to a few dozen services.
