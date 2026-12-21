import test from "node:test";
import assert from "node:assert/strict";
import seed from "../seed.json" with { type: "json" };
import { assign, validate } from "../lib/queue.ts";

test("seed respects skills, capacity and priority and stays fixed on rerun", () => {
  const q = structuredClone(seed);
  assert.deepEqual(assign(q), {
    assignedCount: 6,
    unassignedIds: ["R105", "R106", "R108"],
  });
  assert.deepEqual(
    q.requests.map((r) => r.agentId ?? r.reason),
    [
      "A2",
      "A1",
      "A3",
      "A2",
      "no_matching_skill",
      "no_capacity",
      "A1",
      "no_capacity",
      "A2",
    ],
  );
  const snapshot = structuredClone(q);
  assert.equal(assign(q).assignedCount, 0);
  assert.deepEqual(q, snapshot);
});
test("existing work counts even if lower priority; lowest agent ID wins equal space", () => {
  const ticket = seed.requests[0];
  const q = {
    agents: seed.agents.slice().reverse(),
    requests: [
      { ...ticket },
      { ...ticket, id: "old", agentId: "A2", priority: 3, effortPoints: 1 },
    ],
  };
  assign(q);
  assert.equal(q.requests[0].agentId, "A1");
  assert.equal(q.requests[1].agentId, "A2");
});
test("oldest first, then lexical request ID for simultaneous arrivals", () => {
  const t = seed.requests[0];
  const q = {
    agents: [seed.agents[0]],
    requests: [
      { ...t, id: "A", createdAt: "2026-11-10T09:00:01Z" },
      { ...t, id: "C" },
      { ...t, id: "B" },
    ],
  };
  assert.deepEqual(assign(q).unassignedIds, ["C", "A"]);
  assert.equal(q.requests[2].agentId, "A1");
});
test("validation trims titles, drops server fields and rejects malformed values", () => {
  const valid = {
    title: "abc",
    priority: 3,
    skill: "security",
    effortPoints: 5,
  };
  assert.deepEqual(validate({ ...valid, title: " abc ", id: "spoof" }), valid);
  for (const bad of [
    null,
    [],
    {},
    ...[
      { title: " ab " },
      { title: "a".repeat(121) },
      { skill: "ops" },
      { priority: "1" },
      { priority: 4 },
      { effortPoints: 0 },
      { effortPoints: 6 },
      { effortPoints: 1.5 },
    ].map((x) => ({ ...valid, ...x })),
  ])
    assert.equal(typeof validate(bad), "string");
});
test("a later P1 gets the last available points before an older P3", () => {
  const t = seed.requests[0];
  const q = {
    agents: [seed.agents[0]],
    requests: [
      { ...t, priority: 3 },
      { ...t, id: "later", createdAt: "2026-11-11T09:00:00Z" },
    ],
  };
  assert.deepEqual(assign(q), { assignedCount: 1, unassignedIds: [t.id] });
  assert.equal(q.requests[0].reason, "no_capacity");
  assert.equal(q.requests[1].agentId, "A1");
});

test("new work uses remaining capacity without moving earlier assignments", () => {
  const q = structuredClone(seed);
  assign(q);
  const before = structuredClone(q.requests);
  q.requests.push({
    ...seed.requests[1],
    id: "R110",
    priority: 1,
    effortPoints: 1,
  });
  assert.deepEqual(assign(q), {
    assignedCount: 1,
    unassignedIds: ["R105", "R106", "R108"],
  });
  assert.deepEqual(q.requests.slice(0, 9), before);
  assert.equal(q.requests.at(-1).agentId, "A3");
});

test("a matching agent with zero points still counts as a skill match", () => {
  const q = {
    agents: [{ ...seed.agents[0], capacityPoints: 0 }],
    requests: [{ ...seed.requests[0] }, { ...seed.requests[4] }],
  };
  assign(q);
  assert.deepEqual(
    q.requests.map((r) => r.reason),
    ["no_capacity", "no_matching_skill"],
  );
});
