import { LANGUAGES, type Language } from '../../src/lib/bases';
import { WORD_SEARCH_INTERN } from '../../src/lib/word-provider';
import { createPrompt, readWordList, normalizeDescription } from '../../src/lib/find-word';
import { WORD_SERVERPROMPT, WORD_SYSTEM } from '../../src/lib/word-prompt';

interface Env {
  AI?: { run(model: string, input: unknown): Promise<unknown> };
}

interface PagesContext {
  request: Request;
  env: Env;
}

const MAX_BODY = 2048;
// The rate limiting rule is attached to the tapforwords.app zone; it would not apply via *.pages.dev.
const ALLOWED_ORIGIN = new Set(['https://tapforwords.app', 'https://www.tapforwords.app']);
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;
const TIME_LIMIT_MS = 8_000;

const response = (status: number, data?: unknown): Response =>
  new Response(data === undefined ? null : JSON.stringify(data), {
    status,
    headers: { 'Cache-Control': 'no-store', ...(data === undefined ? {} : { 'Content-Type': 'application/json; charset=utf-8' }) },
  });

/*
 * Description and words must not end up anywhere: no log, no statistics, no cache.
 * Errors report only the kind, never the content.
 */
export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  if (!WORD_SEARCH_INTERN.active) return response(404);
  const origin = request.headers.get('Origin') ?? '';
  if (!ALLOWED_ORIGIN.has(origin) && !LOCAL.test(origin)) return response(403);

  const text = await request.text();
  if (text.length > MAX_BODY) return response(400);
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return response(400);
  }
  const { sprache: language, beschreibung: description } = (data ?? {}) as { sprache?: unknown; beschreibung?: unknown };
  if (typeof language !== 'string' || !(LANGUAGES as readonly string[]).includes(language)) return response(400);
  if (typeof description !== 'string') return response(400);
  const cleaned = normalizeDescription(description);
  if (!cleaned) return response(400);

  if (!env.AI) return response(503);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const run = env.AI.run(WORD_SEARCH_INTERN.modell, {
      messages: [
        { role: 'system', content: WORD_SYSTEM },
        { role: 'user', content: createPrompt(WORD_SERVERPROMPT[language as Language], cleaned) },
      ],
      max_tokens: 60,
      temperature: 0.2,
      // Without this setting Gemma 4 thinks first and the 60 tokens are used up before a word arrives.
      chat_template_kwargs: { enable_thinking: false },
    });
    const time = new Promise<never>((_, no) => {
      timer = setTimeout(() => no(new Error('timeout')), TIME_LIMIT_MS);
    });
    const result = (await Promise.race([run, time])) as { choices?: { message?: { content?: unknown } }[]; response?: unknown };
    const content = result?.choices?.[0]?.message?.content ?? result?.response;
    return response(200, { woerter: readWordList(content) });
  } catch (error) {
    console.error('Word search:', error instanceof Error && error.message === 'timeout' ? 'timeout' : 'model error');
    return response(503);
  } finally {
    clearTimeout(timer);
  }
}
