import { writeFile, rename, unlink, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { exec } from '../pipeline.mjs';
import { HttpError } from './domain.mjs';
import sharp from 'sharp';

export async function storeAsset(job, dir, input) {
  const { kind, variant = 'A', index = 0 } = input;
  if (!['cover','scene','audio','video'].includes(kind) || !['A','B','C'].includes(variant) || !Number.isInteger(index) || index < 0 || index > 3) throw new HttpError(400,'Loại tài sản không hợp lệ');
  if (input.rightsConfirmed !== true) throw new HttpError(400,'Cần xác nhận quyền sử dụng media');
  const max = kind === 'video' ? 80*1024*1024 : kind === 'audio' ? 20*1024*1024 : 10*1024*1024;
  if (typeof input.data !== 'string' || input.data.length > Math.ceil(max*4/3)+4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(input.data)) throw new HttpError(400,'File không hợp lệ hoặc quá lớn');
  const data = Buffer.from(input.data,'base64');
  if (!data.length || data.length > max) throw new HttpError(413,'File vượt giới hạn dung lượng');
  const jpeg = data[0] === 0xff && data[1] === 0xd8, png = data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])), webp = data.toString('ascii',0,4) === 'RIFF' && data.toString('ascii',8,12) === 'WEBP';
  const mp4 = data.toString('ascii',4,8) === 'ftyp', wav = data.toString('ascii',0,4) === 'RIFF' && data.toString('ascii',8,12) === 'WAVE', mp3 = data.toString('ascii',0,3) === 'ID3' || (data[0] === 0xff && (data[1] & 0xe0) === 0xe0);
  if ((['cover','scene'].includes(kind) && !jpeg && !png && !webp) || (kind === 'video' && !mp4) || (kind === 'audio' && !mp4 && !wav && !mp3)) throw new HttpError(400,'Định dạng file không hỗ trợ hoặc chữ ký file không khớp');
  const token = randomUUID();
  const source = path.join(dir,`upload-${token}`);
  const output = kind === 'cover' ? `cover-${token}.jpg` : kind === 'scene' ? `scene-${variant}-${index+1}-${token}.jpg` : `${kind}-${variant}-${token}.${kind === 'audio' ? 'm4a' : 'mp4'}`;
  const target = path.join(dir,output);
  await writeFile(source,data,{ mode:0o600 });
  try {
    const { stdout } = await exec('ffprobe',['-v','error','-protocol_whitelist','file,pipe','-show_streams','-show_format','-of','json',source],{ timeout:30000,maxBuffer:1_000_000 });
    const meta = JSON.parse(stdout);
    if (kind === 'cover' || kind === 'scene') {
      const stream = meta.streams.find(s => s.codec_type === 'video');
      if (!stream || !['mjpeg','png','webp'].includes(stream.codec_name) || stream.width*stream.height > 40_000_000 || stream.width < 100 || stream.height < 100) throw new HttpError(400,'Cần ảnh JPEG/PNG/WebP, ít nhất 100px và không quá 40 megapixel');
      await exec('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-protocol_whitelist','file,pipe','-i',source,'-frames:v','1','-vf','scale=1920:1920:force_original_aspect_ratio=decrease','-q:v','3',target],{ timeout:30000 });
      if (kind === 'cover') { job.cover = output; job.coverSource = 'uploaded'; job.review = {}; }
      else { job.media ||= {}; job.media[variant] ||= {}; job.media[variant].scenes ||= []; job.media[variant].scenes[index] = output; }
    } else {
      const duration = Number(meta.format?.duration);
      if (!Number.isFinite(duration) || duration <= 0 || duration > 120) throw new HttpError(400,'Media phải có thời lượng từ 0 đến 120 giây');
      if (kind === 'audio') {
        if (!meta.streams.some(s => s.codec_type === 'audio')) throw new HttpError(400,'File không có âm thanh');
        await exec('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-protocol_whitelist','file,pipe','-i',source,'-vn','-c:a','aac','-b:a','160k',target],{ timeout:60000 });
      } else {
        const stream = meta.streams.find(s => s.codec_type === 'video');
        if (!stream) throw new HttpError(400,'File không có video');
        const targetDuration = job.input?.duration || 15;
        if (Math.abs(duration-targetDuration) > 2) throw new HttpError(400,`Video dài ${duration.toFixed(1)}s; cần bản hoàn chỉnh khoảng ${targetDuration}s (±2s)`);
        const ratio = (job.input?.aspect || '9:16') === '9:16' ? 9/16 : 16/9;
        if (Math.abs(stream.width/stream.height-ratio) > ratio*.12) throw new HttpError(400,'Tỷ lệ video chưa khớp cấu hình dự án');
        await exec('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-protocol_whitelist','file,pipe','-i',source,'-map','0:v:0','-map','0:a?','-vf',"scale='min(1920,iw)':-2",'-c:v','libx264','-preset','fast','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',target],{ timeout:180000 });
      }
      if (kind === 'video') await stampFictionVideo(dir,output);
      job.media ||= {}; job.media[variant] ||= {}; job.media[variant][kind] = output;
      if (kind === 'video') { job.media[variant].videoKind = 'uploaded'; job.media[variant].videoDuration = duration; }
    }
    job.mediaRightsConfirmedAt = new Date().toISOString();
    return output;
  } catch (e) { await unlink(target).catch(()=>{}); throw e; }
  finally { await unlink(source).catch(()=>{}); }
}
export function srtFor(variant) {
  const time = n => { const ms = Math.round(n*1000); return `${String(Math.floor(ms/3600000)).padStart(2,'0')}:${String(Math.floor(ms/60000)%60).padStart(2,'0')}:${String(Math.floor(ms/1000)%60).padStart(2,'0')},${String(ms%1000).padStart(3,'0')}`; };
  const cues = variant.dialogue?.length ? variant.dialogue : variant.shots;
  return cues.map((s,i)=>`${i+1}\n${time(s.start)} --> ${time(s.end)}\n${s.line || s.caption}\n`).join('\n');
}
export async function renderAnimatic(job, dir, variantId) {
  const variant = job.creative?.variants?.find(v => v.id === variantId);
  const media = job.media?.[variantId];
  if (!variant || !media?.scenes || variant.shots.some((_,i)=>!media.scenes[i])) throw new HttpError(400,'Cần đủ 4 ảnh gốc theo storyboard của biến thể');
  const vertical = (job.input?.aspect || '9:16') === '9:16';
  const width = vertical ? 720 : 1280, height = vertical ? 1280 : 720;
  const temp = 'render-'+randomUUID(); await mkdir(path.join(dir,temp));
  const opts = { cwd:dir,timeout:180000,maxBuffer:1_000_000 };
  const duration = job.input?.duration || 15;
  const xml = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const wrap = (text,max) => {
    const lines = [''];
    for (const word of text.split(/\s+/)) {
      const i = lines.length-1;
      if (lines[i] && (lines[i]+' '+word).length > max) lines.push(word);
      else lines[i] += (lines[i]?' ':'')+word;
    }
    return lines;
  };
  try {
  for (const [i,shot] of variant.shots.entries()) {
    const count = Math.round((shot.end-shot.start)*24);
    const lines = wrap(shot.caption,vertical?28:52), size = vertical?36:34;
    const y = Math.round(height*(vertical?.67:.68)), boxHeight = lines.length*(size+12)+34;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect x="${vertical?56:100}" y="${y}" width="${width-(vertical?156:200)}" height="${boxHeight}" rx="12" fill="#15291e" fill-opacity=".88"/><rect x="36" y="${Math.round(height*.14)}" width="230" height="37" rx="6" fill="#15291e" fill-opacity=".85"/><text x="48" y="${Math.round(height*.14)+26}" font-family="Arial,Helvetica,sans-serif" font-size="21" fill="white">Fictional drama</text>${lines.map((line,n)=>`<text x="${width/2-(vertical?22:0)}" y="${y+size+12+n*(size+12)}" font-family="Arial,Helvetica,sans-serif" font-size="${size}" font-weight="700" fill="white" text-anchor="middle">${xml(line)}</text>`).join('')}${i===3?`<text x="${width/2}" y="${y+boxHeight+36}" font-family="Arial,Helvetica,sans-serif" font-size="23" fill="white" stroke="#15291e" stroke-width=".5" text-anchor="middle">Fiction · Read Part 1</text>`:''}</svg>`;
    await sharp(Buffer.from(svg)).png().toFile(path.join(dir,temp,`caption-${i}.png`));
    await exec('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-i',media.scenes[i],'-i',`${temp}/caption-${i}.png`,'-filter_complex',
      `[0:v]scale=${width*2}:${height*2}:force_original_aspect_ratio=increase,crop=${width*2}:${height*2},zoompan=z='min(zoom+0.00035,1.08)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=${count}:s=${width}x${height}:fps=24,setsar=1[scene];[scene][1:v]overlay=0:0:eof_action=repeat[out]`,
      '-map','[out]','-frames:v',String(count),'-an','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p',`${temp}/shot-${i}.mp4`],opts);
  }
  await writeFile(path.join(dir,temp,'list.txt'),variant.shots.map((_,i)=>`file 'shot-${i}.mp4'`).join('\n'));
  const args = ['-nostdin','-hide_banner','-loglevel','error','-y','-f','concat','-safe','1','-i',`${temp}/list.txt`];
  if (media.audio) args.push('-i',media.audio);
  else args.push('-f','lavfi','-i','anullsrc=r=48000:cl=stereo');
  args.push('-map','0:v:0','-map','1:a:0','-af','apad','-t',String(duration),'-c:v','libx264','-preset','fast','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',`${temp}/reel.mp4`);
  await exec('ffmpeg',args,opts);
  const file = `animatic-${variantId}-${randomUUID()}.mp4`;
  await rename(path.join(dir,temp,'reel.mp4'),path.join(dir,file));
  return file;
  } finally { const { rm } = await import('node:fs/promises'); await rm(path.join(dir,temp),{ recursive:true,force:true }); }
}

