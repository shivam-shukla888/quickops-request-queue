import { assign, validate, type Queue } from "../../../lib/queue";
import { transaction } from "../../../lib/store";
export const dynamic = "force-dynamic";

async function respond(change?: (q: Queue) => object, status = 200) {
  try {
    return Response.json(await transaction((q) => ({ ...q, ...change?.(q) })), {
      status,
    });
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "Could not access the queue. Try again." },
      { status: 500 },
    );
  }
}
export function GET() {
  return respond();
}
export async function POST(req: Request) {
  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Malformed JSON." }, { status: 400 });
  }
  const input = validate(body);
  if (typeof input === "string")
    return Response.json({ error: input }, { status: 422 });
  return respond((q) => {
    const id = "R" + (101 + q.requests.length);
    q.requests.push({
      ...input,
      id,
      createdAt: new Date().toISOString(),
      agentId: null,
      reason: null,
    });
    return { id };
  }, 201);
}
export function PATCH() {
  return respond(assign);
}
