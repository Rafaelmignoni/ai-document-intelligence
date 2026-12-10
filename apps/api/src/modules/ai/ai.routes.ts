import type { FastifyPluginAsync } from "fastify";
import type { AiService } from "./ai.service.ts";

export const aiRoutes: FastifyPluginAsync<{ ai: AiService }> = async (
  app,
  { ai },
) => {
  app.get("/health", async () => ai.checkHealth());
};
