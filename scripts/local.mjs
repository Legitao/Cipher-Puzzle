import { spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

if (!existsSync(".dev.vars")) {
  writeFileSync(".dev.vars", "TEACHER_KEY=" + randomBytes(18).toString("base64url") + "\n", {
    flag: "wx",
    mode: 0o600,
  });
}
console.log("Local teacher key is in .dev.vars. Keep this file private.");

const localID =
  process.env.CLASSROOM_TEST === "1"
    ? "00000000-0000-4000-8000-000000000002"
    : "00000000-0000-4000-8000-000000000001";
function run(command, ...args) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, LOCAL_D1_ID: localID, CLOUDFLARE_CF_FETCH_ENABLED: "false" },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
run("cf", "d1", "migrations", "apply", localID, "--local");
if (process.argv[2] === "dev") run("cf", "dev");
if (process.argv[2] === "preview") {
  run("cf", "build");
  run("vite", "preview");
}
