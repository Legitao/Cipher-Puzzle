import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFileSync, readdirSync } from "node:fs";

export async function local() {
  const key = crypto.randomUUID();
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      cf: false,
      workers: [
        {
          name: "local",
          modules: [
            "server/worker.js",
            "src/morse.js",
            "src/standings.js",
            "server/puzzles.js",
            "server/normalize.js",
            "server/solutions.js",
          ].map((path) => ({
            type: "ESModule",
            path,
          })),
          compatibilityDate: "2026-12-17",
          d1Databases: ["DB"],
          bindings: { TEACHER_KEY: key },
        },
      ],
    }),
  );
  const db = await mf.getD1Database("DB");
  for (const file of readdirSync("migrations").sort()) {
    const sql = readFileSync("migrations/" + file, "utf8");
    for (const part of sql.split(";")) if (part.trim()) await db.prepare(part).run();
  }
  function client() {
    let cookie = "";
    return async (path, data = {}, status = 200) => {
      const response = await mf.dispatchFetch("https://example.org/api/" + path, {
        headers: { Cookie: cookie, "Content-Type": "application/json" },
        method: "POST",
        body: JSON.stringify(data),
      });
      if (response.headers.has("set-cookie"))
        cookie = response.headers.get("set-cookie").split(";")[0];
      const result = await response.json();
      if (response.status !== status)
        throw Error(
          path +
            " returned " +
            response.status +
            " instead of " +
            status +
            " " +
            JSON.stringify(result),
        );
      return result;
    };
  }
  return { client, db, key, stop: () => mf.dispose(), mf };
}
