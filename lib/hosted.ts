import { getDatabase } from "@netlify/database";
import type { Queue } from "./queue";

// Retry from a fresh snapshot if another coordinator saved first.
export async function hosted<T>(
  initial: () => Queue,
  operation: (queue: Queue) => T,
) {
  const { sql } = getDatabase();
  for (let attempt = 0; attempt < 8; attempt++) {
    const [row] = await sql<{
      body: string | null;
      revision: string;
    }>`SELECT body,revision FROM queue_state WHERE id=1`;
    const queue: Queue = row.body ? JSON.parse(row.body) : initial();
    const result = operation(queue);
    const body = JSON.stringify(queue);
    if (body === row.body) return result;
    const saved =
      await sql`UPDATE queue_state SET body=${body}, revision=revision+1 WHERE id=1 AND revision=${row.revision} RETURNING id`;
    if (saved.length) return result;
  }
  throw Error("Queue busy");
}
