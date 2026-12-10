import { buildApp } from "./app.ts";
import { createAiService } from "./modules/ai/ai.service.ts";

const ollamaUrl = process.env.OLLAMA_URL ?? "http://localhost:11434";
const app = buildApp({ ai: createAiService(ollamaUrl) });

await app.listen({ port: 3000, host: "127.0.0.1" });
console.log("API em http://127.0.0.1:3000");
