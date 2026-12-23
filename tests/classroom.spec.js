import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import AxeBuilder from "@axe-core/playwright";
import { solve, codebook } from "./solve.js";
import {
  readPuzzle,
  fillPuzzle,
  titles,
  submitLabel,
  topics as knowledgeTopics,
  noBases,
  workedAnswer,
} from "./browser-puzzles.js";

const key = () => parseEnv(readFileSync(".dev.vars", "utf8")).TEACHER_KEY;
const button = (page, name) => page.getByRole("button", { name, exact: true });
async function verifyKnowledge(page, i) {
  const panel = page.locator("#knowledge");
  await expect(button(page, "CS guide")).toHaveCount(0);
  await expect(page.locator("#guide")).toHaveCount(0);
  await expect(button(page, "How it works")).toHaveCount(0);
  await expect(
    page.locator('[aria-controls="knowledge"], #knowledge button, #knowledge details'),
  ).toHaveCount(0);
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("heading")).toHaveText(knowledgeTopics[i]);
  await expect(panel.getByText("How it works", { exact: true })).toBeVisible();
  for (const topic of knowledgeTopics)
    if (topic !== knowledgeTopics[i]) await expect(panel).not.toContainText(topic);
  await expect(panel.locator(".guideExample")).toBeVisible();
  const letters = Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  await expect(page.locator(".question")).not.toContainText(noBases);
  if (i === 0) {
    await expect(panel.locator(".morseChart b")).toHaveText(letters);
    await expect(panel.locator(".morseChart code")).toHaveText(
      codebook.map((s) => s.replaceAll(".", "•").replaceAll("-", "−")),
    );
    await expect(page.locator(".incomingMorse code")).toHaveCount(4);
    await expect(panel).toContainText("SOS");
  }
  if (i === 1) {
    await expect(page.locator(".signalWorkbench .inputBits code")).toHaveCount(8);
    await expect(page.locator(".signalWorkbench .maskBits code")).toHaveCount(8);
    await expect(page.locator(".signalWorkbench .switches button")).toHaveCount(16);
    await expect(page.locator(".rotateRule")).toHaveText(/Rotate (left|right) by 2/);
    await expect(page.locator(".signalWorkbench .wrapBits")).toHaveCount(2);
    await expect(page.locator(".signalWorkbench .flip")).toHaveCount(4);
    await expect(panel).toContainText("0101");
    await expect(panel).toContainText("0110");
    await expect(panel.locator(".guideExample")).toContainText("left by two");
    await expect(panel.locator(".guideExample")).toContainText("0011");
    await expect(page.locator("#answer,.reports")).toHaveCount(0);
  }
  if (i === 2) {
    await expect(panel.locator(".railDemo b")).toHaveText([..."WEATHER"]);
    await expect(panel).toContainText("WHETEAR");
    await expect(page.locator(".reportWord code")).toHaveCount(8);
  }
  if (i === 3 || i === 5) await expect(panel.locator(".letterStrip b")).toHaveText(letters);
  if (i === 3) await expect(panel).toContainText("BOX becomes ERA");
  if (i === 4) {
    await expect(page.locator(".flightPlan strong")).toHaveCount(6);
    await expect(page.locator(".droneStart")).toHaveCount(1);
    await expect(panel).toContainText("a quarter turn");
  }
  if (i === 5) {
    await expect(panel.locator(".radioSteps li")).toHaveCount(2);
    await expect(panel).toContainText("NOCR");
  }
}
async function verifyKnowledgeLayout(page) {
  const layout = await page.evaluate(() => {
    const bounds = (selector) => document.querySelector(selector).getBoundingClientRect();
    const title = bounds(".puzzleHeading .kicker");
    const hint = bounds(".puzzleHeading .hint");
    const prompt = bounds(".question > p:first-child");
    const panel = bounds("#knowledge");
    const data = bounds("#knowledge + *");
    const overflow = [...document.querySelectorAll("#knowledge, #knowledge *, .puzzleHeading")]
      .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2)
      .map((el) => el.className || el.tagName);
    return {
      order: prompt.bottom <= panel.top && panel.bottom <= data.top,
      fits: title.right <= hint.left && title.bottom <= hint.bottom + 1,
      overflow,
    };
  });
  expect.soft(layout).toEqual({ order: true, fits: true, overflow: [] });
}
async function noOverflow(page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(1);
}
async function axe(page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect
    .soft(violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]))
    .toEqual([]);
}
async function shot(page, name) {
  if (!process.env.SHOTS) return;
  await page.evaluate(() => document.fonts.ready);
  if (name === "route" || name === "signal") await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: process.env.SHOTS + "/" + name + ".png", fullPage: true });
}
async function join(page, room, ticket, name) {
  await page.goto("/#join/" + room);
  await expect(page.getByLabel("Session code")).toHaveValue(room);
  await page.getByLabel("Team code").fill(ticket);
  await page.getByLabel("Team name").fill(name);
  await button(page, "Join session").click();
  await expect(page.getByRole("heading", { name: "You're in, " + name + "!" })).toBeVisible();
}
async function login(page) {
  await page.goto("/#teacher");
  await page.getByLabel("Teacher key").fill(key());
  await button(page, "Sign in").click();
  await expect(button(page, "New session")).toBeVisible();
}

