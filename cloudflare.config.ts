import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "codebreaker-challenge",
    compatibilityDate: "2026-12-22",
    entrypoint: "./server/worker.js",
    env: {
      TEACHER_KEY: bindings.secret(),
      DB: bindings.d1({ name: "codebreaker-classroom", id: process.env.LOCAL_D1_ID }),
    },
    observability: {
      enabled: true,
      redactQueryString: true,
      traces: { enabled: true, headSamplingRate: 0.05 },
    },
  },
});
