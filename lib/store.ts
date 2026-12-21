import { DatabaseSync } from "node:sqlite";
import seed from "../seed.json";
import type { Queue } from "./queue";

import { hosted } from "./hosted";
function initial() {
  return structuredClone({
    ...seed,
    requests: seed.requests.map((r) => ({
      ...r,
      agentId: null,
      reason: null,
    })),
  }) as Queue;
}
export async function transaction<T>(operation: (queue: Queue) => T) {
  if (
    process.env.NETLIFY_DB_URL ||
    process.env.NETLIFY ||
    process.env.AWS_LAMBDA_FUNCTION_NAME
  )
    return hosted(initial, operation);
  const db = new DatabaseSync(process.env.QUEUE_DB || "queue.sqlite");
  try {
    db.exec(
      "PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY, body TEXT NOT NULL); BEGIN IMMEDIATE",
    );
    const row = db.prepare("SELECT body FROM state WHERE id=1").get();
    const queue: Queue = row ? JSON.parse(String(row.body)) : initial();
    const result = operation(queue);
    const body = JSON.stringify(queue);
    if (body !== row?.body)
      db.prepare("INSERT OR REPLACE INTO state VALUES(1,?)").run(body);
    db.exec("COMMIT");
    return result;
  } finally {
    db.close();
  }
}
