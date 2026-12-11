// Contrato duplicado de apps/api (vira @aidoc/shared + Zod no mês 2)
export type ChatEvent =
  | { type: "token"; text: string }
  | {
      type: "done";
      promptTokens: number;
      outputTokens: number;
      durationMs: number;
    }
  | { type: "error"; message: string };

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export async function* parseSse(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<ChatEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // Um evento SSE termina em linha em branco (\n\n). O último pode estar incompleto.
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";

    for (const frame of frames) {
      const data = frame.split("\n").find((l) => l.startsWith("data: "));
      if (!data) continue;
      try {
        yield JSON.parse(data.slice(6)) as ChatEvent;
      } catch {
        // frame corrompido: ignora, não derruba o stream
      }
    }
  }
}

export async function* streamChat(
  messages: ChatMessage[],
  signal: AbortSignal,
) {
  const res = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages }),
    signal,
  });
  if (!res.ok || !res.body) {
    yield { type: "error", message: `HTTP ${res.status}` } satisfies ChatEvent;
    return;
  }
  yield* parseSse(res.body);
}
