export type OllamaHealth =
  | { status: "up"; version: string }
  | { status: "down"; reason: string };

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

/** Eventos do nosso domínio — não os do Ollama. */
export type ChatEvent =
  | { type: "token"; text: string }
  | {
      type: "done";
      promptTokens: number;
      outputTokens: number;
      durationMs: number;
    }
  | { type: "error"; message: string };

export type AiService = {
  checkHealth(): Promise<OllamaHealth>;
  /** Resposta inteira (sem streaming), com saída restrita a um JSON Schema. */
  generateJson(messages: ChatMessage[], schema: object): Promise<string>;
  chatStream(
    messages: ChatMessage[],
    signal: AbortSignal,
  ): AsyncIterable<ChatEvent>;
};

/** Formato do Ollama. Fica confinado neste arquivo, de propósito. */
type OllamaChunk = {
  message?: { content?: string };
  done: boolean;
  prompt_eval_count?: number;
  eval_count?: number;
  total_duration?: number;
};

export type ModelOptions = {
  /** 0 = determinístico/factual; ~1 = criativo. Documentos pedem baixa. */
  temperature: number;
  /** Janela de contexto em tokens (histórico + prompt + resposta). */
  numCtx: number;
};

export function createAiService(
  baseUrl: string,
  model: string,
  options: ModelOptions = { temperature: 0.2, numCtx: 4096 },
): AiService {
  return {
    async generateJson(messages, schema) {
      const res = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model,
          messages,
          stream: false,
          format: schema, // constrained decoding: só tokens que formam JSON válido
          options: { temperature: 0, num_ctx: options.numCtx }, // extração = determinística
        }),
        signal: AbortSignal.timeout(120_000),
      });
      if (!res.ok) throw new Error(`Ollama respondeu HTTP ${res.status}`);
      const body = (await res.json()) as { message?: { content?: string } };
      return body.message?.content ?? "";
    },

    async checkHealth() {
      try {
        const res = await fetch(`${baseUrl}/api/version`, {
          signal: AbortSignal.timeout(2000),
        });
        if (!res.ok) return { status: "down", reason: `HTTP ${res.status}` };
        const body = (await res.json()) as { version: string };
        return { status: "up", version: body.version };
      } catch (err) {
        return {
          status: "down",
          reason: err instanceof Error ? err.message : "desconhecido",
        };
      }
    },

    async *chatStream(messages, signal) {
      let res: Response;
      try {
        res = await fetch(`${baseUrl}/api/chat`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            model,
            messages,
            stream: true,
            options: {
              temperature: options.temperature,
              num_ctx: options.numCtx,
            },
          }),
          signal,
        });
      } catch (err) {
        if (signal.aborted) return;
        yield {
          type: "error",
          message: `falha ao conectar no Ollama: ${String(err)}`,
        };
        return;
      }

      if (!res.ok || !res.body) {
        yield { type: "error", message: `Ollama respondeu HTTP ${res.status}` };
        return;
      }

      // Decodifica bytes -> texto; { stream: true } preserva caracteres
      // multibyte (acentos, emoji) partidos entre dois chunks de rede.
      const decoder = new TextDecoder();
      let buffer = "";

      try {
        for await (const chunk of res.body) {
          buffer += decoder.decode(chunk as Uint8Array, { stream: true });

          // Uma linha = um JSON. A última pode estar incompleta: fica no buffer.
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.trim()) continue;

            let parsed: OllamaChunk;
            try {
              parsed = JSON.parse(line) as OllamaChunk;
            } catch {
              continue; // linha corrompida: ignora, não derruba o stream
            }

            const text = parsed.message?.content;
            if (text) yield { type: "token", text };

            if (parsed.done) {
              yield {
                type: "done",
                promptTokens: parsed.prompt_eval_count ?? 0,
                outputTokens: parsed.eval_count ?? 0,
                durationMs: Math.round(
                  (parsed.total_duration ?? 0) / 1_000_000,
                ),
              };
              return;
            }
          }
        }
      } catch (err) {
        if (signal.aborted) return; // cancelamento não é erro
        yield { type: "error", message: `stream interrompido: ${String(err)}` };
      }
    },
  };
}
