import Fastify from "fastify";
import { aiRoutes } from "./modules/ai/ai.routes.ts";
import type { AiService } from "./modules/ai/ai.service.ts";

export function buildApp(deps: { ai: AiService }) {
  const app = Fastify();
  app.register(aiRoutes, { prefix: "/api/ai", ai: deps.ai });
  return app;
}
