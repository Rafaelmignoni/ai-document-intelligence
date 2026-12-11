import { describe, it, expect } from "vitest";
import { parseSse, type ChatEvent } from "./chatStream.ts";

function streamOf(...chunks: string[]) {
  const enc = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(c) {
      chunks.forEach((s) => c.enqueue(enc.encode(s)));
      c.close();
    },
  });
}

async function collect(body: ReadableStream<Uint8Array>) {
  const events: ChatEvent[] = [];
  for await (const e of parseSse(body)) events.push(e);
  return events;
}

describe("parseSse", () => {
  it("remonta um evento partido entre dois chunks", async () => {
    const events = await collect(
      streamOf('data: {"type":"tok', 'en","text":"Olá"}\n\n'),
    );
    expect(events).toEqual([{ type: "token", text: "Olá" }]);
  });

  it("emite vários eventos de um único chunk", async () => {
    const events = await collect(
      streamOf(
        'data: {"type":"token","text":"a"}\n\ndata: {"type":"token","text":"b"}\n\n',
      ),
    );
    expect(events).toHaveLength(2);
  });

  it("ignora frame corrompido sem derrubar o stream", async () => {
    const events = await collect(
      streamOf('data: {quebrado\n\ndata: {"type":"token","text":"ok"}\n\n'),
    );
    expect(events).toEqual([{ type: "token", text: "ok" }]);
  });
});
