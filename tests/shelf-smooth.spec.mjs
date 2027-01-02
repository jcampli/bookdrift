import pkg from "/tmp/pw-store/node_modules/playwright/index.js";
import assert from "node:assert/strict";

const { chromium, webkit } = pkg;
const base = process.env.BASE || "http://127.0.0.1:3241";

async function guestShelf(browserType, label) {
  const browser = await browserType.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    ignoreHTTPSErrors: true,
  });
  page.on("pageerror", (error) => {
    throw new Error(`${label} page error: ${error.message}`);
  });
  await page.goto(`${base}/login`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Explore as guest" }).click();
  await page.waitForURL(`${base}/`);
  await page.waitForSelector(".room-stage svg [data-book-id]");
  return { browser, page };
}

async function bookSlots(page) {
  return page.locator("[data-shelf][data-book-id]").evaluateAll((nodes) => nodes
    .filter((node) => node.getAttribute("data-book-id"))
    .map((node) => ({
      id: node.getAttribute("data-book-id"),
      shelf: node.getAttribute("data-shelf"),
      slot: Number(node.getAttribute("data-slot")),
      mode: node.getAttribute("data-display-mode"),
    })));
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

async function dragMouse(page, from, to, pauseMs = 0) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  const steps = 18;
  for (let step = 1; step <= steps; step += 1) {
    await page.mouse.move(from.x + (to.x - from.x) * (step / steps), from.y + (to.y - from.y) * (step / steps));
  }
  if (pauseMs) await page.waitForTimeout(pauseMs);
  await page.waitForTimeout(40);
  await page.mouse.up();
}

async function slotCenter(page, shelf, slot) {
  const box = await page.locator(`[data-shelf="${shelf}"][data-slot="${slot}"] > rect[fill="transparent"]`).boundingBox();
  assert.ok(box, `slot ${slot} box`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function bookCenter(page, id) {
  const box = await page.locator(`[data-book-id="${id}"]`).boundingBox();
  assert.ok(box, `book ${id} box`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function touchDrag(page, from, to, holdMs) {
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: from.x, y: from.y, id: 1 }] });
  await page.waitForTimeout(holdMs);
  const steps = 12;
  for (let step = 1; step <= steps; step += 1) {
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{
        x: from.x + (to.x - from.x) * (step / steps),
        y: from.y + (to.y - from.y) * (step / steps),
        id: 1,
      }],
    });
  }
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await client.detach();
}

async function wallFrames(page) {
  return page.evaluate(() => {
    const boxes = [...document.querySelectorAll('[data-layer="wall"]')].map((node) => ({
      id: node.getAttribute("data-decor"),
      x: Number(node.getAttribute("data-decor-x")),
      y: Number(node.getAttribute("data-decor-y")),
      w: Number(node.getAttribute("data-decor-w") || (node.getAttribute("data-decor") === "window" ? 162 : 78)),
      h: Number(node.getAttribute("data-decor-h") || (node.getAttribute("data-decor") === "window" ? 128 : 96)),
    }));
    const shelf = document.querySelector('[data-layer="shelf"]');
    const wall = document.querySelector('[data-layer="wall"]');
    return {
      boxes,
      wallBeforeShelf: Boolean(wall && shelf && wall.compareDocumentPosition(shelf) & Node.DOCUMENT_POSITION_FOLLOWING),
    };
  });
}

