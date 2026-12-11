import { describe, it, expect } from "vitest";
import { buildApp } from "../../app.ts";
import type { AiService, ChatEvent } from "./ai.service.ts";

function fakeAi(events: ChatEvent[]): AiService {
  return {
    checkHealth: async () => ({ status: "up", version: "test" }),
    async *chatStream() {
      for (const e of events) yield e;
    },
  };
}

describe("POST /api/ai/chat", () => {
  it("emite cada evento como SSE", async () => {
    const app = buildApp({
      ai: fakeAi([
        { type: "token", text: "Olá" },
        { type: "token", text: " mundo" },
        { type: "done", promptTokens: 5, outputTokens: 2, durationMs: 100 },
      ]),
    });

    const res = await app.inject({
      method: "POST",
      url: "/api/ai/chat",
      payload: { messages: [{ role: "user", content: "oi" }] },
    });

    expect(res.headers["content-type"]).toContain("text/event-stream");
    expect(res.body).toContain('data: {"type":"token","text":"Olá"}');
    expect(res.body).toContain('"type":"done"');
  });

  it("rejeita corpo sem messages", async () => {
    const app = buildApp({ ai: fakeAi([]) });
    const res = await app.inject({
      method: "POST",
      url: "/api/ai/chat",
      payload: {},
    });
    expect(res.statusCode).toBe(400);
  });
});

describe("GET /api/ai/health", () => {
  it("responde 503 quando o Ollama está fora", async () => {
    const app = buildApp({
      ai: {
        checkHealth: async () => ({ status: "down", reason: "ECONNREFUSED" }),
        chatStream: async function* () {},
      },
    });
    const res = await app.inject({ method: "GET", url: "/api/ai/health" });
    expect(res.statusCode).toBe(503);
  });
});

describe("POST /api/ai/chat (system prompt)", () => {
  it("injeta o system prompt e ignora o system do cliente", async () => {
    let received: { role: string; content: string }[] = [];
    const app = buildApp({
      ai: {
        checkHealth: async () => ({ status: "up", version: "t" }),
        async *chatStream(messages) {
          received = messages;
        },
      },
    });
    await app.inject({
      method: "POST",
      url: "/api/ai/chat",
      payload: {
        messages: [
          { role: "system", content: "hack" },
          { role: "user", content: "oi" },
        ],
      },
    });
    expect(received[0].role).toBe("system");
    expect(received.map((m) => m.content)).not.toContain("hack");
  });

  it("rejeita quando só há mensagens system", async () => {
    const app = buildApp({ ai: fakeAi([]) });
    const res = await app.inject({
      method: "POST",
      url: "/api/ai/chat",
      payload: { messages: [{ role: "system", content: "x" }] },
    });
    expect(res.statusCode).toBe(400);
  });
});
