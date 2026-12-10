// Story thumbnail: one 16:9 photo-real still that is the blog cover AND the reference image uploaded with the reel prompt
// (Seedance @Image1), so the video's faces, clothes and place match the cover. Its prompt is built from the reel prompt's
// own Characters / Location / beats, so image and video describe the same people.
//   GEMINI_API_KEY=...  (IMAGE_MODEL default gemini-nano-banana-2.1)   or   OPENAI_API_KEY=... (OPENAI_BASE_URL, IMAGE_MODEL)
// No key: the page shows the prompt to paste into Gemini / ChatGPT and an upload box.

export function imageProvider() {
  if (process.env.GEMINI_API_KEY) return { name: 'gemini', key: process.env.GEMINI_API_KEY, model: process.env.IMAGE_MODEL || 'gemini-nano-banana-2.1' };
  if (process.env.OPENAI_API_KEY) return { name: 'openai', key: process.env.OPENAI_API_KEY, model: process.env.IMAGE_MODEL || 'gpt-image-2.5-flare' };
  return null;
}

/** Line put first in the reel prompt once a thumbnail exists. ponytail: Seedance 2.0 reference syntax; change here if CapCut names it differently. */
export const REF_LINE = 'Reference: @Image1 shows these exact characters and location; keep faces, hair and clothes identical.';
export const withRef = (prompt: string, has: boolean) => {
  const p = prompt.split('\n').filter((l) => !l.startsWith('Reference: @Image1')).join('\n');
  return has ? p.replace(/^(Create a[^\n]*\n)/, `$1${REF_LINE}\n`) : p;
};

const block = (prompt: string, label: string) => prompt.match(new RegExp(`^${label}:\\s*\\n?([\\s\\S]*?)(?=\\n\\s*\\n|\\n\\[)`, 'm'))?.[1].trim() ?? '';
/** Action text of a beat without its dialogue line. */
const beat = (prompt: string, t: string) => (prompt.match(new RegExp(`^\\[${t}\\]\\s*([^\\n]*)`, 'm'))?.[1] ?? '').replace(/^[^.]*shot[^.]*\.\s*|^Close-up\.\s*/i, '').trim();

export function thumbPrompt(title: string, reelPrompt: string) {
  const characters = block(reelPrompt, 'Characters');
  const location = block(reelPrompt, 'Location');
  return `Photorealistic cinematic still from an American TV family drama, 16:9 wide frame, for the story "${title}".
Show every character below together in one wide shot, all faces clearly visible and lit, each exactly as described:
${characters}
Location: ${location}
Moment (the reel's opening confrontation): ${beat(reelPrompt, '0-3s')}
Strong emotion on the faces, shallow depth of field, natural skin texture, ordinary real-looking people (not celebrities, not models), film color grade.
No text, no letters, no captions, no logos, no watermark. No blood, no injuries, no weapons.`;
}

export async function generateImage(prompt: string) {
  const p = imageProvider();
  if (!p) throw new Error('Chưa có GEMINI_API_KEY hoặc OPENAI_API_KEY trong cms/.env. Copy prompt sang Gemini/ChatGPT rồi tải ảnh lên.');
  if (p.name === 'gemini') {
    const base = process.env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com/v1';
    const call = async (cfg: any) => {
      const res = await fetch(`${base}/models/${p.model}:generateContent`, {
        method: 'POST', headers: { 'x-goog-api-key': p.key, 'content-type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['IMAGE'], ...cfg } }),
        signal: AbortSignal.timeout(180_000),
      });
      return { res, body: await res.json().catch(() => ({})) as any };
    };
    // REST docs use responseFormat.image; older API versions use imageConfig.
    let { res, body } = await call({ responseFormat: { image: { aspectRatio: '16:9', imageSize: '1K' } } });
    if (res.status === 400 && /responseFormat|Unknown name/i.test(JSON.stringify(body))) ({ res, body } = await call({ imageConfig: { aspectRatio: '16:9' } }));
    if (!res.ok) throw new Error(`Gemini ${res.status}: ${body?.error?.message ?? ''}`.slice(0, 400));
    const img = (body.candidates?.[0]?.content?.parts ?? []).filter((x: any) => !x.thought).map((x: any) => x.inline_data ?? x.inlineData).find(Boolean);
    if (!img) throw new Error(`Gemini không trả ảnh (${body.candidates?.[0]?.finishReason ?? 'không rõ lý do'})`);
    return { data: Buffer.from(img.data, 'base64'), ext: (img.mime_type ?? img.mimeType ?? 'image/png').split('/')[1].replace('jpeg', 'jpg') };
  }
  const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const res = await fetch(`${base}/images/generations`, { method: 'POST', headers: { authorization: `Bearer ${p.key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: p.model, prompt, size: '1536x1024', n: 1, output_format: 'png' }), signal: AbortSignal.timeout(180_000) });
  const body: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Image API ${res.status}: ${body?.error?.message ?? ''}`.slice(0, 400));
  const d = body.data?.[0];
  if (d?.b64_json) return { data: Buffer.from(d.b64_json, 'base64'), ext: 'png' };
  if (d?.url) return { data: Buffer.from(await (await fetch(d.url)).arrayBuffer()), ext: 'png' };
  throw new Error('Image API không trả ảnh');
}
