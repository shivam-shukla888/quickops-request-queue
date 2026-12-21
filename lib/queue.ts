export const skills = ["api", "ui", "data", "security"] as const;
type Skill = (typeof skills)[number];
export type Input = {
  title: string;
  priority: number;
  skill: Skill;
  effortPoints: number;
};
export type Ticket = Input & {
  id: string;
  createdAt: string;
  agentId: string | null;
  reason: "no_capacity" | "no_matching_skill" | null;
};
export type Agent = {
  id: string;
  name: string;
  skills: Skill[];
  capacityPoints: number;
};
export type Queue = { agents: Agent[]; requests: Ticket[] };

export function validate(value: unknown): Input | string {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return "Expected a request object.";
  const { title, priority, skill, effortPoints } = value as Input;
  if (
    typeof title !== "string" ||
    title.trim().length < 3 ||
    title.trim().length > 120
  )
    return "Title must contain 3–120 characters.";
  if (![1, 2, 3].includes(priority)) return "Select priority 1, 2 or 3.";
  if (!skills.includes(skill)) return "Choose API, UI, data or security.";
  if (!Number.isInteger(effortPoints) || effortPoints < 1 || effortPoints > 5)
    return "Effort must be 1–5 whole points.";
  return { title: title.trim(), priority, skill, effortPoints };
}
function byId(a: { id: string }, b: { id: string }) {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
export function order(a: Ticket, b: Ticket) {
  return (
    a.priority - b.priority ||
    Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
    byId(a, b)
  );
}
export function remaining({ agents, requests }: Queue) {
  const free: Record<string, number> = Object.fromEntries(
    agents.map((a) => [a.id, a.capacityPoints]),
  );
  for (const r of requests) if (r.agentId) free[r.agentId] -= r.effortPoints;
  return free;
}
// Mutate only the transaction's private snapshot.
export function assign(queue: Queue) {
  const free = remaining(queue);
  let assignedCount = 0;
  const unassignedIds: string[] = [];
  for (const r of queue.requests.filter((r) => !r.agentId).sort(order)) {
    const matching = queue.agents.filter((a) => a.skills.includes(r.skill));
    const best = matching
      .filter((a) => free[a.id] >= r.effortPoints)
      .sort((a, b) => free[b.id] - free[a.id] || byId(a, b))[0];
    if (best) {
      r.agentId = best.id;
      free[best.id] -= r.effortPoints;
      r.reason = null;
      assignedCount++;
    } else {
      r.reason = matching.length ? "no_capacity" : "no_matching_skill";
      unassignedIds.push(r.id);
    }
  }
  return { assignedCount, unassignedIds };
}
