import { describe, it, expect } from "vitest";
import { buildApp } from "./app.ts";

describe("GET /api/ai/health", () => {
  it("retorna status up quando o Ollama responde", async () => {
    const app = buildApp({
      ai: {
        checkHealth: async () => ({ status: "up", version: "0.0.0-test" }),
        chatStream: async function* () {},
        generateJson: async () => "{}",
      },
    });

    const res = await app.inject({ method: "GET", url: "/api/ai/health" });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "up", version: "0.0.0-test" });
  });
});
