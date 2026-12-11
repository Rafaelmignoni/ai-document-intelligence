# PROGRESS.md - AI Document Intelligence

> Passa-bastão entre conversas com a IA. Colar INTEIRO no início de cada chat novo.
> Atualizar ao fim de cada aula e commitar. Manter curto (meta: menos de 150 linhas).
> Última atualização: 2026-12-11

## 1. Objetivo
Construir em 12 meses UM produto: AI Document Intelligence. Plataforma que recebe documentos (PDF), processa, faz busca semântica, chat com referências (RAG) e agentes. Aprender construindo, entendendo o porquê de cada decisão, para demonstrar em entrevistas de Engenharia de IA.
Perfil do aluno: desenvolvedor Java (Spring Boot, JPA, Oracle). Usar analogias com Maven/Spring quando ajudarem.

## 2. Contrato de mentoria (regras para a IA)
- Atuar como mentor técnico, passo a passo. Não entregar o projeto inteiro de uma vez.
- Ensinar o conceito ANTES de implementar. Explicar o porquê de cada comando e dependência.
- Criar apenas a estrutura necessária para a etapa atual. Nada de dezenas de arquivos sem explicar.
- Comandos para Ubuntu + Fish Shell (Fish NÃO tem heredoc: usar printf, echo com aspas ou editor).
- TypeScript organizado e tipado. Testes (Vitest) desde as primeiras funcionalidades.
- Não avançar sem validar a etapa anterior. Projeto executável ao fim de cada etapa.
- Evitar bibliotecas que escondam os fundamentos. Sem APIs pagas nos 6 primeiros meses.
- Registrar decisões em docs/. Commits pequenos (Conventional Commits).
- SEM desafios de programação: a IA escreve o código. Os testes (curl, navegador, pnpm test) eu rodo sozinho; a IA só orienta e explica resumidamente o que cada teste verifica.
- Eu uso o plano GRATUITO do Claude (limite por sessão): ser objetivo, agrupar passos em blocos, evitar repetir o que já foi feito.

## 3. Formato obrigatório de cada aula
1 Conceito (com decisões de system design, foco Eng. de IA) | 2 Aplicação real | 3 Arquitetura | 4 Mão na massa | 5 Roteiro de testes (eu executo) | 6 Critérios de conclusão | 7 Git | 8 Próxima aula

## 4. Stack
Frontend: React + TypeScript + Vite. Backend: Node.js + TypeScript + Fastify. Validação: Zod.
IA local: Ollama. Orquestração: LangChain.js só quando necessário. Banco: PostgreSQL + pgvector.
Cache/filas: Redis + BullMQ. Arquivos: sistema local (abstração compatível com S3). Infra: Docker Compose.
Testes: Vitest. Docs de API: OpenAPI/Swagger. Monorepo: pnpm workspaces. Python entra depois.

## 5. Estrutura planejada (criar só quando a aula pedir)
apps/api, apps/web, apps/workers; packages/ (ai, ingestion, embeddings, retrieval, rag, agents, evaluation, prompts); infrastructure/; scripts/; python/; tests/; docs/.
Backend organizado por módulos de funcionalidade (modules/documents, modules/ai, ...), cada um com routes, controller, service, repository, schema, types e test.
Armazenamento: storage/ (originals, extracted, chunks, images). Embeddings no pgvector, não em JSON. Isolamento entre usuários. storage/ fora do Git.

## 6. Plano de 12 meses
1 Chat com LLM local (Fastify + Ollama + streaming + React)
2 Engenharia de prompts e extração estruturada (Zod)
3 Embeddings e busca semântica (pgvector, chunking)
4 RAG completo com citações
5 Agentes e ferramentas (tool calling, MCP)
6 Avaliação e segurança (hallucination, prompt injection)
7 LLMOps (tracing, latência, tokens)
8 Escalabilidade (Redis, BullMQ, workers)
9 Model serving (benchmarks, quantização)
10 Fine-tuning (LoRA/QLoRA) experimental
11 Multimodalidade (OCR, imagens, tabelas)
12 Produto final (revisão, docs, demo, GitHub)

