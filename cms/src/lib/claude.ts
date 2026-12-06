// Runs the Claude Code CLI installed on this machine (`claude -p`), signed in with the user's Claude plan.
// No API key. Tools and MCP servers are switched off: Claude only writes text.
import { spawn } from 'node:child_process';
import os from 'node:os';

export type ClaudeResult = { text: string; cost?: number };

export const MODELS = [['opus', 'Opus (hay nhất)'], ['sonnet', 'Sonnet (nhanh, rẻ lượt hơn)'], ['haiku', 'Haiku (nháp nhanh)']] as const;
// The CLI's own default model may need extra usage credits, so a model is always passed.
export const defaultModel = () => process.env.CLAUDE_MODEL || 'opus';

/** browser: restricted MCP browser + JSON schema (source reader). schema alone: structured JSON reply without any tools. */
export function runClaude(prompt: string, system: string, timeoutMs = 25 * 60_000, model = defaultModel(), browser?: { config: string; schema: object }, schema?: object): Promise<ClaudeResult> {
  const bin = process.env.CLAUDE_BIN || 'claude';
  const args = ['-p', '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--no-session-persistence', '--system-prompt', system];
  args.push('--model', model);
  if (browser) args.push('--mcp-config', browser.config, '--allowedTools', 'mcp__source_browser__browse', '--json-schema', JSON.stringify(browser.schema), '--max-turns', '60', '--disable-slash-commands', '--settings', '{"disableAllHooks":true}');
  else if (schema) args.push('--json-schema', JSON.stringify(schema));
  if (process.env.CLAUDE_EFFORT) args.push('--effort', process.env.CLAUDE_EFFORT);
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, {
      cwd: os.tmpdir(), // never inside the repo
      env: { ...process.env, CLAUDE_CODE_MAX_OUTPUT_TOKENS: process.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS || '64000' },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let out = '', err = '';
    const timer = setTimeout(() => { child.kill('SIGTERM'); reject(new Error(`Claude chạy quá ${Math.round(timeoutMs / 60000)} phút, đã dừng`)); }, timeoutMs);
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', (e: any) => {
      clearTimeout(timer);
      reject(new Error(e.code === 'ENOENT' ? `Không tìm thấy lệnh "${bin}". Cài Claude Code hoặc đặt CLAUDE_BIN trong cms/.env` : e.message));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      let j: any = null;
      try { j = JSON.parse(out.trim().split('\n').pop() || ''); } catch {}
      if (code === 0 && j && !j.is_error && (j.structured_output || typeof j.result === 'string')) return resolve({ text: j.structured_output ? JSON.stringify(j.structured_output) : j.result, cost: j.total_cost_usd });
      const msg = (j?.result || err || out || `exit ${code}`).toString().trim().slice(0, 800);
      reject(new Error(/login|auth|credential/i.test(msg) ? `Claude Code chưa đăng nhập: mở Terminal, chạy "claude" và đăng nhập. (${msg})` : msg));
    });
    child.stdin.end(prompt);
  });
}
