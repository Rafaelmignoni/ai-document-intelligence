import type { FastifyPluginAsync } from "fastify";
import type { AiService, ChatMessage } from "./ai.service.ts";
import { buildMessages } from "./prompts.ts";
import { extractContract } from "./extraction.service.ts";

type ChatBody = { messages: ChatMessage[] };

export const aiRoutes: FastifyPluginAsync<{ ai: AiService }> = async (
  app,
  { ai },
) => {
  app.get("/health", async (_req, reply) => {
    const health = await ai.checkHealth();
    return reply.code(health.status === "up" ? 200 : 503).send(health);
  });

  app.post<{ Body: { text?: string } }>("/extract", async (req, reply) => {
    const text = req.body?.text;
    if (typeof text !== "string" || !text.trim() || text.length > 20_000) {
      return reply.code(400).send({ error: "text é obrigatório (máx. 20000 caracteres)" });
    }
    try {
      const result = await extractContract(ai, text);
      if (!result.ok) return reply.code(422).send(result);
      return result;
    } catch (err) {
      return reply.code(502).send({ error: `falha ao chamar o Ollama: ${String(err)}` });
    }
  });

  app.post<{ Body: ChatBody }>("/chat", async (req, reply) => {
    const { messages } = req.body ?? {};
    if (!Array.isArray(messages)) {
      return reply.code(400).send({ error: "messages é obrigatório" });
    }
    // Servidor decide o system prompt; descarta o "system" do cliente.
    const finalMessages = buildMessages(messages);
    if (finalMessages.length < 2) {
      return reply.code(400).send({ error: "messages é obrigatório" });
    }

    reply.hijack(); // assumimos a resposta: o Fastify não deve responder de novo

    reply.raw.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      connection: "keep-alive",
      "x-accel-buffering": "no", // impede proxy (nginx) de bufferizar
    });

    // Elo da cadeia de cancelamento: cliente desconectou -> aborta o Ollama.
    const controller = new AbortController();
    // Escuta a RESPOSTA, não a requisição: req "close" dispara quando o corpo
    // termina de ser lido, não quando o cliente desconecta.
    reply.raw.on("close", () => {
      if (!reply.raw.writableFinished) controller.abort();
    });

    try {
      for await (const event of ai.chatStream(finalMessages, controller.signal)) {
        if (controller.signal.aborted) break;
        reply.raw.write(`data: ${JSON.stringify(event)}\n\n`);
      }
    } finally {
      reply.raw.end();
    }
  });
};
