import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const bundled = '/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex';

export function codexText(prompt, images = [], options = {}) {
  const bin = process.env.STUDIO_CODEX_BIN || (existsSync(bundled) ? bundled : 'codex');
  const args = ['-a', 'never', 'exec', '--sandbox', 'read-only', '--skip-git-repo-check',
    '--ephemeral', '--ignore-user-config', '--ignore-rules', '--json'];
  if (options.model) args.push('--model', options.model);
  if (options.effort) args.push('-c', 'model_reasoning_effort=' + JSON.stringify(options.effort));
  for (const image of images) args.push('--image', path.resolve(image));
  args.push('-');
  const env = Object.fromEntries(['HOME', 'PATH', 'CODEX_HOME', 'TMPDIR', 'LANG']
    .filter(key => process.env[key]).map(key => [key, process.env[key]]));
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { cwd: os.tmpdir(), env, timeout: 600_000 });
    let output = '';
    child.stdin.on('error', () => {});
    child.stderr.resume();
    child.stdout.on('data', chunk => {
      output += chunk;
      if (output.length > 8_000_000) child.kill();
    });
    child.on('error', () => reject(new Error('Không chạy được Codex CLI. Kiểm tra STUDIO_CODEX_BIN.')));
    child.on('close', code => {
      const messages = output.split('\n').flatMap(line => {
        try {
          const event = JSON.parse(line);
          return event.type === 'item.completed' && event.item?.type === 'agent_message' ? [event.item.text] : [];
        } catch { return []; }
      });
      if (code !== 0 || !messages.length) reject(new Error('Codex không trả nội dung. Kiểm tra codex login status và hạn mức.'));
      else resolve(messages.at(-1));
    });
    child.stdin.end('Only write the requested JSON. Do not call tools, read files, or run commands.\n' + prompt);
  });
}
