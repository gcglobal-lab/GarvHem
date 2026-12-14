import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { ADMIN, PASSWORD } from "./env";
import { fillLogin, idOf, ORIGIN, signIn, sql, watchErrors } from "./helpers";

test.describe.configure({ mode: "serial" });

const CLIENT = "owner@northwind.example";
const REAL_NAMES = /Abhishek|Yuvraj|Pushpendra/;
let base = "";

const menu = async (page: Page, node: RegExp | string, item: string) => {
  await page.getByRole("button", { name: node }).first().click();
  await page.getByRole("menuitem", { name: item }).click();
};

async function attach(page: Page, client: string, person: string) {
  await menu(page, new RegExp(`${person}.*, without a client`), `Attach to ${client}`);
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Role").fill("Developer");
  await dialog.getByRole("button", { name: "Attach" }).click();
  await expect(dialog).toBeHidden();
}

test("admin creates clients, hands out logins and attaches employees", async ({ page, context, browser }) => {
  const errors = watchErrors(page);
  await signIn(context, ADMIN);
  await page.goto("/portal");
  await page.getByRole("button", { name: "Add client" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Client name").fill("Northwind");
  await form.getByLabel("Project name").fill("Store rebuild");
  await form.getByLabel("Contact person").fill("Nora West");
  await form.getByLabel("Login email").fill(CLIENT);
  await form.getByLabel("Contract type").selectOption({ label: "Full time" });
  await form.getByRole("button", { name: "Create client and login" }).click();
  const details = page.getByRole("dialog", { name: "Login details" });
  await expect(details.getByText("Full time")).toBeVisible();
  const temporary = (await details.getByTestId("temporary-password").textContent())!.trim();
  await details.getByRole("button", { name: "Done" }).click();

  await page.getByRole("button", { name: "Add client" }).click();
  await form.getByLabel("Client name").fill("Bluebird");
  await form.getByLabel("Project name").fill("Monthly books");
  await form.getByLabel("Contact person").fill("Ben Blue");
  await form.getByLabel("Login email").fill("ben@bluebird.example");
  await form.getByRole("button", { name: "Create client and login" }).click();
  await details.getByRole("button", { name: "Done" }).click();

  await attach(page, "Northwind", "Abhishek");
  await attach(page, "Northwind", "Yuvraj");
  await expect(page.getByRole("button", { name: "NOR-01, Abhishek Chaudhary" })).toBeVisible();
  await expect(page.getByRole("button", { name: "NOR-02, Yuvraj" })).toBeVisible();
  expect(errors).toEqual([]);

  // the client's first login: forced password change, then straight into their base
  const client = await browser.newContext();
  const c = await client.newPage();
  await c.goto("/login");
  await fillLogin(c, CLIENT, temporary);
  await expect(c).toHaveURL(/change-password/);
  await c.getByLabel("Current password").fill(temporary);
  await c.getByLabel("New password", { exact: true }).fill(PASSWORD);
  await c.getByLabel("Confirm new password").fill(PASSWORD);
  await c.getByRole("button", { name: "Change password" }).click();
  await expect(c).toHaveURL(/\/portal\/w\/[a-z0-9]+$/);
  await expect(c.getByRole("heading", { level: 1, name: "Store rebuild" })).toBeVisible();
  await expect(c.getByText("NOR-01").first()).toBeVisible();
  base = new URL(c.url()).pathname;
  await client.close();
});

test("client gives work, employee does it and reports, real names never reach the client", async ({
  browser,
}) => {
  const client = await browser.newContext();
  const employee = await browser.newContext();
  await signIn(client, CLIENT);
  await signIn(employee, "abhishek@garvhem.com");
  const c = await client.newPage();
  const e = await employee.newPage();
  const errors = [...watchErrors(c), ...watchErrors(e)];

  await c.goto(`${base}/tasks`);
  await c.getByRole("button", { name: "New task" }).click();
  const dialog = c.getByRole("dialog");
  await dialog.getByLabel("Task").fill("Build the checkout page");
  await dialog.getByLabel("Assigned to").selectOption({ label: "NOR-01, Developer" });
  await dialog.getByRole("button", { name: "Add task" }).click();
  await expect(c.getByRole("region", { name: "To do" }).getByText("Build the checkout page")).toBeVisible();

  await e.goto("/portal");
  await expect(e).toHaveURL(new RegExp(`${base}$`));
  await expect(e.getByText("You work here as")).toContainText("NOR-01");
  await e.goto(`${base}/tasks`);
  await expect(e.getByRole("button", { name: "New task" })).toHaveCount(0);
  await e.getByLabel("Status of Build the checkout page").selectOption("DONE");
  await expect(e.getByText("Status updated.")).toBeVisible();

  await e.goto(`${base}/reports`);
  await e.getByLabel(/What did you get done/).fill("Finished the checkout page and tested it.");
  await e.getByLabel("Build the checkout page").click();
  await e.getByLabel(/Hours worked/).fill("7.5");
  await e.getByRole("button", { name: "Send to client" }).click();
  await expect(e.getByText("Report sent to the client.")).toBeVisible();

  await e.goto(`${base}/messages`);
  await e.getByLabel("Message", { exact: true }).fill("The page is live.");
  await e.getByRole("button", { name: "Send message" }).click();
  await expect(e.getByRole("log").getByText("The page is live.")).toBeVisible();

  await c.goto(`${base}/messages`);
  await expect(c.getByRole("log").getByText("The page is live.")).toBeVisible();
  await c.getByLabel("Message", { exact: true }).fill("Looks great, thank you!");
  await c.keyboard.press("Enter");
  // polling brings it to the other side without a reload
  await expect(e.getByRole("log").getByText("Looks great, thank you!")).toBeVisible({ timeout: 15_000 });

  for (const path of ["", "/tasks", "/messages", "/reports"]) {
    const html = await (await client.request.get(base + path)).text();
    expect(html, path).not.toMatch(REAL_NAMES);
  }
  const feed = await (await client.request.get(`/api${base.replace("/w/", "/workspaces/")}/messages`)).text();
  expect(feed).toContain("NOR-01");
  expect(feed).not.toMatch(REAL_NAMES);
  const notes = await (await client.request.get("/api/portal/notifications")).text();
  expect(notes).toContain("NOR-01 sent the daily report");
  expect(notes).not.toMatch(REAL_NAMES);
  await c.goto(`${base}/reports`);
  await expect(c.getByText("Finished the checkout page and tested it.")).toBeVisible();
  expect(errors).toEqual([]);
});

test("messages arrive in under a second and tick like a messaging app", async ({ browser }) => {
  const contexts = await Promise.all([1, 2, 3, 4, 5].map(() => browser.newContext()));
  const [client, abhishek, yuvraj, outsider, admin] = contexts as [
    BrowserContext,
    BrowserContext,
    BrowserContext,
    BrowserContext,
    BrowserContext,
  ];
  await signIn(client, CLIENT);
  await signIn(abhishek, "abhishek@garvhem.com");
  await signIn(yuvraj, "yuvraj@garvhem.com");
  await signIn(outsider, "pushpendra@garvhem.com");
  await signIn(admin, ADMIN);
  const pages = await Promise.all(contexts.map((x) => x.newPage()));
  const [c, a, y, o, boss] = pages as [Page, Page, Page, Page, Page];
  const errors = [c, a, y, boss].flatMap((p) => watchErrors(p));
  const feed = `/api${base.replace("/w/", "/workspaces/")}/messages`;

  /** Loads a page and waits until its live stream is open. */
  const open = async (page: Page, path: string) => {
    const live = page.waitForResponse((r) => r.url().endsWith("/api/portal/stream") && r.status() === 200);
    await page.goto(path);
    await live;
  };
  const bubble = (page: Page, text: string) => page.getByRole("log").locator("div", { hasText: text }).last();
  const tick = (page: Page, text: string, name: string) =>
    bubble(page, text).getByRole("img", { name, exact: true });

  // Everyone is online, but only the sender has the conversation open: two grey ticks.
  await Promise.all([open(a, `${base}/messages`), open(c, `${base}/tasks`), open(y, `${base}/tasks`)]);
  await a.getByLabel("Message", { exact: true }).fill("Is the build green?");
  await a.keyboard.press("Enter");
  await expect(tick(a, "Is the build green?", "Delivered")).toBeVisible({ timeout: 3_000 });

  // Blue only once everyone it waits for has read it.
  await open(c, `${base}/messages`);
  await expect(c.getByRole("log").getByText("Is the build green?")).toBeVisible();
  await a.waitForTimeout(800);
  await expect(tick(a, "Is the build green?", "Delivered")).toBeVisible();
  await open(y, `${base}/messages`);
  await expect(tick(a, "Is the build green?", "Read")).toBeVisible({ timeout: 3_000 });

  // Typing shows on the other side, and the message lands in well under a second.
  await c.getByLabel("Message", { exact: true }).pressSequentially("Yes");
  await expect(a.getByText(/is typing/)).toBeVisible({ timeout: 1_000 });
  await c.getByLabel("Message", { exact: true }).fill("Yes, all green.");
  const sentAt = Date.now();
  await c.keyboard.press("Enter");
  await Promise.all([
    expect(a.getByRole("log").getByText("Yes, all green.")).toBeVisible({ timeout: 1_000 }),
    expect(y.getByRole("log").getByText("Yes, all green.")).toBeVisible({ timeout: 1_000 }),
  ]);
  const latency = Date.now() - sentAt;
  test.info().annotations.push({ type: "message latency", description: `${latency} ms` });
  expect(latency).toBeLessThan(1_000);
  await expect(a.getByText(/is typing/)).toHaveCount(0);
  await expect(tick(c, "Yes, all green.", "Read")).toBeVisible({ timeout: 3_000 });

  // Someone outside the base hears nothing about it.
  await open(o, "/portal");
  const heard = o.evaluate(
    () =>
      new Promise<string[]>((resolve) => {
        const got: string[] = [];
        const es = new EventSource("/api/portal/stream");
        es.onmessage = (m: MessageEvent<string>) => got.push(m.data);
        setTimeout(() => {
          es.close();
          resolve(got);
        }, 2_500);
      }),
  );
  await o.waitForTimeout(500);
  await a.getByLabel("Message", { exact: true }).fill("Deploying now.");
  await a.keyboard.press("Enter");
  await expect(c.getByRole("log").getByText("Deploying now.")).toBeVisible({ timeout: 1_000 });
  const outsiderEvents = await heard;
  expect(outsiderEvents.length).toBeGreaterThan(0);
  for (const e of outsiderEvents)
    expect(JSON.parse(e)).toMatchObject({ t: expect.stringMatching(/ready|resync/) });

  // Read positions stay private: others' messages carry no ticks, and nobody can claim to have read the future.
  const rows = (await (await client.request.get(feed)).json()) as { mine: boolean; status: string | null }[];
  for (const r of rows) if (!r.mine) expect(r.status).toBeNull();
  expect(await (await client.request.get(feed)).text()).not.toMatch(/lastSeq|deliveredSeq|sinceSeq/);
  const receipts = feed.replace(/messages$/, "receipts");
  expect((await client.request.post(receipts, { data: { read: 1 } })).status()).toBe(403);
  expect(
    (await client.request.post(receipts, { headers: ORIGIN, data: { read: 2_000_000_000 } })).status(),
  ).toBe(200);
  const [position] = await sql<{ lastSeq: number; newest: number }>(
    `SELECT r."lastSeq", (SELECT MAX(seq) FROM "WorkspaceMessage" m WHERE m."workspaceId" = r."workspaceId") AS newest
       FROM "WorkspaceRead" r WHERE r."userId" = $1`,
    [await idOf(CLIENT)],
  );
  expect(position!.lastSeq).toBe(position!.newest);
  expect((await outsider.request.get(feed)).status()).toBe(404);
  const anonymous = await browser.newContext();
  expect((await anonymous.request.get("/api/portal/stream")).status()).toBe(401);

  // With nobody else online the message keeps one tick, and an admin reading it changes nothing.
  await Promise.all([client.close(), yuvraj.close()]);
  await a.getByLabel("Message", { exact: true }).fill("Anyone there?");
  await a.keyboard.press("Enter");
  await expect(tick(a, "Anyone there?", "Sent")).toBeVisible({ timeout: 3_000 });
  await open(boss, `${base}/messages`);
  await expect(boss.getByRole("log").getByText("Anyone there?")).toBeVisible();
  await a.waitForTimeout(1_500);
  await expect(tick(a, "Anyone there?", "Sent")).toBeVisible();
  expect(errors).toEqual([]);
  await Promise.all([abhishek.close(), outsider.close(), admin.close(), anonymous.close()]);
});

test("clients reach nothing but their own base", async ({ browser }) => {
  const client = await browser.newContext();
  await signIn(client, CLIENT);
  for (const p of [
    "dashboard",
    "tasks",
    "leaves",
    "attendance",
    "daily-report",
    "admin",
    "admin/employees",
    "admin/leads",
    "admin/settings",
  ])
    expect(new URL((await client.request.get(`/portal/${p}`)).url()).pathname, p).toBe(base);
  for (const p of ["search?q=abhi", "attendance/today", "admin/board", "admin/export/leads"])
    expect((await client.request.get(`/api/portal/${p}`)).status(), p).toBe(403);
  const [other] = await sql<{ id: string }>(`SELECT id FROM "Workspace" WHERE "clientName" = 'Bluebird'`);
  expect((await client.request.get(`/portal/w/${other!.id}`)).status()).toBe(404);
  expect((await client.request.get(`/api/portal/workspaces/${other!.id}/messages`)).status()).toBe(404);
  expect((await client.request.get("/portal/profile")).status()).toBe(200);

  const employee = await browser.newContext();
  await signIn(employee, "pushpendra@garvhem.com");
  expect((await employee.request.get(base)).status()).toBe(404);
});

test("replacement keeps the code; shifting, terminating and ending a client cut access", async ({
  page,
  context,
  browser,
}) => {
  await signIn(context, ADMIN);
  await page.goto("/portal");
  await menu(page, /^NOR-01, Abhishek/, "Replace, keep the code");
  await page.getByRole("dialog").getByLabel("Employee").selectOption({ label: "Pushpendra" });
  await page.getByRole("dialog").getByRole("button", { name: "Replace" }).click();
  await expect(page.getByRole("button", { name: "NOR-01, Pushpendra" })).toBeVisible();

  const before = await browser.newContext();
  await signIn(before, "abhishek@garvhem.com");
  expect((await before.request.get(base)).status()).toBe(404);
  const after = await browser.newContext();
  await signIn(after, "pushpendra@garvhem.com");
  expect(await (await after.request.get(`${base}/reports`)).text()).toContain("Finished the checkout page");

  await menu(page, "NOR-02, Yuvraj", "Shift to another client");
  await page.getByRole("dialog").getByRole("button", { name: "Shift" }).click();
  await expect(page.getByRole("button", { name: "BLU-01, Yuvraj" })).toBeVisible();
  await expect(page.getByRole("button", { name: "NOR-02, open place" })).toBeVisible();

  await menu(page, "BLU-01, Yuvraj", "Update employee code");
  await page.getByRole("dialog").getByLabel("Code name").fill("BB-ACC");
  await page.getByRole("dialog").getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("button", { name: "BB-ACC, Yuvraj" })).toBeVisible();

  await menu(page, "BB-ACC, Yuvraj", "Terminate");
  await page.getByRole("dialog").getByRole("button", { name: "Terminate" }).click();
  await expect(page.getByRole("button", { name: "BB-ACC, open place" })).toBeVisible();
  const [gone] = await sql<{ isActive: boolean }>(`SELECT "isActive" FROM "User" WHERE id = $1`, [
    await idOf("yuvraj@garvhem.com"),
  ]);
  expect(gone!.isActive).toBe(false);

  // a manager on the client's side: added, then removed
  await menu(page, "Northwind, client options", "Add client login");
  await page.getByRole("dialog").getByLabel("Full name").fill("Max Manager");
  await page.getByRole("dialog").getByLabel("Login email").fill("max@northwind.example");
  await page.getByRole("dialog").getByRole("button", { name: "Create login" }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await menu(page, "Max Manager, client login", "Remove login");
  await page.getByRole("dialog").getByRole("button", { name: "Remove login" }).click();
  await expect(page.getByRole("button", { name: "Max Manager, client login" })).toHaveCount(0);

  // one click into the base, unseen
  await page.locator(`a[href="${base}"]`, { hasText: "Open base" }).click();
  await expect(page.getByText("Nobody in this base can see that you are here")).toBeVisible();

  const client = await browser.newContext();
  await signIn(client, CLIENT);
  await page.goto("/portal");
  await menu(page, "Northwind, client options", "Terminate client");
  await page.getByRole("dialog").getByRole("button", { name: "Terminate client" }).click();
  await expect(page.getByRole("heading", { name: "Past clients" })).toBeVisible();
  expect((await client.request.get("/api/portal/notifications")).status()).toBe(401);
  expect((await after.request.get(base)).status()).toBe(404);
  await page.getByRole("button", { name: "Reactivate" }).click();
  await expect(page.getByRole("button", { name: "Northwind, client options" })).toBeVisible();

  // deleting needs the name, and takes the login with it
  await menu(page, "Northwind, client options", "Delete client");
  const ask = page.getByRole("dialog");
  await expect(ask.getByRole("button", { name: "Delete forever" })).toBeDisabled();
  await ask.getByLabel("Type Northwind to confirm").fill("northwind");
  await ask.getByRole("button", { name: "Delete forever" }).click();
  // While the dialog is open the page behind it is hidden from the accessibility tree, so wait for it to close.
  await expect(ask).toBeHidden();
  await expect(page.getByRole("button", { name: "Northwind, client options" })).toHaveCount(0);
  expect((await page.request.get(base)).status()).toBe(404);
});
