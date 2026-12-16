export type MessageTemplate = {
  id: string,
  name: string,
  content: string,
  category?: string,
  createdAt: number,
  updatedAt: number
};

const STORAGE_KEY = 'telefole_message_templates';

function readAll(): MessageTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return [];
    const parsed = JSON.parse(raw);
    if(!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.content === 'string');
  } catch{
    return [];
  }
}

function writeAll(items: MessageTemplate[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function listMessageTemplates() {
  return readAll().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function saveMessageTemplate(input: {id?: string, name: string, content: string, category?: string}) {
  const items = readAll();
  const now = Date.now();
  if(input.id) {
    const idx = items.findIndex((item) => item.id === input.id);
    if(idx >= 0) {
      items[idx] = {...items[idx], name: input.name, content: input.content, category: input.category || '', updatedAt: now};
      writeAll(items);
      return items[idx];
    }
  }

  const item: MessageTemplate = {
    id: 'tpl_' + now + '_' + Math.random().toString(36).slice(2, 8),
    name: input.name,
    content: input.content,
    category: input.category || '',
    createdAt: now,
    updatedAt: now
  };
  items.push(item);
  writeAll(items);
  return item;
}

export function deleteMessageTemplate(id: string) {
  writeAll(readAll().filter((item) => item.id !== id));
}

export function searchMessageTemplates(query: string) {
  const q = query.trim().toLowerCase();
  const items = listMessageTemplates();
  if(!q) return items;
  return items.filter((item) => [item.name, item.content, item.category || ''].join(' ').toLowerCase().includes(q));
}
