import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const url = "http://127.0.0.1:3468";
const db = "test" + Date.now() + ".sqlite";
async function server(run) {
  const child = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      "3468",
    ],
    { env: { ...process.env, QUEUE_DB: db }, stdio: "inherit" },
  );
  try {
    for (let i = 0; i < 50; i++) {
      try {
        if ((await fetch(url)).ok) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    await run();
  } finally {
    child.kill();
    await new Promise((r) => child.once("exit", r));
  }
}
await server(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1360, height: 980 } });
    p.setDefaultTimeout(7000);
    await p.goto(url);
    await p.getByText("Run assignment").click();
    await p.getByText(/6 newly assigned/).waitFor();
    await p.screenshot({ path: "queue.png", fullPage: true });
    await p.setViewportSize({ width: 375, height: 812 });
    await p.screenshot({ path: "mobile.png" });
    await p.getByLabel("Filter priority").selectOption("1");
    assert.equal(await p.locator("tbody tr").count(), 3);
    await p.getByLabel("Filter priority").selectOption("0");
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    await p.getByLabel("Filter assignment").selectOption("Unassigned");
    assert.equal(await p.locator("tbody tr").count(), 3);
    await p.screenshot({ path: "unassigned.png" });
    await p.getByRole("button", { name: "New request" }).click();
    await p.locator("input").fill("Review mobile spacing");
    await p.locator("[name=skill]").selectOption("ui");
    await p.screenshot({ path: "new-request.png" });
    await p.getByText("Add request").click();
    await p.getByText(/R110 added/).waitFor();
    await p.getByText("Run assignment").click();
    await p.getByText(/1 newly assigned/).waitFor();
  } finally {
    await browser.close();
  }
});
await server(async () => {
  const api = url + "/api/queue";
  assert.equal((await (await fetch(api)).json()).requests.at(-1).agentId, "A3");
  assert.equal((await fetch(api, { method: "POST", body: "{" })).status, 400);
  assert.equal((await fetch(api, { method: "POST", body: "{}" })).status, 422);
  assert.equal(
    (await (await fetch(api, { method: "PATCH" })).json()).assignedCount,
    0,
  );
  console.log("Restart and API checks passed");
});
