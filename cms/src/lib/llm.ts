import { getSetting } from './db.ts';

export const STEPS = ['story', 'hooks', 'images', 'video'] as const;
export const STEP_LABEL: Record<string, string> = { default: 'Chung', publish: 'Đăng lên blog', story: 'Viết truyện', hooks: 'Hook + tóm tắt', images: 'Prompt ảnh', video: 'Prompt video' };
export const DEFAULT_MAX_TOKENS: Record<string, number> = { story: 32000, hooks: 8000, images: 6000, video: 12000 };

/** Per-step config (Settings page) falling back to .env defaults. */
export function llmConfig(step: string) {
  // A step with its own Base URL uses only its own settings; otherwise the shared "default" provider, then env.
  // ponytail: images used to fall back to hooks; the shared default now covers that.
  const own = !!getSetting(`llm.${step}.base_url`);
  const src = own ? step : 'default';
  const g = (k: string, env: string) => getSetting(`llm.${src}.${k}`) || (own ? '' : process.env[env] || '');
  return {
    base_url: g('base_url', 'LLM_BASE_URL'), model: g('model', 'LLM_MODEL'), api_key: g('api_key', 'LLM_API_KEY'),
    effort: getSetting(`llm.${step}.effort`) || (own ? '' : getSetting('llm.default.effort')),
    max_tokens: Number(getSetting(`llm.${step}.max_tokens`)) || DEFAULT_MAX_TOKENS[step] || 16000,
  };
}

/** Providers with an OpenAI-compatible endpoint (Settings presets). Models are suggestions; the live
 *  list from GET /models is merged in once a key is saved. */
export const PROVIDERS: { id: string; name: string; url: string; models: string[] }[] = [
  { id: 'claude', name: 'Claude (Anthropic)', url: 'https://api.anthropic.com/v1', models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'] },
  { id: 'openai', name: 'ChatGPT (OpenAI)', url: 'https://api.openai.com/v1', models: ['gpt-6.2-astra', 'gpt-6-luna'] },
  { id: 'grok', name: 'Grok (xAI)', url: 'https://api.x.ai/v1', models: ['grok-4.7', 'grok-4.5'] },
  { id: 'gemini', name: 'Gemini (Google)', url: 'https://generativelanguage.googleapis.com/v1beta/openai', models: ['gemini-4-argon', 'gemini-3.8-flash'] },
];
const norm = (u: string) => u.trim().replace(/\/+$/, '');
export const providerOf = (url: string) => PROVIDERS.find((p) => norm(p.url) === norm(url ?? ''));

/** Auth headers: Bearer works everywhere; Anthropic's /models also wants x-api-key + version. */
export const authHeaders = (c: { base_url: string; api_key: string }): Record<string, string> =>
  !c.api_key ? {} : c.base_url.includes('anthropic.com')
    ? { authorization: `Bearer ${c.api_key}`, 'x-api-key': c.api_key, 'anthropic-version': '2023-06-01' }
    : { authorization: `Bearer ${c.api_key}` };

/** Model ids from GET /models (all providers above support it). */
export async function listModels(step: string) {
  const c = llmConfig(step);
  if (!c.base_url) return [];
  const r = await fetch(c.base_url.replace(/\/+$/, '') + '/models', { headers: authHeaders(c), signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error(`${r.status}`);
  return ((await r.json()).data ?? []).map((m: any) => String(m.id).replace(/^models\//, '')).sort() as string[];
}

/** One call to any OpenAI-compatible /chat/completions endpoint (Ollama, 9router, OpenAI, Anthropic compat). */
/** Vietnamese reason why a step can't call its LLM yet, or '' when it's ready. */
export function missingConfig(step: string, c = llmConfig(step)) {
  const what = !c.base_url ? 'nhà cung cấp' : !c.model ? 'model' : !c.api_key && !/localhost|127\.0\.0\.1/.test(c.base_url) ? 'API key' : '';
  return what ? `Chưa cấu hình ${what} cho bước "${STEP_LABEL[step] ?? step}". Vào Cài đặt chọn nhà cung cấp, model và dán API key.` : '';
}

export type ChatOpts = { model?: string; effort?: string; maxTokens?: number };

/** opts override the step's Settings (per-story model / effort from the Tạo truyện form). */
export async function chat(step: string, prompt: string, opts: ChatOpts = {}) {
  const c = { ...llmConfig(step) };
  if (opts.model) c.model = opts.model;
  const effort = opts.effort ?? c.effort;
  const maxTokens = opts.maxTokens ?? c.max_tokens;
  const miss = missingConfig(step, c);
  if (miss) throw new Error(miss);
  const r = await fetch(c.base_url.replace(/\/+$/, '') + '/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...authHeaders(c) },
    // no temperature: some reasoning models (OpenAI) reject non-default values.
    // stream: headers arrive at once, so a long story never hits fetch's 5-minute header timeout
    body: JSON.stringify({
      model: c.model, messages: [{ role: 'user', content: prompt }], stream: true,
      // OpenAI's newer models reject max_tokens; everyone else uses it
      [c.base_url.includes('api.openai.com') ? 'max_completion_tokens' : 'max_tokens']: maxTokens,
      ...(effort ? { reasoning_effort: effort } : {}),
    }),
    signal: AbortSignal.timeout(20 * 60_000),
  });
  if (!r.ok) {
    const t = await r.text();
    let msg = t.slice(0, 300);
    try { const j = JSON.parse(t); msg = (Array.isArray(j) ? j[0] : j)?.error?.message ?? msg; } catch {}
    throw new Error(`LLM ${r.status}: ${msg}`);
  }
  let out = '', buf = '';
  const dec = new TextDecoder();
  for await (const chunk of r.body!) {
    buf += dec.decode(chunk, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop()!;
    for (const l of lines) {
      const d = l.replace(/^data:\s*/, '').trim();
      if (!d || d === '[DONE]' || !l.startsWith('data:')) continue;
      const j = JSON.parse(d);
      if (j.error) throw new Error(`LLM: ${JSON.stringify(j.error).slice(0, 300)}`);
      out += j.choices?.[0]?.delta?.content ?? '';
    }
  }
  return out.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}
