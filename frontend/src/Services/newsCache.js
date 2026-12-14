export const MAX_STORED_CHARS = 512 * 1024;
const MAX_CONTENT_CHARS = 1024 * 1024;

function preview(item) {
  return { ...item, content: '', hasFullContent: false };
}

// Zadrži podatke za filtriranje svih izvora.
export function createContentLimiter() {
  let remaining = MAX_CONTENT_CHARS;
  return function limitContent(item) {
    if (item.content.length > remaining) return preview(item);
    remaining -= item.content.length;
    return item;
  };
}

export function serializeNews(snapshot) {
  const full = JSON.stringify(snapshot);
  if (full.length <= MAX_STORED_CHARS) return full;

  const items = [];
  for (const item of snapshot.items) items.push(preview(item));
  const compact = JSON.stringify({ ...snapshot, items });
  if (compact.length <= MAX_STORED_CHARS) return compact;
  return null;
}