async function run(browserType, label, touch) {
  const { browser, page } = await guestShelf(browserType, label);
  try {
    const stageBefore = await page.locator(".room-stage").boundingBox();
    const before = await bookSlots(page);
    assert.ok(before.length > 1, `${label} shelf has books`);
    const source = before[0];
    const sameShelf = before.filter((item) => item.shelf === source.shelf);
    const target = sameShelf.find((item) => item.slot !== source.slot) ?? before[1];
    await page.getByRole("button", { name: "Move" }).click();
    const stageAfter = await page.locator(".room-stage").boundingBox();
    assert.ok(stageBefore && stageAfter, `${label} stage boxes`);
    assert.ok(stageAfter.height >= 320, `${label} move mode keeps the shelf tall enough to drag`);
    const slotBox = await page.locator('[data-shelf][data-slot="0"] > rect[fill="transparent"]').first().boundingBox();
    assert.ok(slotBox && slotBox.width >= 14 && slotBox.height >= 32, `${label} shelf slots stay large enough to drag`);

    const from = await bookCenter(page, source.id);
    const to = await slotCenter(page, target.shelf, target.slot);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 16 });
    await page.mouse.move(to.x + 1, to.y);
    await page.waitForTimeout(280);
    const gap = await page.locator("[data-gap-shift]").count();
    const held = await page.locator("[data-held]").count();
    assert.equal(held, 1, `${label} only the held book hides`);
    assert.ok(gap > 0, `${label} pause opens a gap`);
    await page.mouse.up();
    await page.waitForTimeout(400);
    const after = await bookSlots(page);
    const moved = after.find((item) => item.id === source.id);
    assert.equal(moved.shelf, target.shelf, `${label} book lands on the target shelf`);
    assert.equal(moved.slot, target.slot, `${label} book snaps into the target slot`);
    assert.equal(after.filter((item) => item.id === source.id).length, 1, `${label} drop leaves one copy`);

    await page.getByRole("button", { name: "Undo last move" }).click();
    await page.waitForTimeout(500);
    const undone = (await bookSlots(page)).find((item) => item.id === source.id);
    assert.equal(undone.slot, source.slot, `${label} undo restores the last move`);

    const fullShelf = before.find((item) => before.filter((book) => book.shelf === item.shelf).length >= 8)?.shelf;
    const visitor = before.find((item) => item.shelf !== fullShelf);
    assert.ok(fullShelf && visitor, `${label} has a full shelf and a book to bring over`);
    const trayBefore = await page.locator(".tray-book").count();
    await dragMouse(page, await bookCenter(page, visitor.id), await slotCenter(page, fullShelf, 1));
    await page.waitForTimeout(500);
    const trayAfter = await page.locator(".tray-book").count();
    const landed = (await bookSlots(page)).find((item) => item.id === visitor.id);
    assert.equal(landed?.shelf, fullShelf, `${label} book moves onto the full shelf`);
    assert.equal(trayAfter, trayBefore + 1, `${label} a full shelf sends one book to the tray`);

    const trayBook = page.locator(".tray-book").first();
    const trayId = await page.evaluate(async () => {
      const data = await fetch("/api/rooms").then((res) => res.json());
      return data.books.find((book) => (book.owned || book.loved) && !book.placement)?.itemId;
    });
    const trayBox = await trayBook.boundingBox();
    const openSlot = (await bookSlots(page)).length;
    const empty = await page.locator("[data-shelf][data-slot]").evaluateAll((nodes) => {
      const emptyNode = nodes.find((node) => !node.getAttribute("data-book-id"));
      return emptyNode ? { shelf: emptyNode.getAttribute("data-shelf"), slot: Number(emptyNode.getAttribute("data-slot")) } : null;
    });
    assert.ok(trayBox && trayId && empty, `${label} tray book and empty slot`);
    await dragMouse(
      page,
      { x: trayBox.x + trayBox.width / 2, y: trayBox.y + trayBox.height / 2 },
      await slotCenter(page, empty.shelf, empty.slot),
    );
    await page.waitForTimeout(500);
    const placedFromTray = (await bookSlots(page)).find((item) => item.id === trayId);
    assert.equal(placedFromTray?.shelf, empty.shelf, `${label} tray book drops onto the shelf`);
    assert.equal((await bookSlots(page)).length, openSlot + 1, `${label} tray drop adds one shelf book`);

    await dragMouse(page, await bookCenter(page, source.id), await slotCenter(page, target.shelf, target.slot));
    await page.waitForTimeout(400);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(`[data-book-id="${source.id}"]`);
    const persisted = (await bookSlots(page)).find((item) => item.id === source.id);
    assert.equal(persisted.slot, target.slot, `${label} placement persists after reload`);
    await page.getByRole("button", { name: "Move" }).click();

    const outside = await bookCenter(page, source.id);
    await dragMouse(page, outside, { x: 20, y: 20 });
    await page.waitForTimeout(200);
    const cancelled = (await bookSlots(page)).find((item) => item.id === source.id);
    assert.equal(cancelled.slot, persisted.slot, `${label} dropping outside cancels`);
    assert.equal(cancelled.shelf, persisted.shelf, `${label} dropping outside keeps the shelf`);

    if (touch) {
      const shortFrom = await bookCenter(page, source.id);
      // CDP touch moves can take longer than the 280ms hold, which would turn a swipe into a pickup.
      await page.evaluate(({ x, y }) => {
        const target = document.elementFromPoint(x, y);
        const fire = (type, clientX, clientY) => target?.dispatchEvent(new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          clientX,
          clientY,
          pointerId: 1,
          pointerType: "touch",
          isPrimary: true,
        }));
        fire("pointerdown", x, y);
        fire("pointermove", x + 16, y + 4);
        fire("pointermove", x + 28, y + 8);
        fire("pointerup", x + 28, y + 8);
      }, shortFrom);
      await page.waitForTimeout(250);
      const unmoved = (await bookSlots(page)).find((item) => item.id === source.id);
      assert.equal(unmoved.slot, persisted.slot, `${label} short touch swipe does not pick the book up`);

      const touchTarget = (await bookSlots(page)).find((item) => item.shelf === persisted.shelf && item.slot !== persisted.slot);
      await touchDrag(page, await bookCenter(page, source.id), await slotCenter(page, touchTarget.shelf, touchTarget.slot), 360);
      await page.waitForTimeout(500);
      const touched = (await bookSlots(page)).find((item) => item.id === source.id);
      assert.equal(touched.slot, touchTarget.slot, `${label} long-press touch drag snaps into the slot`);
      await page.getByRole("button", { name: "Undo last move" }).click();
      await page.waitForTimeout(500);
    }

    await page.locator(`[data-book-id="${source.id}"]`).click();
    await page.getByRole("button", { name: "Face Out" }).click();
    await page.waitForTimeout(300);
    assert.equal((await bookSlots(page)).find((item) => item.id === source.id).mode, "face", `${label} face-out display mode`);
    await page.getByRole("button", { name: "Edges Out" }).click();
    await page.waitForTimeout(300);
    assert.equal((await bookSlots(page)).find((item) => item.id === source.id).mode, "edges", `${label} edges-out display mode`);
    await page.getByRole("button", { name: "Spine" }).click();
    await page.waitForTimeout(300);
    assert.equal((await bookSlots(page)).find((item) => item.id === source.id).mode, "spine", `${label} spine display mode`);
    await page.getByRole("button", { name: "Done" }).click();
    await page.getByRole("button", { name: "Move" }).click();
    const ledge = before.find((book) => book.shelf !== source.shelf && before.filter((item) => item.shelf === book.shelf).length === 4)?.shelf;
    const rowBook = (await bookSlots(page)).find((item) => item.shelf !== ledge) ?? source;
    await page.locator(`[data-book-id="${rowBook.id}"]`).click();
    await page.getByRole("button", { name: "Horizontal Stack" }).click();
    await page.waitForTimeout(500);
    assert.equal((await bookSlots(page)).find((item) => item.id === rowBook.id).mode, "stack", `${label} horizontal stack`);
    await page.getByRole("button", { name: "Done" }).click();
    await page.getByRole("button", { name: "Move" }).click();
    await page.locator(`[data-book-id="${rowBook.id}"]`).click();
    await page.getByRole("button", { name: "Stand up" }).click();
    await page.waitForTimeout(500);
    assert.notEqual((await bookSlots(page)).find((item) => item.id === rowBook.id).mode, "stack", `${label} stack stands back up`);

    const frame = page.locator('[data-decor="frame-2"]');
    const frameBox = await frame.boundingBox();
    const frameY = await frame.getAttribute("data-decor-y");
    assert.ok(frameBox, `${label} frame box`);
    await dragMouse(
      page,
      { x: frameBox.x + frameBox.width / 2, y: frameBox.y + frameBox.height / 2 },
      { x: frameBox.x + frameBox.width / 2 - 24, y: frameBox.y + frameBox.height / 2 + 160 },
    );
    await page.waitForTimeout(400);
    assert.notEqual(await frame.getAttribute("data-decor-y"), frameY, `${label} wall picture moves`);
    const frames = await wallFrames(page);
    const windowBox = frames.boxes.find((item) => item.id === "window");
    for (const picture of frames.boxes.filter((item) => item.id !== "window")) {
      if (windowBox) assert.equal(overlap(picture, windowBox), false, `${label} ${picture.id} stays off the window`);
      assert.ok(picture.y + picture.h <= 146, `${label} ${picture.id} stays above the bookcase`);
    }
    assert.equal(frames.wallBeforeShelf, true, `${label} wall pictures render behind the shelf`);

    const pet = page.locator('[data-decor="dog"]');
    const petBefore = await pet.getAttribute("data-decor-x");
    const petBox = await pet.boundingBox();
    assert.ok(petBox, `${label} pet box`);
    await dragMouse(
      page,
      { x: petBox.x + petBox.width / 2, y: petBox.y + petBox.height / 2 },
      { x: petBox.x + petBox.width / 2 + 36, y: petBox.y + petBox.height / 2 },
    );
    await page.waitForTimeout(400);
    const petAfter = await pet.getAttribute("data-decor-x");
    assert.notEqual(petAfter, petBefore, `${label} pet moves`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-decor="dog"]');
    assert.ok(Math.abs(Number(await page.locator('[data-decor="dog"]').getAttribute("data-decor-x")) - Number(petAfter)) < 0.2, `${label} pet position persists`);

    await page.getByRole("button", { name: "Decorate" }).click();
    await page.getByRole("button", { name: "Linen", exact: true }).click();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: "Close" }).click();
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".room-stage svg");
    await page.getByRole("button", { name: "Decorate" }).click();
    assert.equal(await page.getByRole("button", { name: "Linen", exact: true }).evaluate((node) => node.className.includes("on")), true, `${label} decor choice persists`);
    const locked = page.locator(".decor-card.locked").first();
    assert.ok(await locked.count(), `${label} locked pack item is visible`);
    await locked.scrollIntoViewIfNeeded();
    await locked.click();
    await page.getByText("Previewing").first().waitFor();
    await page.locator(".sheet .pack-preview-banner").getByRole("button", { name: "Clear" }).click();
    await page.getByText("Previewing").first().waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Close" }).click();

    await page.locator(`[data-book-id="${source.id}"]`).click();
    await page.getByRole("button", { name: "4.5" }).click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.waitForTimeout(400);
    await page.locator(`[data-book-id="${source.id}"]`).click();
    await page.getByText("4.5 stars").waitFor();
    await page.getByRole("button", { name: "Focus" }).click();
    await page.locator(".focus-clock").waitFor();
    if (label.startsWith("webkit")) {
      assert.equal(await page.locator(".focus-clock").innerText(), "25:00", `${label} focus opens on the full preset`);
    } else {
      await page.getByRole("button", { name: "Start", exact: true }).click();
      await page.waitForTimeout(1200);
      const focusText = await page.locator(".focus-clock").innerText();
      assert.match(focusText, /24:5[89]|25:00/, `${label} focus countdown stays on real time`);
    }
    console.log(`${label} passed`);
  } finally {
    await browser.close();
  }
}

const failures = [];
if (process.env.ONLY_WEBKIT !== "1") {
  try {
    await run(chromium, "chromium-iphone", true);
  } catch (error) {
    failures.push(error);
    console.error(error);
  }
}
if (process.env.SKIP_WEBKIT !== "1") {
  try {
    await run(webkit, "webkit-iphone", false);
  } catch (error) {
    failures.push(error);
    console.error(error);
  }
}
if (failures.length) process.exit(1);
