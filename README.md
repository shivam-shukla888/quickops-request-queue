# QuickOps India · Ops Queue

A coordinator can add work, filter the queue and assign all pending requests in one run. Built with Next.js App Router, React, TypeScript and Node’s built-in SQLite driver.

## Run locally

Use Node.js 24 (tested with 24.14.0) and npm. From the extracted folder run

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Node may print an experimental SQLite warning. No database setup or credentials are needed.

Run `npm test` for the rule and validation tests. For a production build run `npm run build`, then `npm start`. An optional browser check, `node smoke.mjs`, requires a production build, Microsoft Edge and free port 3468. It writes a separate timestamped test database and refreshes queue.png and mobile.png.

## Try the seed

Click **Run assignment** with the original nine requests. Anika gets R102 and R107, Dev gets R101, R104 and R109, and Mira gets R103. R105 needs security, which nobody has. R106 and R108 each need three points and no qualified agent has enough left when they come up. A second run assigns zero. Add a one-point UI request and run again to use Mira’s last point.

[Mobile screenshot](mobile.png)

![Queue after the first run](queue.png)

## HTTP API

All methods use `/api/queue` and return JSON. Successful responses include agents and requests. Each request includes nullable agentId and reason.

- GET returns the current state.
- POST creates a request and returns 201 with its id and the updated state. Send application/json, for example `{"title":"Fix navigation","priority":2,"skill":"ui","effortPoints":1}`. Titles are trimmed to check the 3–120 character limit. Priority must be 1, 2 or 3. Effort is an integer from 1 through 5. Skills are api, ui, data and security. Extra fields are ignored. Malformed JSON returns 400 and invalid fields return 422.
- PATCH takes no body and runs assignment across the entire queue, regardless of UI filters. It adds assignedCount and unassignedIds to the response.

Errors include an error message. Storage failures return 500.

## Design Notes

The first page load or API call copies seed.json into a single JSON row in queue.sqlite. Set QUEUE_DB to choose another file. A SQLite BEGIN IMMEDIATE transaction serializes the read, change and write so two coordinators cannot spend the same capacity. The server generates UTC timestamps and consecutive IDs starting at R110. This assumes the supplied contiguous IDs and an append-only queue.

Both assignment and the capacity display subtract all existing work first. Pending requests are sorted by numeric priority, timestamp and lexical ID. Among skilled agents with enough space, the largest free balance also gives the largest balance after subtracting the same effort. Lower lexical agent ID breaks ties. A null reason on an unassigned request means it awaits a run. Failed requests are reconsidered and receive no_matching_skill or no_capacity. Existing assignments stay fixed. Unchanged snapshots skip the write.

For a larger queue I would move requests into indexed rows and paginate the list. The current snapshot keeps the small dataset simple but reads the entire queue even for one addition.


## Live demo

[Open the queue](https://quickops-india-queue.netlify.app/). The public demo uses Netlify Database (PostgreSQL). Each write checks the snapshot revision and retries if another coordinator saved first. The migration is in netlify/database/migrations.

The demo is shared. Testing added R110 and used Mira’s last point. Visitors can add more work or run assignment, so the counts can change. Use sample data only. For a reproducible first run, start locally from a fresh extraction. Local SQLite and hosted data are independent.

## Delivery

The session covered about 30 minutes of elapsed time from initial setup through the submission review, including pauses. This is not a measure of independent candidate work. OpenAI Codex generated the implementation, tests and documentation and ran the deployment and checks.

No known required feature is incomplete. The main limitation is that the shared demo retains visitor changes. There is no reset button.
