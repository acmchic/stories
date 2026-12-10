import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import path from 'node:path';
const exec = promisify(execFile);
let failed = 0;
const say = (ok,name,note) => { console.log(`${ok?'✓':'!'} ${name}${note?' — '+note:''}`); if (!ok) failed++; };
const [major,minor,patch]=process.versions.node.split('.').map(Number);
say(major>22||(major===22&&(minor>23||(minor===23&&patch>=4))),'Node',process.version);
for (const [command,args,required] of [['ffmpeg',['-version'],true],['ffprobe',['-version'],true],['yt-dlp',['--version'],false]]) {
  try { await exec(command,args,{timeout:10000}); say(true,command,command === 'yt-dlp'?'sẵn sàng đọc reel công khai':'sẵn sàng xử lý media'); }
  catch { if (required) say(false,command,'cần cài để xử lý media'); else console.log('○ yt-dlp — chưa có; vẫn nhập truyện mẫu trực tiếp được'); }
}
const bundled='/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex';
const codex=process.env.STUDIO_CODEX_BIN || (existsSync(bundled)?bundled:'codex');
let codexReady=false;
try { const r=await exec(codex,['login','status'],{timeout:15000}); codexReady = /logged in/i.test(r.stdout+r.stderr); console.log(`${codexReady?'✓':'○'} Codex — ${codexReady?'đã đăng nhập':'cần codex login'}`); } catch { console.log('○ Codex — chưa đăng nhập / chưa cài CLI'); }
const apiReady=['GEMINI_API_KEY','OPENAI_API_KEY','ANTHROPIC_API_KEY','XAI_API_KEY'].some(k=>process.env[k]);
say(codexReady||apiReady,'Model chữ',codexReady?'có thể dùng Codex':apiReady?'có API key (chưa xác minh hạn mức)':'cần đăng nhập Codex hoặc đặt ít nhất một API key');
console.log(`${process.env.GEMINI_API_KEY?'✓':'○'} Gemini media — ${process.env.GEMINI_API_KEY?'đã cấu hình khóa, chưa gọi API tính phí':'chưa bật; dùng prompt ngoài + upload media gốc'}`);
const blog=path.resolve(process.env.BLOG_DIR||'../blog');
say(existsSync(path.join(blog,'scripts/seed.mjs')),'BLOG_DIR',existsSync(path.join(blog,'scripts/seed.mjs'))?'đúng định dạng blog':'không tìm thấy scripts/seed.mjs');
console.log(`${process.env.BLOG_DEPLOY_CMD?'✓':'○'} Publish — ${process.env.BLOG_DEPLOY_CMD?'đã cấu hình lệnh deploy; vẫn cần kiểm tra production':'chưa bật, không tự deploy'}`);
console.log(`${process.env.STUDIO_PASSWORD?'✓':'○'} Đăng nhập — ${process.env.STUDIO_PASSWORD?'đã đặt mật khẩu Basic Auth (tên đăng nhập: studio)':'chỉ nên dùng local; bắt buộc đặt mật khẩu trước khi mở proxy'}`);
console.log(`\nStudio: ${process.env.STUDIO_ORIGIN||'http://127.0.0.1:'+(process.env.PORT||4411)}`);
process.exitCode=failed?1:0;
