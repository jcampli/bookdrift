import pkg from "/tmp/pw-store/node_modules/playwright/index.js";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium, webkit } = pkg;
const require = createRequire(import.meta.url);
const base = process.env.BASE || "http://127.0.0.1:3271";
const sqlitePath = process.env.SQLITE_PATH || "";

const iphone = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  ignoreHTTPSErrors: true,
};

function account(label) {
  const stamp = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const username = `u${stamp}`.slice(0, 20);
  return {
    email: `${username}@example.com`,
    username,
    displayName: label,
    password: "password1",
  };
}

async function openPage(browserType, label) {
  const browser = await browserType.launch({
    headless: true,
    args: browserType === chromium ? ["--ignore-certificate-errors"] : [],
  });
  const context = await browser.newContext(iphone);
  const page = await context.newPage();
  page.on("pageerror", (error) => {
    if (/access control checks/i.test(error.message)) return;
    throw new Error(`${label} page error: ${error.message}`);
  });
  return { browser, context, page };
}

async function signUp(page, user) {
  await page.goto(`${base}/login?mode=signup`, { waitUntil: "domcontentloaded" });
  await page.getByPlaceholder("Email").fill(user.email);
  await page.getByPlaceholder("Display name").fill(user.displayName);
  await page.getByPlaceholder("Username").fill(user.username);
  await page.getByPlaceholder("Password (8+ characters)").fill(user.password);
  await page.locator(".legal-check input").check();
  await page.locator("button.btn", { hasText: "Create account" }).click();
  await page.waitForURL(`${base}/`);
}

async function signIn(page, user) {
  await page.goto(`${base}/login?mode=login`, { waitUntil: "domcontentloaded" });
  await page.getByPlaceholder("Email or username").fill(user.username);
  await page.getByPlaceholder("Password", { exact: true }).fill(user.password);
  await page.locator("button.btn", { hasText: "Sign in" }).click();
  await page.waitForURL(`${base}/`);
}

async function expectOnboarding(page) {
  await page.getByRole("heading", { name: "Name yourself and your first room." }).waitFor();
  assert.equal(await page.getByText("Your first room is already set up.").count(), 0);
}

async function expectRoom(page) {
  await page.waitForSelector(".shelf-page");
  await page.locator(".shelf-page .room-stage").waitFor();
  assert.equal(await page.getByRole("heading", { name: "Name yourself and your first room." }).count(), 0);
  assert.equal(await page.getByRole("heading", { name: "Build your first room." }).count(), 0);
  assert.equal(await page.getByText("Your first room is already set up.").count(), 0);
  const me = await page.evaluate(async () => {
    const response = await fetch("/api/auth/me", { cache: "no-store" });
    return response.json();
  });
  assert.equal(me.user.onboardingComplete, true);
  assert.equal(me.user.hasRoom, true);
}

async function finishOnboarding(page) {
  await expectOnboarding(page);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("heading", { name: "Build your first room." }).waitFor();
  await page.getByRole("button", { name: "Honey Oak" }).click();
  await page.getByRole("button", { name: "Enter My Room" }).click();
  await expectRoom(page);
}

async function signOut(page) {
  await page.goto(`${base}/you`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL(/\/login/);
}

async function runEngine(browserType, engine) {
  const fresh = account(`${engine} New`);
  {
    const { browser, page } = await openPage(browserType, `${engine} brand-new`);
    await signUp(page, fresh);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller)).catch(() => undefined);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expectOnboarding(page);
    await finishOnboarding(page);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expectRoom(page);
    const again = await page.evaluate(async () => {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: "Again",
          roomName: "Again Room",
          shelfStyle: "oak",
          lighting: "day",
          windowView: "morning-garden",
          fairyLights: false,
        }),
      });
      return { status: response.status, body: await response.json() };
    });
    assert.equal(again.status, 200);
    assert.equal(again.body.user.onboardingComplete, true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expectRoom(page);
    await signOut(page);
    await signIn(page, fresh);
    await expectRoom(page);
    await browser.close();
  }

  {
    const { browser, page } = await openPage(browserType, `${engine} guest`);
    await page.goto(`${base}/login`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Explore as guest" }).click();
    await page.waitForURL(`${base}/`);
    await expectRoom(page);
    await signOut(page);
    const upgraded = account(`${engine} Guest`);
    await signUp(page, upgraded);
    await finishOnboarding(page);
    await browser.close();
  }

  {
    const { browser, page } = await openPage(browserType, `${engine} reload`);
    const user = account(`${engine} Reload`);
    await signUp(page, user);
    await expectOnboarding(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("heading", { name: "Build your first room." }).waitFor();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expectOnboarding(page);
    await finishOnboarding(page);
    await browser.close();
  }

  {
    const { browser, page } = await openPage(browserType, `${engine} double`);
    const user = account(`${engine} Double`);
    await signUp(page, user);
    await expectOnboarding(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("heading", { name: "Build your first room." }).waitFor();
    const enter = page.getByRole("button", { name: "Enter My Room" });
    await enter.click();
    await enter.click({ force: true }).catch(() => undefined);
    await expectRoom(page);
    const rooms = await page.evaluate(async () => {
      const response = await fetch("/api/rooms", { cache: "no-store" });
      return response.json();
    });
    assert.equal(rooms.rooms.length, 1);
    await browser.close();
  }

  {
    const { browser, context, page } = await openPage(browserType, `${engine} offline`);
    const user = account(`${engine} Offline`);
    await signUp(page, user);
    await expectOnboarding(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("heading", { name: "Build your first room." }).waitFor();
    await context.setOffline(true);
    await page.getByRole("button", { name: "Enter My Room" }).click();
    await page.locator(".onboard-error").waitFor();
    assert.equal(await page.getByText("Your first room is already set up.").count(), 0);
    await context.setOffline(false);
    await page.getByRole("button", { name: "Enter My Room" }).click();
    await expectRoom(page);
    await browser.close();
  }

  {
    const { browser, page } = await openPage(browserType, `${engine} slow`);
    const user = account(`${engine} Slow`);
    await signUp(page, user);
    await expectOnboarding(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("heading", { name: "Build your first room." }).waitFor();
    let posts = 0;
    page.on("request", (request) => {
      if (request.method() === "POST" && request.url().includes("/api/onboarding")) posts += 1;
    });
    await page.route("**/api/onboarding", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      await route.continue();
    });
    const enter = page.getByRole("button", { name: "Enter My Room" });
    await enter.click();
    const saving = page.getByRole("button", { name: "Saving…" });
    await saving.waitFor();
    assert.equal(await saving.isDisabled(), true);
    await saving.click({ force: true });
    await expectRoom(page);
    assert.equal(posts, 1);
    await browser.close();
  }

  if (sqlitePath) {
    const { browser, page } = await openPage(browserType, `${engine} repair`);
    const user = account(`${engine} Repair`);
    await signUp(page, user);
    await finishOnboarding(page);
    const Database = require("/agent/repos/tmp-678f287d089feceb/node_modules/better-sqlite3");
    const db = new Database(sqlitePath);
    db.prepare("UPDATE users SET onboarding_complete = 0 WHERE username = ?").run(user.username);
    db.close();
    await page.evaluate(() => window.localStorage.removeItem("bookdrift-onboarding"));
    await page.reload({ waitUntil: "domcontentloaded" });
    await expectRoom(page);
    await browser.close();
  }

  console.log(`${engine} onboarding paths passed`);
}

const engine = process.env.ENGINE || "both";
if (engine === "chromium" || engine === "both") await runEngine(chromium, "chromium");
if (engine === "webkit" || engine === "both") await runEngine(webkit, "webkit");
