export function promptText(value) {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(promptText).filter(Boolean).join('\n\n');
  if (value && typeof value === 'object') {
    return Object.entries(value).map(([key, item]) => {
      const text = promptText(item);
      return text && key.replaceAll('_', ' ') + ': ' + (text.includes('\n') ? '\n' : '') + text;
    }).filter(Boolean).join('\n');
  }
  return typeof value === 'number' || typeof value === 'boolean' ? String(value) : '';
}

export function normalizePrompts(record) {
  if (!record) return;
  record.video = promptText(record.video);
  record.cover = promptText(record.cover);
}