export async function stampFictionVideo(dir,file) {
  const { stdout } = await exec('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','json',path.join(dir,file)],{ timeout:30000 });
  const stream = JSON.parse(stdout).streams[0], width = stream.width, height = stream.height;
  const id = randomUUID(), png = `disclosure-${id}.png`, output = `disclosure-${id}.mp4`;
  const font = Math.max(16,Math.round(width*.026)), x = Math.round(width*.05), y = Math.round(height*.14);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect x="${x}" y="${y}" width="${font*9.5}" height="${font*1.8}" rx="7" fill="#15291e" fill-opacity=".88"/><text x="${x+font*.5}" y="${y+font*1.25}" font-family="Arial,Helvetica,sans-serif" font-size="${font}" fill="white">Fictional drama</text></svg>`;
  try {
    await sharp(Buffer.from(svg)).png().toFile(path.join(dir,png));
    await exec('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-i',file,'-i',png,'-filter_complex','[0:v][1:v]overlay=0:0:eof_action=repeat[out]','-map','[out]','-map','0:a?','-c:v','libx264','-preset','fast','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',output],{ cwd:dir,timeout:180000,maxBuffer:1_000_000 });
    await rename(path.join(dir,output),path.join(dir,file));
  } finally { await unlink(path.join(dir,png)).catch(()=>{}); await unlink(path.join(dir,output)).catch(()=>{}); }
}
