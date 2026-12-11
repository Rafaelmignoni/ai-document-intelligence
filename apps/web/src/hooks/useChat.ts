import { useCallback, useRef, useState } from "react";
import { streamChat, type ChatMessage } from "../lib/chatStream.ts";

export type Metrics = {
  ttftMs: number | null;
  tokensPerSec: number | null;
  promptTokens: number;
  outputTokens: number;
};

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const send = useCallback(
    async (text: string) => {
      if (isStreaming || !text.trim()) return;

      // Servidor é stateless: reenviamos o histórico inteiro a cada turno.
      const history: ChatMessage[] = [...messages, { role: "user", content: text }];
      setMessages([...history, { role: "assistant", content: "" }]);
      setError(null);
      setMetrics(null);
      setIsStreaming(true);

      const controller = new AbortController();
      controllerRef.current = controller;
      const start = performance.now();
      let ttftMs: number | null = null;

      try {
        for await (const event of streamChat(history, controller.signal)) {
          if (event.type === "token") {
            // TTFT: do envio até o primeiro token chegar ao cliente.
            ttftMs ??= performance.now() - start;
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              next[next.length - 1] = { ...last, content: last.content + event.text };
              return next;
            });
          } else if (event.type === "done") {
            setMetrics({
              ttftMs,
              tokensPerSec:
                event.durationMs > 0
                  ? event.outputTokens / (event.durationMs / 1000)
                  : null,
              promptTokens: event.promptTokens,
              outputTokens: event.outputTokens,
            });
          } else {
            setError(event.message);
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) setError(String(err));
      } finally {
        setIsStreaming(false);
        controllerRef.current = null;
      }
    },
    [messages, isStreaming],
  );

  // Cancela o fetch -> fecha a conexão -> a API aborta o Ollama.
  const stop = useCallback(() => controllerRef.current?.abort(), []);

  return { messages, isStreaming, metrics, error, send, stop };
}
