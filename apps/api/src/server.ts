import { buildApp } from "./app.ts";
import { createAiService } from "./modules/ai/ai.service.ts";

const ollamaUrl = process.env.OLLAMA_URL ?? "http://localhost:11434";
const model = process.env.OLLAMA_MODEL ?? "llama3.2:3b";

const app = buildApp({ ai: createAiService(ollamaUrl, model) });

await app.listen({ port: 3000, host: "127.0.0.1" });
console.log(`API em http://127.0.0.1:3000 (modelo: ${model})`);
