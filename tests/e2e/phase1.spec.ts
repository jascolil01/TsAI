import { expect, test, type Page } from "@playwright/test";

// One story, run in order against a fresh database: first-time setup through
// to a technician using the app with limited rights.
test.describe.configure({ mode: "serial" });

const ADMIN = { name: "Alex Admin", email: "alex@example.com", password: "admin-pass-123" };
const TECH = { name: "Taylor Tech", email: "taylor@example.com", password: "tech-pass-1234" };
const LEAD = { name: "Lee Lead", email: "lee@example.com", password: "lead-pass-1234" };

let machineCode = "";
let machineUrl = "";

const shot = async (page: Page, name: string) => {
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/${name}.png`, fullPage: true });
};

/** Signs in; by default waits until the app has loaded (pass false when a failure is expected). */
async function signIn(page: Page, who: { email: string; password: string }, expectSuccess = true) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(who.email);
  await page.getByLabel("Password").fill(who.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  if (expectSuccess) await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
}

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
}

const mainNav = (page: Page) => page.locator("nav[aria-label='Main']:visible");

test.beforeEach(({ page }) => {
  page.on("dialog", (d) => d.accept());
});

test("first visit goes to setup and creates the admin", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/setup$/);
  await shot(page, "01-setup");

  await page.getByLabel("Your name").fill(ADMIN.name);
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByRole("textbox", { name: "Password", exact: true }).fill(ADMIN.password);
  await page.getByLabel("Confirm password").fill("something-else");
  await page.getByRole("button", { name: "Create admin account" }).click();
  await expect(page.getByText("Passwords don't match.")).toBeVisible();
  await expect(page.getByLabel("Your name")).toHaveValue(ADMIN.name);

  await page.getByRole("textbox", { name: "Password", exact: true }).fill(ADMIN.password);
  await page.getByLabel("Confirm password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Create admin account" }).click();
  await expect(page.getByRole("heading", { name: "Get started" })).toBeVisible();
  await shot(page, "02-getting-started");

  // Setup closes once an account exists.
  await page.goto("/setup");
  await expect(page).toHaveURL(/\/$/);
});

test("admin adds sites and models", async ({ page }) => {
  await signIn(page, ADMIN);
  await mainNav(page).getByRole("link", { name: "Sites" }).click();
  await page.getByLabel("Site name").fill("Plant 1 – Springfield");
  await page.getByLabel("Location").fill("Springfield, OH");
  await page.getByRole("button", { name: "Add site" }).click();
  await expect(page.getByText("Added Plant 1 – Springfield.")).toBeVisible();
  await expect(page.getByLabel("Site name")).toHaveValue("");

  await page.getByLabel("Site name").fill("plant 1 – springfield");
  await page.getByRole("button", { name: "Add site" }).click();
  await expect(page.getByText("A site with this name already exists.")).toBeVisible();

  await page.getByLabel("Site name").fill("Plant 2");
  await page.getByRole("button", { name: "Add site" }).click();
  await expect(page.getByText("Added Plant 2.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Plant 2/ })).toBeVisible();

  await mainNav(page).getByRole("link", { name: "Models" }).click();
  await page.getByLabel("Manufacturer").fill("Haas");
  await page.getByLabel("Model").fill("VF-2");
  await page.getByRole("button", { name: "Add model" }).click();
  await expect(page.getByText("Added Haas VF-2.")).toBeVisible();
});

test("admin adds a machine and sees its QR label", async ({ page }) => {
  await signIn(page, ADMIN);
  await page.goto("/machines/new");
  await page.getByLabel("Machine name").fill("CNC Mill 3");
  await page.getByLabel("Asset number").fill("A-1001");
  await page.getByLabel("Site").selectOption({ label: "Plant 1 – Springfield" });
  await page.getByLabel("Line / area").fill("Cell 2");
  await page.getByLabel("Machine model").selectOption({ label: "Haas VF-2" });
  await page.getByLabel("Serial number").fill("SN-998877");
  await page.getByLabel("Notes").fill("Spindle chiller replaced 2025.");
  await shot(page, "03-add-machine");
  await page.getByRole("button", { name: "Add machine" }).click();

  await expect(page.getByRole("heading", { name: "CNC Mill 3" })).toBeVisible();
  await expect(page.getByText("Machine added.")).toBeVisible();
  await expect(page.getByText("Haas VF-2")).toBeVisible();
  await expect(page.locator("svg path").first()).toBeVisible();
  machineUrl = new URL(page.url()).pathname;
  const label = await page.getByText(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/).first().textContent();
  machineCode = (label ?? "").replace("-", "");
  expect(machineCode).toMatch(/^[A-Z2-9]{8}$/);
  await shot(page, "04-machine");

  // Asset numbers are unique, ignoring case; the form keeps what was typed.
  await page.goto("/machines/new");
  await page.getByLabel("Machine name").fill("Duplicate");
  await page.getByLabel("Asset number").fill("a-1001");
  await page.getByLabel("Site").selectOption({ label: "Plant 2" });
  await page.getByRole("button", { name: "Add machine" }).click();
  await expect(page.getByText("Another machine already has this asset number.")).toBeVisible();
  await expect(page.getByLabel("Machine name")).toHaveValue("Duplicate");

  await page.getByLabel("Asset number").fill("B-2002");
  await page.getByRole("button", { name: "Add machine" }).click();
  await expect(page.getByRole("heading", { name: "Duplicate" })).toBeVisible();
  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Machine name").fill("Press 4");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Press 4" })).toBeVisible();
  await expect(page.getByText("Changes saved.")).toBeVisible();
});

test("search, label codes and QR links find the machine", async ({ page }) => {
  await signIn(page, ADMIN);
  await expect(page.getByText("2 machines")).toBeVisible();
  await shot(page, "05-machines");

  await page.getByRole("searchbox", { name: "Search machines" }).fill("A-1001");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("1 machine", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /CNC Mill 3/ })).toBeVisible();

  await page.getByRole("searchbox", { name: "Search machines" }).fill(`${machineCode.slice(0, 4)}-${machineCode.slice(4)}`);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("link", { name: /CNC Mill 3/ })).toBeVisible();

  await page.getByRole("searchbox", { name: "Search machines" }).fill("haas");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("link", { name: /CNC Mill 3/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Press 4/ })).toHaveCount(0);

  await page.getByRole("searchbox", { name: "Search machines" }).fill("zzz-nothing");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("No machines match.")).toBeVisible();

  await page.goto(`/m/${machineCode}`);
  await expect(page).toHaveURL(new RegExp(`${machineUrl}$`));
  await page.goto(`/m/${machineCode.toLowerCase()}`);
  await expect(page).toHaveURL(new RegExp(`${machineUrl}$`));
  await page.goto("/m/ZZZZ2222");
  await expect(page.getByText("No machine found for this label")).toBeVisible();

  // Typing the code on the scan page (the camera can't start in a headless test).
  await page.goto("/scan");
  await page.getByLabel("Or type the code from the label").fill("bad");
  await page.getByRole("button", { name: "Open" }).click();
  await expect(page.getByText("Codes are 8 letters and numbers")).toBeVisible();
  await page.getByLabel("Or type the code from the label").fill(machineCode.toLowerCase());
  await page.getByRole("button", { name: "Open" }).click();
  await expect(page).toHaveURL(new RegExp(`${machineUrl}$`));
});

test("labels print for selected machines", async ({ page }) => {
  await signIn(page, ADMIN);
  await mainNav(page).getByRole("link", { name: "Labels" }).click();
  await page.getByRole("checkbox", { name: /CNC Mill 3/ }).check();
  await expect(page.getByText("1 of 2 selected")).toBeVisible();
  await page.getByRole("button", { name: "Preview selected labels" }).click();
  await expect(page.getByText("1 label on 1 sheet(s)")).toBeVisible();
  await expect(page.getByText(`${machineCode.slice(0, 4)}-${machineCode.slice(4)}`)).toBeVisible();
  await expect(page.getByText("Asset A-1001")).toBeVisible();
  await shot(page, "06-labels");
});

test("admin creates a technician and a lead", async ({ page }) => {
  await signIn(page, ADMIN);
  await mainNav(page).getByRole("link", { name: "Users" }).click();
  for (const [who, role] of [
    [TECH, "Technician"],
    [LEAD, "Lead"],
  ] as const) {
    await page.getByLabel("Name").fill(who.name);
    await page.getByLabel("Email").fill(who.email);
    await page.getByLabel("Role").selectOption({ label: role });
    await page.getByLabel("Temporary password").fill(who.password);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText(`Account created for ${who.name}.`)).toBeVisible();
  }
  await page.getByLabel("Name").fill("Copy");
  await page.getByLabel("Email").fill(TECH.email.toUpperCase());
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByLabel("Temporary password")).toHaveValue(/^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Someone already has an account with this email.")).toBeVisible();
  await shot(page, "07-users");
});

test("technicians can look things up but not change them", async ({ page }) => {
  await signIn(page, TECH);
  await expect(page.getByRole("heading", { name: "Machines" })).toBeVisible();
  const nav = mainNav(page);
  await expect(nav.getByRole("link", { name: "Machines" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Scan QR" })).toBeVisible();
  for (const hidden of ["Labels", "Sites", "Models", "Users"]) {
    await expect(nav.getByRole("link", { name: hidden })).toHaveCount(0);
  }
  await expect(page.getByRole("link", { name: "Add machine" })).toHaveCount(0);

  await page.goto(machineUrl);
  await expect(page.getByRole("heading", { name: "CNC Mill 3" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit" })).toHaveCount(0);

  for (const path of ["/manage/users", "/manage/sites", "/machines/new", `${machineUrl}/edit`, "/labels"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/\?denied=1$/);
  }
  await expect(page.getByText("You don't have permission to open that page.")).toBeVisible();
});

test("leads manage machines but not users", async ({ page }) => {
  await signIn(page, LEAD);
  const nav = mainNav(page);
  await expect(nav.getByRole("link", { name: "Labels" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Sites" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Users" })).toHaveCount(0);
  await page.goto("/manage/users");
  await expect(page).toHaveURL(/\/\?denied=1$/);
  await page.goto(`${machineUrl}/edit`);
  await expect(page.getByRole("heading", { name: "Edit CNC Mill 3" })).toBeVisible();
});

test("wrong passwords are refused and repeated guesses are throttled", async ({ page }) => {
  await signIn(page, { email: TECH.email, password: "wrong-password" }, false);
  await expect(page.getByText("Wrong email or password.")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue(TECH.email);

  const target = { email: "nobody@example.com", password: "guess-guess" };
  for (let i = 0; i < 8; i++) {
    await signIn(page, target, false);
    await expect(page.getByText("Wrong email or password.")).toBeVisible();
  }
  await signIn(page, target, false);
  await expect(page.getByText(/Too many failed attempts/)).toBeVisible();
});

test("a scanned label survives the login redirect", async ({ page }) => {
  await page.goto(`/m/${machineCode}`);
  await expect(page).toHaveURL(new RegExp(`/login\\?next=%2Fm%2F${machineCode}$`));
  await page.getByLabel("Email").fill(TECH.email);
  await page.getByLabel("Password").fill(TECH.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(new RegExp(`${machineUrl}$`));
});

test("people change their own language and password", async ({ page }) => {
  await signIn(page, TECH);
  await page.getByRole("link", { name: /Taylor Tech/ }).click();
  await page.getByLabel("Answer language").selectOption("es");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Answer language")).toHaveValue("es");

  await page.getByLabel("Current password").fill("not-my-password");
  await page.getByRole("textbox", { name: "New password", exact: true }).fill("new-tech-pass-99");
  await page.getByLabel("Confirm new password").fill("new-tech-pass-99");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("That isn't your current password.")).toBeVisible();

  await page.getByLabel("Current password").fill(TECH.password);
  await page.getByRole("textbox", { name: "New password", exact: true }).fill("new-tech-pass-99");
  await page.getByLabel("Confirm new password").fill("new-tech-pass-99");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed.")).toBeVisible();
  // Still signed in on this device after the change.
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Machines" })).toBeVisible();
  TECH.password = "new-tech-pass-99";
});

test("admin deactivates and reactivates an account", async ({ page, browser }) => {
  // The technician is signed in on another device.
  const techContext = await browser.newContext();
  const techPage = await techContext.newPage();
  await signIn(techPage, TECH);
  await expect(techPage.getByRole("heading", { name: "Machines" })).toBeVisible();

  await signIn(page, ADMIN);
  await page.goto("/manage/users");
  await page.getByRole("link", { name: /Taylor Tech/ }).click();
  await page.getByRole("button", { name: "Deactivate account" }).click();
  await expect(page.getByText("Account deactivated and signed out everywhere.")).toBeVisible();

  // Their open session ends immediately.
  await techPage.reload();
  await expect(techPage).toHaveURL(/\/login/);
  await techContext.close();

  await signOut(page);
  await signIn(page, TECH, false);
  await expect(page.getByText("This account has been deactivated.")).toBeVisible();

  await signIn(page, ADMIN);
  await page.goto("/manage/users");
  await page.getByRole("link", { name: /Taylor Tech/ }).click();
  await page.getByRole("button", { name: "Reactivate account" }).click();
  await expect(page.getByText("Account reactivated.")).toBeVisible();

  // Promote, then reset their password.
  await page.getByLabel("Role").selectOption({ label: "Lead" });
  await page.getByRole("button", { name: "Save role" }).click();
  await expect(page.getByText("Role updated.")).toBeVisible();
  await page.getByLabel("New password").fill("reset-by-admin-1");
  await page.getByRole("button", { name: "Reset password" }).click();
  await expect(page.getByText(/Password reset and Taylor Tech signed out/)).toBeVisible();

  await signOut(page);
  await signIn(page, { email: TECH.email, password: "reset-by-admin-1" });
  await expect(mainNav(page).getByRole("link", { name: "Labels" })).toBeVisible();
});

test("sites and models in use can't be deleted; machines can", async ({ page }) => {
  await signIn(page, ADMIN);
  await page.goto("/manage/sites");
  await page.getByRole("link", { name: /Plant 1/ }).click();
  await page.getByRole("button", { name: "Delete site" }).click();
  await expect(page.getByText("This site still has machines.")).toBeVisible();

  await page.goto(`${machineUrl}/edit`);
  await page.getByRole("button", { name: "Delete machine" }).click();
  await expect(page.getByText("Machine deleted.")).toBeVisible();
  await page.goto(`/m/${machineCode}`);
  await expect(page.getByText("No machine found for this label")).toBeVisible();

  await page.goto("/manage/models");
  await page.getByRole("link", { name: /Haas VF-2/ }).click();
  await page.getByRole("button", { name: "Delete model" }).click();
  await expect(page.getByText("Model deleted.")).toBeVisible();
});

test("server actions refuse callers without permission, even called directly", async ({ page, browser }) => {
  await signIn(page, ADMIN);

  // A technician to attack with.
  const probeTech = { email: "tina@example.com", password: "tina-pass-1234" };
  await page.goto("/manage/users");
  await page.getByLabel("Name").fill("Tina Tech");
  await page.getByLabel("Email").fill(probeTech.email);
  await page.getByLabel("Temporary password").fill(probeTech.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Account created for Tina Tech.")).toBeVisible();

  // Capture (and block) the admin's real "add site" request.
  await page.goto("/manage/sites");
  let captured: { action: string; contentType: string; body: Buffer } | null = null;
  await page.route("**/manage/sites", async (route) => {
    const req = route.request();
    const action = req.headers()["next-action"];
    if (req.method() === "POST" && action) {
      captured = { action, contentType: req.headers()["content-type"], body: req.postDataBuffer()! };
      await route.abort();
    } else {
      await route.continue();
    }
  });
  await page.getByLabel("Site name").fill("Probe Site");
  await page.getByRole("button", { name: "Add site" }).click();
  await expect.poll(() => captured).not.toBeNull();
  await page.unroute("**/manage/sites");
  const replay = (request: typeof page.request) =>
    request.post("/manage/sites", {
      headers: { "Next-Action": captured!.action, "Content-Type": captured!.contentType },
      data: captured!.body,
    });

  // Replayed by the technician: refused, nothing created.
  const techContext = await browser.newContext();
  const techPage = await techContext.newPage();
  await signIn(techPage, probeTech);
  const techResponse = await replay(techContext.request);
  expect(await techResponse.text()).toContain("You don't have permission to change sites.");
  await page.goto("/manage/sites");
  await expect(page.getByRole("link", { name: /Probe Site/ })).toHaveCount(0);
  await techContext.close();

  // Same request replayed by the admin works, so the check above is meaningful.
  const adminResponse = await replay(page.request);
  expect(await adminResponse.text()).toContain("Added Probe Site.");
  await page.goto("/manage/sites");
  await expect(page.getByRole("link", { name: /Probe Site/ })).toHaveCount(1);
});