test("English join page and on-screen CS guide scale from phone to laptop", async ({ page }) => {
  await page.goto("/");
  await expect(button(page, "Join session")).toBeVisible();
  await axe(page);
  for (const width of [320, 375, 390, 412, 600, 768, 901, 1024, 1366, 1600]) {
    await page.setViewportSize({ width, height: width >= 900 ? 768 : 844 });
    await noOverflow(page);
    if ([390, 1366].includes(width)) await shot(page, "entry" + width);
  }
  await button(page, "CS guide").click();
  await expect(button(page, "Print CS guide")).toHaveCount(0);
  await expect(page.getByRole("dialog").getByRole("heading", { level: 3 })).toHaveText(
    knowledgeTopics.map((t, i) => String(i + 1) + t),
  );
  await expect(page.locator("#guide .guideExample")).toHaveCount(6);
  await expect(page.locator("#guide .morseChart b")).toHaveCount(26);
  await expect(page.locator("#guide .railDemo b")).toHaveText([..."WEATHER"]);
  await expect(page.locator("#guide")).not.toContainText(noBases);
  for (const width of [320, 375, 768, 1366]) {
    await page.setViewportSize({ width, height: 768 });
    await noOverflow(page);
    const guide = page.locator("#guide");
    expect(await guide.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(
      1,
    );
    if (width === 375 || width === 1366) await shot(page, "guide" + width);
  }
  await axe(page);
  await page.keyboard.press("Escape");
  await expect(button(page, "CS guide")).toBeFocused();
});

test("two teams, laptop teacher, live projector, hints, reload, grading and early close", async ({
  page,
  browser,
  baseURL,
}) => {
  const failures = [];
  const phone = await (
    await browser.newContext({
      baseURL,
      viewport: { width: 375, height: 812 },
      isMobile: true,
      hasTouch: true,
    })
  ).newPage();
  const tablet = await (
    await browser.newContext({ baseURL, viewport: { width: 768, height: 1024 }, hasTouch: true })
  ).newPage();
  for (const p of [page, phone, tablet]) p.on("pageerror", (e) => failures.push(e.message));
  await login(page);
  await button(page, "New session").click();
  await page.getByLabel("Number of teams").fill("3");
  await button(page, "Create session").click();
  const qr = page.getByAltText("Scan to join this session");
  await expect(qr).toBeVisible();
  const room = page.url().split("/").at(-1);
  const png = PNG.sync.read(Buffer.from((await qr.getAttribute("src")).split(",")[1], "base64"));
  expect(jsQR(Uint8ClampedArray.from(png.data), png.width, png.height)?.data).toBe(
    baseURL + "/#join/" + room,
  );
  await expect(button(page, "Start session")).toBeDisabled();
  await button(page, "Team codes").click();
  await expect(page.locator(".ticket")).toHaveCount(3);
  const tickets = await page.locator(".ticket b").allTextContents();
  if (process.env.SHOTS)
    await page.pdf({
      path: process.env.SHOTS + "/cards.pdf",
      format: "A4",
      margin: { top: "12mm", bottom: "12mm", left: "14mm", right: "14mm" },
    });
  await page.keyboard.press("Escape");
  await Promise.all([
    join(phone, room, tickets[0], "Blue Orbit"),
    join(tablet, room, tickets[1], "Fireflies"),
  ]);
  await shot(phone, "waiting");
  await expect(page.getByText("Fireflies")).toBeVisible();
  await shot(page, "teacher");
  await page.getByRole("link", { name: "Preview puzzles" }).click();
  await expect(page.locator("#previewTitle")).toHaveText(titles[0]);
  await page.getByRole("link", { name: "Back to dashboard" }).click();
  await expect(page).toHaveURL(baseURL + "/#teacher/" + room);
  await expect(page.getByText("Fireflies")).toBeVisible();
  await expect(button(page, "Start session")).toBeEnabled();
  await axe(page);
  const popup = page.waitForEvent("popup");
  await page.getByRole("link", { name: "Projector" }).click();
  const project = await popup;
  await expect(project.getByText("Fireflies")).toBeVisible();
  for (const ticket of tickets) await expect(project.locator("body")).not.toContainText(ticket);
  await expect(project.getByText("Preview puzzles")).toHaveCount(0);
  await expect(phone.getByText("Preview puzzles")).toHaveCount(0);
  await shot(project, "projector-lobby");
  await button(project, "Start session").click();
  await button(project, "Start now").click();
  await expect(phone.locator(".challenge h1")).toHaveText(titles[0]);
  await expect(tablet.locator(".challenge h1")).toHaveText(titles[0]);
  await verifyKnowledge(tablet, 0);
  await verifyKnowledgeLayout(tablet);
  await expect(phone.locator(".timer")).toHaveText(/^(09:5[0-9]|10:00)$/);
  await verifyKnowledge(phone, 0);
  expect(await phone.locator("#knowledge").textContent()).toBe(
    await tablet.locator("#knowledge").textContent(),
  );
  const original = await readPuzzle(phone, 0);
  expect(original).not.toEqual(await readPuzzle(tablet, 0));
  await phone.locator("#answer").fill("2345");
  await expect(button(phone, "Check answer")).toBeDisabled();
  await phone.locator("#answer").fill("ZZZZ");
  await button(phone, "Check answer").click();
  await expect(phone.getByRole("alert")).toContainText("Not quite");
  await phone.reload();
  await expect(phone.locator(".incomingMorse")).toBeVisible();
  expect(await readPuzzle(phone, 0)).toEqual(original);
  await shot(tablet, "tablet");
  let filename;
  const submitted = [];
  for (let i = 0; i < 6; i++) {
    await expect(phone.getByText("Puzzle " + (i + 1) + " of 6")).toBeVisible();
    await expect(phone.locator(".challenge h1")).toHaveText(titles[i]);
    const before = await phone.locator(".status .badge").textContent();
    await verifyKnowledge(phone, i);
    if (i === 2) {
      expect((await readPuzzle(phone, i)).data.report).toMatch(/^[A-Z]{8}$/);
      expect(
        await phone.evaluate(() =>
          Object.keys(sessionStorage).filter((k) => k.startsWith("signal:")),
        ),
      ).toEqual([]);
    }
    if (i === 3) expect((await readPuzzle(phone, i)).data.station).toEqual(submitted[0]);
    await expect(phone.locator(".status .badge")).toHaveText(before);
    await expect(button(phone, "Hint (−2 pts)")).toBeVisible();
    await expect(phone.locator("#hint")).toHaveCount(0);
    for (const width of [320, 681, 768, 1366, 375]) {
      await phone.setViewportSize({ width, height: width === 375 ? 812 : 800 });
      await noOverflow(phone);
      await verifyKnowledgeLayout(phone);
      const clipped = await phone
        .locator(".question *")
        .evaluateAll((nodes) =>
          nodes
            .filter(
              (n) =>
                n.clientWidth > 0 && n.scrollWidth > n.clientWidth + 2 && n.tagName !== "INPUT",
            )
            .map((n) => [n.className || n.tagName, n.scrollWidth, n.clientWidth]),
        );
      expect.soft(clipped, "Stage " + (i + 1) + " width " + width).toEqual([]);
      if (width === 1366) await shot(phone, "desktop" + i);
      if (width === 320) await shot(phone, "narrow" + i);
    }
    await shot(phone, "knowledge" + i);
    await axe(phone);

    if (i === 1) {
      const cells = phone.locator(".signalWorkbench .switches button");
      const puzzle = await readPuzzle(phone, 1);
      const [turned, out] = solve(puzzle).split("/");
      await expect(button(phone, "Check signal")).toBeDisabled();
      await expect(button(phone, "Reset")).toBeDisabled();
      await cells.nth(0).tap();
      await expect(cells.nth(0)).toHaveAccessibleName("Rotated bit 1, value 1");
      await expect(cells.nth(0)).toHaveAttribute("aria-pressed", "true");
      await expect(button(phone, "Check signal")).toBeDisabled();
      await cells.nth(8).tap();
      await expect(cells.nth(8)).toHaveAccessibleDescription(
        "Rotated bit 1, mask " + puzzle.data.mask[0],
      );
      await expect(button(phone, "Check signal")).toBeEnabled();
      await phone.reload();
      await expect(cells.nth(8)).toHaveAttribute("aria-pressed", "true");
      await expect(cells.nth(0)).toHaveAttribute("aria-pressed", "true");
      await expect(cells.nth(8)).toHaveAccessibleName("Corrected bit 1, value 1");
      await button(phone, "Reset").click();
      await expect(cells).toHaveText(Array(16).fill("0"));
      await expect(button(phone, "Check signal")).toBeDisabled();
      await fillPuzzle(phone, 1, turned + "/" + (out[0] === "0" ? "1" : "0") + out.slice(1));
      await button(phone, "Check signal").click();
      await expect(phone.getByRole("alert")).toContainText("Not quite");
      await expect(phone.locator(".badge")).toHaveText("10 pts");
      await expect(phone.locator(".reportWord")).toHaveCount(0);
    }
    if (i === 2) {
      await expect(phone.locator(".badge")).toHaveText("20 pts");
      await button(phone, "Hint (−2 pts)").click();
      await expect(phone.getByRole("dialog")).toContainText(
        "A hint costs 2 points, and you only get one per puzzle.",
      );
      await phone.keyboard.press("Escape");
      await expect(phone.locator(".badge")).toHaveText("20 pts");
      await button(phone, "Hint (−2 pts)").click();
      await button(phone, "Reveal hint").click();
      await expect(phone.locator("#hint")).toContainText("The top rail");
      await phone.reload();
      await verifyKnowledge(phone, i);
      await expect(phone.locator("#hint")).toBeVisible();
      await expect(phone.locator(".badge")).toHaveText("18 pts");
      await shot(phone, "hint");
    }
    if (i === 4) {
      const cells = phone.locator(".flightMap button");
      await expect(cells).toHaveCount(25);
      const { grid } = (await readPuzzle(phone, 4)).data;
      const n = grid.slice(0, 2).includes("@") ? 5 : 0;
      await expect(button(phone, "Reset")).toBeDisabled();
      await expect(button(phone, "Check route")).toBeDisabled();
      await cells.nth(n).focus();
      await phone.keyboard.press("ArrowRight");
      await expect(cells.nth(n + 1)).toBeFocused();
      await phone.keyboard.press("Space");
      await expect(cells.nth(n + 1)).toHaveAttribute("aria-pressed", "true");
      await expect(phone.locator(".flightPlan code").first()).toHaveText(grid[n + 1]);
      await cells.nth(n).tap();
      await expect(phone.locator(".flightPlan code").nth(1)).toHaveText(grid[n]);
      await button(phone, "Undo").click();
      await expect(cells.nth(n)).toHaveAttribute("aria-pressed", "false");
      await expect(cells.nth(n + 1)).toHaveAttribute("aria-pressed", "true");
      await button(phone, "Reset").click();
      await expect(cells.nth(n + 1)).toHaveAttribute("aria-pressed", "false");
      await cells.nth(n).tap();
      await phone.reload();
      await expect(cells.nth(n)).toHaveAttribute("aria-pressed", "true");
      await expect(phone.locator(".badge")).toHaveText("38 pts");
      await expect(button(phone, "Check route")).toBeDisabled();
    }
    await expect(phone.locator(".worked")).toHaveCount(0);
    if (i === 5) {
      filename = (await readPuzzle(phone, 5)).data.image;
      expect(
        await phone.evaluate(() =>
          Object.keys(sessionStorage).filter((k) => k.startsWith("route:")),
        ),
      ).toEqual([]);
      await phone.locator("#answer").fill("ABC");
      await expect(button(phone, "Send request")).toBeDisabled();
      await phone.locator("#answer").fill("ZZZZ");
      await button(phone, "Send request").click();
      await expect(phone.getByRole("alert")).toContainText("Not quite");
      await expect(phone.locator(".recovered")).toHaveCount(0);
    }
    const answer = await fillPuzzle(phone, i);
    submitted.push(answer);
    if (i === 4) {
      await expect(phone.locator(".flightPlan code")).toHaveText([...answer]);
      await expect(phone.locator(".flightControls")).toContainText(answer);
      await expect(button(phone, "Check route")).toBeEnabled();
      for (const [j, letter] of Array.from(answer).entries()) {
        await expect(
          phone.getByRole("button", { name: new RegExp("^" + letter + ", row ") }),
        ).toHaveAccessibleName(new RegExp("move " + (j + 1) + " of 6$"));
      }
      await shot(phone, "route");
      await axe(phone);
    }

    await expect(phone.locator("#knowledge")).toBeVisible();
    if (i === 1) {
      await expect(phone.locator(".switches button")).toHaveText([...answer.replace("/", "")]);
      await axe(phone);
      await shot(phone, "signal");
    } else if (i !== 4) await expect(phone.locator("#answer")).toHaveValue(answer);
    if (i === 5) await phone.locator("#answer").fill(answer.toLowerCase().split("").join(" "));
    await button(phone, submitLabel(i)).click();
  }
  await expect(phone.getByRole("heading", { name: "You got the photo!" })).toBeVisible();
  await expect(phone.locator("#knowledge")).toHaveCount(0);
  await expect(phone.locator(".recovered")).toContainText(filename + ".RAW");
  await expect
    .poll(() => phone.locator(".recovered img").evaluate((img) => img.naturalWidth))
    .toBeGreaterThan(200);
  await axe(phone);
  await expect(phone.locator(".total")).toHaveText("58 pts");
  await expect(phone.locator(".finalPoints")).toHaveText(
    "Final points: 6 (includes 1 bonus point for finishing first)",
  );
  await shot(phone, "complete");
  await expect(project.getByRole("row", { name: /Blue Orbit/ })).toContainText("58");
  await shot(project, "projector");
  await expect(page.getByRole("row", { name: /Blue Orbit/ })).toContainText("58");
  await shot(page, "standings");
  await page.setViewportSize({ width: 375, height: 812 });
  await noOverflow(page);
  await shot(page, "mobileTeacher");
  await page.setViewportSize({ width: 1280, height: 800 });
  await button(page, "End session").click();
  await button(page, "End now").click();
  await expect(project.getByText("Final standings")).toBeVisible();
  await expect(tablet.getByRole("heading", { name: "The session is over" })).toBeVisible({
    timeout: 8000,
  });
  await expect(tablet.locator(".finalPoints")).toHaveText("Final points: 1");
  await expect(page.getByRole("columnheader", { name: "Final" })).toBeVisible();
  await expect(
    page
      .getByRole("row", { name: /Blue Orbit/ })
      .locator("td")
      .last(),
  ).toHaveText("6+1 bonus");
  await expect(
    page
      .getByRole("row", { name: /Fireflies/ })
      .locator("td")
      .last(),
  ).toHaveText("1");
  await expect(project.getByRole("columnheader", { name: "Final" })).toHaveCount(0);
  for (const width of [320, 375, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await noOverflow(page);
    await shot(page, "final" + width);
  }
  await button(tablet, "Back to join screen").click();
  await expect(button(tablet, "Join session")).toBeVisible();
  await project.close();
  await button(page, "Delete session").click();
  await button(page, "Delete permanently").click();
  await expect(button(page, "Delete permanently")).toBeHidden();
  await button(page, "Sign out").click();
  await expect(button(page, "Sign in")).toBeVisible();
  expect(failures).toEqual([]);
  await phone.context().close();
  await tablet.context().close();
});

test("laptop keyboard, interrupted submission and resuming on a replacement device", async ({
  page,
  browser,
  baseURL,
}) => {
  await login(page);
  await button(page, "New session").click();
  await page.getByLabel("Number of teams").fill("1");
  await button(page, "Create session").click();
  await button(page, "Team codes").click();
  const room = page.url().split("/").at(-1);
  const ticket = await page.locator(".ticket b").textContent();
  await page.keyboard.press("Escape");
  const old = await browser.newContext({ baseURL, viewport: { width: 1366, height: 768 } });
  const fresh = await browser.newContext({ baseURL, viewport: { width: 412, height: 890 } });
  const laptop = await old.newPage(),
    phone = await fresh.newPage();
  try {
    await join(laptop, room, ticket, "North Star");
    await button(page, "Start session").click();
    await button(page, "Start now").click();
    await expect(laptop.locator(".challenge h1")).toHaveText(titles[0]);
    const field = laptop.locator("#answer");
    const answer = solve(await readPuzzle(laptop, 0));
    await field.fill(answer);
    await old.setOffline(true);
    await field.press("Enter");
    await expect(laptop.getByText(/Connection interrupted/).first()).toBeVisible();
    await old.setOffline(false);
    await field.press("Enter");
    await expect(laptop.locator(".challenge h1")).toHaveText(titles[1]);
    const sameSignal = await readPuzzle(laptop, 1);
    const [rotation, correction] = solve(sameSignal).split("/");
    const cells = laptop.locator(".signalWorkbench .switches button");
    await cells.first().focus();
    await laptop.keyboard.press("ArrowRight");
    await expect(cells.nth(1)).toBeFocused();
    await laptop.keyboard.press("Space");
    await expect(cells.nth(1)).toHaveAttribute("aria-pressed", "true");
    await laptop.keyboard.press("Home");
    await laptop.keyboard.type(rotation);
    await expect(cells.nth(7)).toBeFocused();
    await laptop.keyboard.press("ArrowDown");
    await expect(cells.nth(15)).toBeFocused();
    await laptop.keyboard.press("Home");
    await laptop.keyboard.type(correction);
    await expect(cells).toHaveText([...(rotation + correction)]);
    await expect(button(laptop, "Check signal")).toBeEnabled();
    await button(page, "Team codes").click();
    await button(page, "Replace code for North Star").click();
    await button(page, "Replace code").click();
    const newTicket = page.locator(".ticket b");
    await expect(newTicket).toHaveText(/^[A-Z2-9]{6}$/);
    await phone.goto("/#join/" + room);
    await phone.getByLabel("Team code").fill(await newTicket.textContent());
    await phone.getByLabel("Team name").fill("North Star");
    await button(phone, "Join session").click();
    await expect(phone.locator(".signalWorkbench")).toBeVisible();
    expect(await readPuzzle(phone, 1)).toEqual(sameSignal);
    await expect(phone.locator(".signalWorkbench .switches button")).toHaveText(
      Array(16).fill("0"),
    );
    await expect(phone.locator(".badge")).toContainText("10 pts");
    await laptop.reload();
    await expect(button(laptop, "Join session")).toBeVisible();
    await page.keyboard.press("Escape");
    await button(page, "End session").click();
    await button(page, "End now").click();
    await button(page, "Delete session").click();
    await button(page, "Delete permanently").click();
    await expect(button(page, "Delete permanently")).toBeHidden();
  } finally {
    await old.close();
    await fresh.close();
  }
});

test("teacher preview can jump, check, reveal, and replace all six examples without a session", async ({
  page,
}) => {
  const traffic = [];
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("request", (req) => {
    const path = new URL(req.url()).pathname;
    if (path.startsWith("/api/")) traffic.push(path);
  });
  await page.goto("/#teacher/preview");
  await expect(page.getByLabel("Teacher key")).toBeVisible();
  await expect(page.locator(".jump,.worked,.question")).toHaveCount(0);
  await page.getByLabel("Teacher key").fill(key());
  await button(page, "Sign in").click();
  await expect(page.getByRole("heading", { name: "Puzzle preview" })).toBeVisible();
  await expect(page.locator(".timer,.ticket,.board")).toHaveCount(0);
  await expect(page.locator(".jump button")).toHaveCount(6);
  await expect(page.locator(".attemptCount")).toHaveText("0/6 solved");
  await expect(button(page, "Previous")).toBeDisabled();
  await expect(page.locator("#solution")).toBeHidden();
  await shot(page, "preview");
  await axe(page);

  const jump = (i) => page.locator(".jump button").nth(i).click();
  await page.locator("#answer").fill("ZZZZ");
  await button(page, "Check answer").click();
  await expect(page.getByRole("status")).toContainText("didn’t match");
  await button(page, "Next puzzle").click();
  await expect(page.locator("#previewTitle")).toHaveText(titles[1]);
  const toggle = page.locator(".signalWorkbench .switches button").first();
  await toggle.click();
  await button(page, "Previous").click();
  await expect(page.locator("#answer")).toHaveValue("ZZZZ");
  await jump(4);
  const cell = page.locator(".flightMap button:not(.droneStart)").first();
  const changed = "true";
  await cell.click();
  await verifyKnowledge(page, 4);
  await expect(cell).toHaveAttribute("aria-pressed", changed);
  await jump(5);
  await expect(page.locator("#previewTitle")).toHaveText(titles[5]);
  await jump(4);
  await expect(cell).toHaveAttribute("aria-pressed", changed);
  expect(
    await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith("route:"))),
  ).toEqual([]);
  const allQuestions = [];
  for (let i = 0; i < 6; i++) {
    await jump(i);
    await expect(page.locator("#previewTitle")).toHaveText(titles[i]);
    await expect(page.locator("#solution")).toBeHidden();
    await expect(page.locator("#previewHint")).toBeHidden();
    await verifyKnowledge(page, i);
    await expect(page.locator("#previewHint")).toBeHidden();
    await expect(page.locator("#solution")).toBeHidden();
    if (i === 1) {
      await expect(toggle).toHaveAttribute("aria-pressed", "true");
      expect(
        await page.evaluate(() =>
          Object.keys(sessionStorage).filter((k) => k.startsWith("signal:")),
        ),
      ).toEqual([]);
    }
    await button(page, "Show hint").click();
    await expect(page.locator("#previewHint")).toBeVisible();
    await expect(page.locator("#knowledge")).toBeVisible();
    if (i === 1) await expect(page.locator("#previewHint")).toContainText("The rotated row");
    if (i === 2) await expect(page.locator("#previewHint")).toContainText("top rail");
    if (i === 5) await expect(page.locator("#previewHint")).toContainText("Caesar shift");
    await button(page, "Hide hint").click();
    const question = await readPuzzle(page, i);
    allQuestions.push(question);
    const answer = solve(question);
    await button(page, "Show solution").click();
    await expect(page.locator(".worked")).toBeVisible();
    const result = page.locator(".worked h3");
    await expect(result).toHaveText(workedAnswer(i, answer));
    if (i === 1) {
      await expect(page.locator(".worked")).toContainText(answer.split("/")[0]);
      await expect(page.locator(".worked")).toContainText(answer.split("/")[1]);
    }
    if (i === 5) await expect(page.locator(".worked")).toContainText("shifted ID");
    for (const width of [320, 375, 681, 768, 1021, 1161, 1366]) {
      await page.setViewportSize({ width, height: 800 });
      await noOverflow(page);
      await verifyKnowledgeLayout(page);
      if (width === 375 || width === 1366) await shot(page, "worked" + i + "-" + width);
    }
    await expect(page.locator(".worked")).not.toContainText(noBases);
    await axe(page);
    if (i === 2) {
      const rechecked = page.waitForResponse((r) => r.url().endsWith("/api/teacher/preview"));
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      const response = await rechecked;
      expect(await response.json()).toEqual({ authorized: true });
      await expect(page.locator("#solution")).toBeVisible();
      expect(await readPuzzle(page, i)).toEqual(question);
    }
    await button(page, "Hide solution").click();
    if (i === 1) {
      const flipped = (answer[0] === "1" ? "0" : "1") + answer.slice(1);
      await fillPuzzle(page, i, flipped);
      await button(page, submitLabel(i)).click();
      await expect(page.locator(".previewChallenge .error")).toContainText("didn’t match");
      await expect(page.locator(".attemptCount")).toHaveText("1/6 solved");
    }
    await fillPuzzle(page, i, answer);
    await button(page, submitLabel(i)).click();
    await expect(page.locator(".previewChallenge .success")).toContainText("Correct!");
    await expect(page.locator(".attemptCount")).toHaveText(i + 1 + "/6 solved");
  }
  await expect(page.locator(".recovered")).toBeVisible();
  await button(page, "Show solution").click();
  await button(page, "New sample").click();
  await expect(page.locator("#previewTitle")).toHaveText(titles[0]);
  await expect(page.locator("#answer")).toHaveValue("");
  await verifyKnowledge(page, 0);
  await expect(page.locator(".attemptCount")).toHaveText("0/6 solved");
  await expect(page.locator("#solution")).toBeHidden();
  const fresh = [];
  for (let i = 0; i < 6; i++) {
    await jump(i);
    if (i === 1)
      await expect(page.locator(".signalWorkbench .switches button")).toHaveText(
        Array(16).fill("0"),
      );
    fresh.push(await readPuzzle(page, i));
  }
  expect(fresh).not.toEqual(allQuestions);
  expect(failures).toEqual([]);
  expect([...new Set(traffic)].sort()).toEqual(["/api/login", "/api/teacher/preview"]);
  const logout = await page.request.post("/api/teacher/logout", { data: {} });
  expect(logout.ok()).toBe(true);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByLabel("Teacher key")).toBeVisible();
  await expect(page.locator(".jump,.worked,.question")).toHaveCount(0);
});
