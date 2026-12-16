export type CommandCategory = 'actions' | 'navigation' | 'chats' | 'settings';

export type Command = {
  id: string,
  title: string | (() => string),
  category: CommandCategory,
  keywords?: string[] | (() => string[]),
  icon?: Icon,
  shortcut?: string,
  enabled?: () => boolean,
  run: () => void | Promise<void>
};

export type CommandWithResolved = Command & {
  titleText: string,
  keywordsText: string[]
};

const commands: Command[] = [];

export function registerCommand(command: Command) {
  if(commands.some((item) => item.id === command.id)) {
    return;
  }

  commands.push(command);
}

export function registerCommands(list: Command[]) {
  list.forEach(registerCommand);
}

export function getCommands() {
  return commands.slice();
}

function resolveText(value: string | (() => string)) {
  return typeof value === 'function' ? value() : value;
}

function resolveKeywords(value: Command['keywords']) {
  if(!value) return [];
  return typeof value === 'function' ? value() : value;
}

export function resolveCommand(command: Command): CommandWithResolved {
  return {
    ...command,
    titleText: resolveText(command.title),
    keywordsText: resolveKeywords(command.keywords)
  };
}

export function searchCommands(query: string): CommandWithResolved[] {
  const q = query.trim().toLowerCase();
  const available = commands.filter((command) => !command.enabled || command.enabled()).map(resolveCommand);
  if(!q) {
    return available;
  }

  const parts = q.split(/\s+/).filter(Boolean);
  return available.filter((command) => {
    const hay = [command.titleText, command.category, ...command.keywordsText].join(' ').toLowerCase();
    return parts.every((part) => hay.includes(part));
  });
}

export function clearCommands() {
  commands.length = 0;
}
