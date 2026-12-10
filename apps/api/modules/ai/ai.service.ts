export type OllamaHealth =
  | { status: "up"; version: string }
  | { status: "down"; reason: string };

export type AiService = {
  checkHealth(): Promise<OllamaHealth>;
};

export function createAiService(baseUrl: string): AiService {
  return {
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
          reason: err instanceof Error ? err.message : "unknown",
        };
      }
    },
  };
}