## 7. Ambiente
Ubuntu 26.04.1, Fish 4.2.1, 32 GB RAM (~12 GB livres no uso normal), x86_64.
SEM GPU dedicada (Intel UHD 630): Ollama roda só em CPU.
Docker 29.10.1, Compose 5.8.1, fnm 1.39.0, Node 26.14.0, pnpm 12.28.0.
Ollama 0.40.21 (serviço systemd, instalador oficial). Modelo de desenvolvimento: llama3.2:3b (~16 tokens/s).
Projeto em ~/Documents/projetos/ai-document-intelligence

## 8. Concluído
- Aula 0: ambiente (Node 26, pnpm, Ollama, llama3.2:3b validados)
- Aula 1A: monorepo pnpm (pnpm-workspace.yaml, .node-version, .gitignore, apps/api com nome @aidoc/api)
- Aula 1B: Fastify + GET /api/ai/health (Ollama) + primeiro teste Vitest
- Aula 1C: POST /api/ai/chat com streaming SSE (NDJSON do Ollama -> eventos de domínio, cancelamento via AbortController, reply.hijack). Bug corrigido: ouvir close da RESPOSTA (reply.raw), não da requisição
- Aula 1D: apps/web (React+Vite, proxy /api), parser SSE (chatStream.ts) com testes, hook useChat (histórico, Parar, TTFT e tok/s). Roteiro de testes manual validado
- Aula 2A: system prompt versionado no servidor (prompts.ts, buildMessages descarta system do cliente), temperature e num_ctx configuráveis por env. Testes manuais 2,3,4,6 feitos; teste 5 (temperature=0 idêntico) pendente de confirmação
- Aula 2B: extração estruturada. packages/shared (@aidoc/shared) com schema Zod; POST /api/ai/extract (format=JSON Schema no Ollama, temperature 0, retry com feedback do Zod, 422 se esgotar); grounding.ts anula data/valor/partes sem base no texto e informa em `removed`; few-shot com null no prompt. Validado manualmente (caso sem data e caso feliz)

## 9. Decisões tomadas
- Monorepo pnpm; pacotes internos com escopo @aidoc/*
- Ollama instalado pelo script oficial (serviço systemd), não pelo snap
- llama3.2:3b como modelo de desenvolvimento (CPU); modelos de 7-8B testados depois
- Node 26 com TypeScript nativo (sem ferramentas extras por enquanto)

## 10. Aprendizados-chave (para não repetir explicação)
- Tokens são pedaços de palavra. Prefill (lê o prompt, paralelo) vs decode (gera 1 token por vez, limitado pela banda da RAM).
- Streaming do Ollama = NDJSON, um objeto por token, último com done true.
- Contexto padrão 4096 tokens. Prompt cache (KV cache) reaproveita prefixo.
- Streaming esconde latência: métricas separadas TTFT (prefill, cresce com histórico) e tokens/s (decode).
- SSE (não WebSocket): fluxo unidirecional, HTTP puro. fetch+ReadableStream (não EventSource) porque precisamos de POST.
- Servidor stateless: cliente reenvia o histórico a cada turno. Cancelamento sobe a cadeia: abort no fetch, close da resposta, abort no Ollama.
- System prompt: papel, regras, formato, fallback. Vive no servidor (fronteira contra prompt injection), é versionado, custa tokens em todo turno (99 tokens para um 'oi'). Prompt reduz alucinação mas não elimina: motivo do RAG.
- Temperature: baixa (0.2) para produto factual, 0 para avaliação reproduzível; 0.2 ainda varia em perguntas abertas.
- Zod valida FORMA em runtime (tipos TS somem na compilação); o schema gera tipo, validação e JSON Schema. `format` do Ollama garante JSON válido, não conteúdo verdadeiro.
- Alucinação estruturada: dado inventado mas válido passa no Zod. Defesas: few-shot com null + grounding determinístico no código (LLM propõe, código verifica). Campo `removed` dá observabilidade. Teste unitário com texto limpo dá falsa confiança (bug da vírgula colada no número).
- Testes com inject não pegam bugs de conexão real: sempre validar também com curl.

## 11. Em andamento
(nada)

## 12. Próximo
Aula 3A (mês 3): embeddings e busca semântica (conceito de vetores, similaridade, pgvector via Docker Compose). Pendente: push do GitHub (terminal próprio); migrar ChatEvent do web para @aidoc/shared.
