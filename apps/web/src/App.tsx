import { useState } from "react";
import { useChat } from "./hooks/useChat.ts";
import "./App.css";

export default function App() {
  const { messages, isStreaming, metrics, error, send, stop } = useChat();
  const [input, setInput] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    void send(input);
    setInput("");
  }

  return (
    <main className="chat">
      <h1>AI Document Intelligence</h1>
      <ul className="messages">
        {messages.map((m, i) => (
          <li key={i} className={m.role}>
            <strong>{m.role === "user" ? "Você" : "IA"}:</strong> {m.content}
          </li>
        ))}
      </ul>
      {error && <p className="error">Erro: {error}</p>}
      {metrics && (
        <p className="metrics">
          TTFT: {metrics.ttftMs?.toFixed(0)} ms · {metrics.tokensPerSec?.toFixed(1)} tok/s ·
          prompt: {metrics.promptTokens} tokens · resposta: {metrics.outputTokens} tokens
        </p>
      )}
      <form onSubmit={submit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Digite sua mensagem"
          disabled={isStreaming}
        />
        {isStreaming ? (
          <button type="button" onClick={stop}>Parar</button>
        ) : (
          <button type="submit">Enviar</button>
        )}
      </form>
    </main>
  );
}
