"use client";
import { useRef, useState } from "react";
import {
  Inbox,
  Braces,
  PanelsTopLeft,
  Database,
  ShieldCheck,
  Plus,
  Workflow,
  X,
  ListFilter,
  CheckCircle2,
  Clock3,
  CircleAlert,
} from "lucide-react";
import {
  skills,
  order,
  remaining,
  validate,
  type Queue,
  type Ticket,
} from "../lib/queue";

import Portrait from "./Portrait";
const icons = {
  api: Braces,
  ui: PanelsTopLeft,
  data: Database,
  security: ShieldCheck,
};
const labels = { api: "API", ui: "UI", security: "Security", data: "Data" };
const priorities = ["All priorities", "High", "Medium", "Low"];
function status(r: Ticket) {
  if (r.reason === "no_capacity") return "No capacity";
  if (r.reason === "no_matching_skill") return "No matching skill";
  return "Awaiting run";
}
export default function Dashboard({ initial }: { initial: Queue }) {
  const [queue, setQueue] = useState(initial);
  const [priority, setPriority] = useState("0");
  const [filter, setFilter] = useState("All assignments");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  async function load(method = "GET", body?: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/queue", {
        method,
        body,
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error);
      setQueue(data);
      if (method === "PATCH") {
        const blocked = data.requests.filter(
          (r: Ticket) => r.reason === "no_capacity",
        ).length;
        setMessage(
          data.assignedCount +
            " newly assigned · " +
            blocked +
            " without capacity · " +
            (data.unassignedIds.length - blocked) +
            " without a matching skill",
        );
      }
      if (method === "POST") {
        dialog.current?.close();
        setPriority("0");
        setFilter("All assignments");
        setMessage(data.id + " added to the queue.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load queue.");
    } finally {
      setBusy(false);
    }
  }
  const free = remaining(queue);
  const assigned = queue.requests.filter((r) => r.agentId).length;
  const rows = queue.requests
    .filter(
      (r) =>
        (priority === "0" || r.priority === Number(priority)) &&
        (filter === "All assignments" ||
          (filter === "Assigned") === Boolean(r.agentId)),
    )
    .sort(order);
  return (
    <>
      <main>
        <section>
          <div>
            <h1>Ops queue</h1>
            <small>
              {queue.requests.length} requests &nbsp; / &nbsp; {assigned}{" "}
              assigned &nbsp; / &nbsp; {queue.requests.length - assigned}{" "}
              unassigned
            </small>
          </div>
          <aside>
            <button
              disabled={busy}
              onClick={() => {
                dialog.current?.querySelector("form")?.reset();
                setError("");
                dialog.current?.showModal();
              }}
            >
              <Plus />
              New request
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => load("PATCH")}
            >
              <Workflow />
              {busy ? "Working…" : "Run assignment"}
            </button>
          </aside>
        </section>
        <article>
          {queue.agents.map((a) => (
            <div key={a.id}>
              <Portrait id={a.id} />
              <div>
                <strong>{a.name}</strong>
                <small>{a.skills.map((s) => labels[s]).join(" · ")}</small>
              </div>
              <footer>
                {free[a.id]} / {a.capacityPoints} pts free
                <div>
                  {Array.from({ length: a.capacityPoints }, (_, j) => (
                    <em key={j} className={j < free[a.id] ? "available" : ""} />
                  ))}
                </div>
              </footer>
            </div>
          ))}
        </article>
        {message && (
          <p role="status">
            <CheckCircle2 />
            {message}
          </p>
        )}
        {error && !dialog.current?.open && <p role="alert">{error}</p>}
        <div className="panel">
          <section>
            <h2>
              <Inbox /> Requests <small>{rows.length}</small>
            </h2>
            <aside>
              <ListFilter />
              <select
                aria-label="Filter priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                {priorities.map((p, i) => (
                  <option key={p} value={i}>
                    {p}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter assignment"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {["All assignments", "Assigned", "Unassigned"].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </aside>
          </section>
          <table>
            <thead>
              <tr>
                {["Request", "Priority", "Skill", "Effort", "Assignment"].map(
                  (h) => (
                    <th key={h}>{h}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const SkillIcon = icons[r.skill];
                const agent = queue.agents.find((a) => a.id === r.agentId);
                return (
                  <tr key={r.id}>
                    <td>
                      <code>{r.id}</code>
                      {r.title}
                    </td>
                    <td>
                      <span className={"tag p" + r.priority}>
                        <span className="signal">
                          {Array.from({ length: 4 - r.priority }, (_, i) => (
                            <i key={i} />
                          ))}
                        </span>{" "}
                        P{r.priority} · {priorities[r.priority]}
                      </span>
                    </td>
                    <td>
                      <span className="skill">
                        <SkillIcon />
                        {labels[r.skill]}
                      </span>
                    </td>
                    <td>
                      {r.effortPoints} pt{r.effortPoints !== 1 && "s"}
                    </td>
                    <td>
                      {agent ? (
                        <strong className="success">
                          <Portrait id={agent.id} />
                          {agent.name}
                        </strong>
                      ) : (
                        <strong className={r.reason ? "blocked" : "waiting"}>
                          {r.reason ? <CircleAlert /> : <Clock3 />}
                          {status(r)}
                        </strong>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && <center>No requests match these filters.</center>}
        </div>
      </main>
      <dialog
        ref={dialog}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => setError("")}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const input = validate({
              title: f.get("title"),
              skill: f.get("skill"),
              priority: Number(f.get("priority")),
              effortPoints: Number(f.get("effort")),
            });
            if (typeof input === "string") return setError(input);
            void load("POST", JSON.stringify(input));
          }}
        >
          <section>
            <h2>New request</h2>
            <button
              type="button"
              aria-label="Close"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </section>
          <label>
            Title
            <input
              name="title"
              required
              minLength={3}
              maxLength={120}
              placeholder="What needs attention?"
            />
          </label>
          <label>
            Priority
            <select name="priority">
              {priorities.slice(1).map((p, i) => (
                <option key={p} value={i + 1}>
                  P{i + 1} · {p}
                </option>
              ))}
            </select>
          </label>
          <label>
            Skill
            <select name="skill">
              {skills.map((s) => (
                <option key={s} value={s}>
                  {labels[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Effort points
            <select name="effort">
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "Adding…" : "Add request"}
          </button>
        </form>
      </dialog>
    </>
  );
}
