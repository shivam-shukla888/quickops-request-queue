# QuickOps India · Ops Queue

**[Open the live demo ↗](https://quickops-india-queue.netlify.app/)** · [Run locally](#run-locally) · [Architecture](#architecture) · [HTTP API](#http-api)

Ops Queue helps a coordinator decide who can take the next request. Add a request, check the team's remaining capacity, then click **Run assignment**. Anything the team can't take stays in the queue with a reason.

![Desktop queue showing six assignments, three blocked requests and each agent’s remaining capacity](queue.png)

The live demo is shared. Anyone can add requests and run assignment, so please use sample data. The screenshots show a fresh local run with the nine supplied requests.

## Mobile walkthrough

| Check capacity | Filter by Unassigned | Add a request |
| --- | --- | --- |
| <img src="mobile.png" width="245" alt="Queue and agent capacity on a phone"> | <img src="unassigned.png" width="245" alt="Requests waiting for a skill or capacity"> | <img src="new-request.png" width="245" alt="New request form with UI selected"> |

## Run locally

Use Node.js 24 and npm. SQLite is built into Node, so you don't need a database server or credentials. Node may print an experimental SQLite warning.

```sh
git clone https://github.com/shivam-shukla888/quickops-request-queue.git
cd quickops-request-queue
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000/). If you downloaded the ZIP, start with `npm ci` in the extracted folder.

### Try the first assignment

On a fresh database, click **Run assignment**. Six requests should be assigned.

| Agent | Requests | Points left |
| --- | --- | ---: |
| Anika | R102, R107 | 0 of 4 |
| Dev | R101, R104, R109 | 0 of 5 |
| Mira | R103 | 1 of 3 |

Select **Unassigned** to see why the other three stayed in the queue. Nobody has the security skill for R105. R106 and R108 each need three points, and no qualified agent has that much capacity left when the request comes up.

Run assignment again. The count of new assignments should be zero. To use Mira's last point, add a one-point UI request and run assignment once more. The live demo already went through this step with R110.

## Architecture

```mermaid
flowchart TD
    Page["Next.js server page"] -->|Initial read| Store["Queue store"]
    Page -->|Initial snapshot| UI["React dashboard"]
    UI -->|Create or assign| API["/api/queue"]
    API -->|Validate and assign| Rules["TypeScript queue rules"]
    API -->|Read or update| Store
    Seed["seed.json"] -->|First use| Store
    Store -->|Local| SQLite["SQLite"]
    Store -->|Netlify| PG["PostgreSQL"]
```

The [server page](app/page.tsx) reads the queue before rendering the [dashboard](app/Dashboard.tsx). Filters run in the browser. They only change which rows you see. **Run assignment** always considers the entire queue.

The [API handler](app/api/queue/route.ts) uses the same [store](lib/store.ts) as the page. Each successful write returns the updated snapshot, so the rows and capacity indicators update together.

## Design Notes

**Data model.** Agents and requests share one JSON snapshot. Each request stores an agent ID or an unassigned reason. A new request has neither until its first run. The server generates a UTC timestamp and consecutive IDs from R110, assuming the supplied contiguous IDs and an append-only queue.

**Assignment.** The [assignment function](lib/queue.ts) deducts existing work first. It sorts pending requests by priority (1 first), creation time and then lexical request ID. For a given request every eligible agent would spend the same effort, so choosing the most free points before assignment also leaves the most afterward. The lowest agent ID wins a tie. Existing assignments stay fixed.

**Persistence.** Local SQLite uses `BEGIN IMMEDIATE` to serialize writes to `queue.sqlite`. Set `QUEUE_DB` to use another file. The [hosted store](lib/hosted.ts) uses [PostgreSQL](netlify/database/migrations/20261221093000_queue.sql) with a revision check. If another update wins, it retries against the latest snapshot. Both stores skip unchanged writes. Local and hosted data are independent.

**Tradeoff.** A single snapshot keeps capacity checks and writes together, but every change rewrites the whole queue. For a larger workload, I would move requests into indexed rows and paginate the list.

## HTTP API

All methods use [`/api/queue`](https://quickops-india-queue.netlify.app/api/queue). Successful responses include `agents` and `requests`. Each request has nullable `agentId` and `reason` fields.

| Method | Result |
| --- | --- |
| GET | Returns the current queue. |
| POST | Creates a request and returns HTTP 201 with its generated `id`. |
| PATCH | Runs assignment without a request body and returns `assignedCount` and `unassignedIds`. |

Example POST body (`application/json`)

```json
{
  "title": "Review mobile spacing",
  "priority": 2,
  "skill": "ui",
  "effortPoints": 1
}
```

Titles must contain 3–120 characters after trimming. Priority must be 1, 2 or 3. Effort must be an integer from 1 to 5. Accepted skills are `api`, `ui`, `data` and `security`. The server ignores extra fields.

Malformed JSON returns 400, invalid fields return 422 and storage errors return 500. Each error response includes an `error` message. Assignment failures use `no_matching_skill` or `no_capacity` on the request itself.

## Tests

Run `npm test` for the [seven automated tests](tests/queue.test.mjs). They cover validation, ordering, skills, capacity, tie-breaking and repeated runs.

For the [browser smoke test](smoke.mjs), install Microsoft Edge and leave port 3468 free.

```sh
npm run build
node smoke.mjs
```

The test starts its own server, checks the mobile filters and form, restarts the server and verifies persistence and API errors. It writes a separate timestamped SQLite file and refreshes all four screenshots. To serve the production build yourself, run `npm start`.

## Submission notes

The initial implementation and review spanned about 124 minutes, including pauses. Documentation and screenshot updates followed. OpenAI Codex generated the implementation, tests and documentation and ran the deployment and checks.

No known required feature is incomplete. The public demo retains visitor changes and has no reset button.
