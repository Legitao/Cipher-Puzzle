import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { solve } from "./solve.js";

test("large class projection paginates while the teacher sees all standings", async ({
  page,
  playwright,
  baseURL,
}) => {
  const admin = page.request;
  const action = async (path, data = {}, context = admin) => {
    const response = await context.post("/api/" + path, { data });
    expect(response.ok(), path + " " + response.status()).toBeTruthy();
    return response.json();
  };
  const students = [];
  await action("login", { key: parseEnv(readFileSync(".dev.vars", "utf8")).TEACHER_KEY });
  const room = await action("teacher/create", { count: 32 });
  try {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/#teacher/" + room.code);
    await page.getByRole("button", { name: "Team codes" }).click();
    if (process.env.SHOTS)
      await page.pdf({
        path: process.env.SHOTS + "/32.pdf",
        format: "A4",
        margin: { top: "12mm", bottom: "12mm", left: "14mm", right: "14mm" },
      });
    await page.keyboard.press("Escape");
    const { teams } = await action("teacher/view", room);
    const names = [
      "Byte Club",
      "Orbit",
      "Puzzle Pirates",
      "Cipher Crew",
      "Team Delta",
      "The Decoders",
      "Fireflies",
      "Logic Legends",
      "Yellow Jackets",
      "Algorithm Explorers",
    ];
    for (const [index, name] of names.entries()) {
      const student = await playwright.request.newContext({ baseURL });
      students.push(student);
      await action("join", { ...room, name, ticket: teams[index].ticket }, student);
    }
    await page.goto("/#project/" + room.code);
    await expect(page.locator(".names span")).toHaveCount(6);
    await page.getByRole("button", { name: "Pause rotation" }).click();
    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.locator(".names span")).toHaveCount(4);
    await action("teacher/start", room);
    await Promise.all(
      students.map(async (student, i) => {
        let row = await action("team", {}, student);
        if (i % 3 === 0) row = await action("hint", { revision: row.revision }, student);
        for (let k = 0; k < Math.max(0, 5 - Math.floor(i / 2)); k++) {
          row = await action(
            "answer",
            { revision: row.revision, answer: solve(row.puzzle) },
            student,
          );
        }
      }),
    );
    await expect(page.locator(".board tbody tr")).toHaveCount(8);
    await expect(page.getByText("50", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Pause rotation" }).click();
    await page.mouse.move(1, 1);
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + "/large.png", fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
      720,
    );
    await page.getByRole("button", { name: "Resume rotation" }).click();
    await expect(page.locator(".board tbody tr")).toHaveCount(2, { timeout: 9500 });
    await page.goto("/#teacher/" + room.code);
    await expect(page.locator(".board tbody tr")).toHaveCount(10);
    await page.setViewportSize({ width: 320, height: 710 });
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(320);
  } finally {
    await Promise.all(students.map((c) => c.dispose()));
    await action("teacher/end", room);
    await action("teacher/delete", room);
  }
});
