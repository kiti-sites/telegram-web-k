import {createEffect, createMemo, createSignal, For, Show} from 'solid-js';
import {Portal, render} from 'solid-js/web';
import {getOverlayRoot} from '@helpers/appWindow';
import appNavigationController, {NavigationItem} from '@components/appNavigationController';
import overlayCounter from '@helpers/overlayCounter';
import isTargetAnInput from '@helpers/dom/isTargetAnInput';
import classNames from '@helpers/string/classNames';
import highlightText from '@helpers/dom/textHighlight';
import {IconTsx} from '@components/iconTsx';
import Modes from '@config/modes';
import createFocusTrap from '@helpers/dom/focusTrap';
import {CommandWithResolved, resolveCommand, searchCommands} from '@lib/commandPalette/registry';
import {ensureDefaultCommands} from '@lib/commandPalette/defaultCommands';
import {getRecentChatCommands} from '@lib/commandPalette/recentChats';
import styles from './commandPalette.module.scss';

type Category = CommandWithResolved['category'];

const CATEGORY_ORDER: Category[] = ['actions', 'navigation', 'chats', 'settings'];

const categoryLabel = (category: Category) => {
  if(category === 'actions') return 'Actions';
  if(category === 'navigation') return 'Navigation';
  if(category === 'chats') return 'Recent chats';
  return 'Settings';
};

let openPalette: (() => void) | undefined;
let closePalette: (() => void) | undefined;
let togglePalette: (() => void) | undefined;
let mounted = false;
let openedState = false;

function isEditableTarget(target: EventTarget | null) {
  const el = target as HTMLElement;
  if(!el) return false;
  if(isTargetAnInput(el)) return true;
  return !!el.isContentEditable;
}

function isInMessageEditor(target: EventTarget | null) {
  const el = target as HTMLElement;
  return !!el?.closest?.('.input-message-input, .input-message-container');
}

export function shouldHandleCommandPaletteKeydown(e: KeyboardEvent) {
  if(e.defaultPrevented) return false;
  const isK = e.code === 'KeyK' || e.key.toLowerCase() === 'k';
  if(!isK || (!e.ctrlKey && !e.metaKey) || e.altKey) return false;
  if(overlayCounter.isOverlayActive && !openedState) return false;
  if(isInMessageEditor(e.target)) return false;
  if(isEditableTarget(e.target)) return false;
  return true;
}

export function installCommandPalette() {
  if(mounted) return;
  mounted = true;
  ensureDefaultCommands();

  const [opened, setOpened] = createSignal(false);
  const [query, setQuery] = createSignal('');
  const [activeIndex, setActiveIndex] = createSignal(0);
  const [recent, setRecent] = createSignal<CommandWithResolved[]>([]);
  let inputEl: HTMLInputElement | undefined;
  let dialogEl: HTMLDivElement | undefined;
  let listEl: HTMLDivElement | undefined;
  let navItem: NavigationItem | undefined;
  let focusTrap: ReturnType<typeof createFocusTrap> | undefined;

  const filtered = createMemo(() => {
    const q = query().trim().toLowerCase();
    const staticResults = searchCommands(q);
    const recentItems = recent().filter((command) => {
      if(!q) return true;
      const hay = [command.titleText, ...command.keywordsText, command.category].join(' ').toLowerCase();
      return q.split(/\s+/).filter(Boolean).every((part) => hay.includes(part));
    });
    const merged = staticResults.concat(recentItems);
    const grouped: Array<{category: Category, items: CommandWithResolved[]}> = [];
    CATEGORY_ORDER.forEach((category) => {
      const items = merged.filter((item) => item.category === category);
      if(items.length) grouped.push({category, items});
    });
    return grouped;
  });

  const flat = createMemo(() => filtered().flatMap((group) => group.items));

  createEffect(() => {
    filtered();
    setActiveIndex(0);
  });

  createEffect(() => {
    activeIndex();
    if(!opened() || !listEl) return;
    queueMicrotask(() => {
      const container = listEl;
      const active = container?.querySelector('[aria-selected="true"]') as HTMLElement | null;
      if(!container || !active) return;
      const containerRect = container.getBoundingClientRect();
      const activeRect = active.getBoundingClientRect();
      const top = activeRect.top - containerRect.top + container.scrollTop;
      const bottom = top + activeRect.height;
      const viewTop = container.scrollTop;
      const viewBottom = viewTop + container.clientHeight;
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const behavior: ScrollBehavior = reduceMotion ? 'auto' : 'smooth';
      if(top < viewTop) container.scrollTo({top, behavior});
      else if(bottom > viewBottom) container.scrollTo({top: bottom - container.clientHeight, behavior});
    });
  });

  const close = () => {
    if(!opened()) return;
    openedState = false;
    setOpened(false);
    setQuery('');
    setActiveIndex(0);
    const item = navItem;
    navItem = undefined;
    if(item) {
      appNavigationController.removeItem(item);
    }
    focusTrap?.deactivate();
    focusTrap = undefined;
  };

  const open = () => {
    if(opened()) {
      inputEl?.focus();
      return;
    }

    ensureDefaultCommands();
    openedState = true;
    setQuery('');
    setActiveIndex(0);
    setRecent([]);
    setOpened(true);
    getRecentChatCommands().then((commands) => {
      if(!openedState) return;
      setRecent(commands.map(resolveCommand));
    });
    navItem = {
      type: 'popup',
      onPop: () => {
        close();
        return false;
      }
    };
    appNavigationController.pushItem(navItem);
    queueMicrotask(() => {
      inputEl?.focus();
      if(Modes.a11y && dialogEl) {
        focusTrap?.deactivate();
        focusTrap = createFocusTrap(dialogEl);
        focusTrap.activate(inputEl || undefined, inputEl || undefined);
      }
    });
  };

  openPalette = open;
  closePalette = close;
  togglePalette = () => opened() ? close() : open();

  const runCommand = async(command: CommandWithResolved) => {
    close();
    try {
      await command.run();
    } catch(err) {
      console.error('[commandPalette] command failed', command.id, err);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if(shouldHandleCommandPaletteKeydown(e)) {
      e.preventDefault();
      e.stopPropagation();
      togglePalette?.();
      return;
    }

    if(!opened()) return;
    if(e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }

    const items = flat();
    if(e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((idx) => items.length ? (idx + 1) % items.length : 0);
      return;
    }

    if(e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((idx) => items.length ? (idx - 1 + items.length) % items.length : 0);
      return;
    }

    if(e.key === 'Enter') {
      const command = items[activeIndex()];
      if(command) {
        e.preventDefault();
        void runCommand(command);
      }
    }
  };

  document.addEventListener('keydown', onKeyDown, true);

  const dispose = () => {
    document.removeEventListener('keydown', onKeyDown, true);
    close();
    mount.remove();
  };

  const renderTitle = (command: CommandWithResolved) => {
    const el = document.createElement('span');
    el.className = styles.itemTitle;
    el.textContent = command.titleText;
    const q = query().trim();
    if(q) {
      highlightText({container: el, match: {type: 'search', query: q}});
    }
    return el;
  };

  const mount = document.createElement('div');
  getOverlayRoot().append(mount);

  render(() => (
    <Show when={opened()}>
      <Portal mount={getOverlayRoot()}>
        <div class={styles.overlay} onClick={(e) => { if(e.target === e.currentTarget) close(); }}>
          <div
            ref={dialogEl}
            class={classNames(styles.palette, 'z-depth-1')}
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
          >
            <div class={styles.searchRow}>
              <IconTsx icon="search" class={styles.searchIcon} />
              <input
                ref={inputEl}
                class={styles.input}
                type="text"
                value={query()}
                placeholder="Search commands..."
                onInput={(e) => setQuery(e.currentTarget.value)}
                aria-label="Search commands"
              />
              <span class={styles.shortcutHint}>Esc</span>
            </div>
            <div ref={listEl} class={styles.results} role="listbox" aria-label="Command results">
              <Show when={flat().length === 0}>
                <div class={styles.empty}>No results found</div>
              </Show>
              <For each={filtered()}>{(group) => (
                <div class={styles.group}>
                  <div class={styles.groupTitle}>{categoryLabel(group.category)}</div>
                  <For each={group.items}>{(command) => {
                    const index = () => flat().indexOf(command);
                    const active = () => index() === activeIndex();
                    return (
                      <div
                        class={classNames(styles.item, active() && styles.itemActive)}
                        role="option"
                        aria-selected={active()}
                        onMouseEnter={() => setActiveIndex(index())}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => void runCommand(command)}
                      >
                        <span class={styles.itemIcon}>
                          {command.icon ? <IconTsx icon={command.icon} /> : <span class={styles.itemIconPlaceholder} />}
                        </span>
                        {renderTitle(command)}
                        <Show when={command.shortcut}>
                          <span class={styles.itemShortcut}>{command.shortcut}</span>
                        </Show>
                      </div>
                    );
                  }}</For>
                </div>
              )}</For>
            </div>
          </div>
        </div>
      </Portal>
    </Show>
  ), mount);

  (window as any).commandPalette = {open, close, toggle: togglePalette, dispose};
}

export function openCommandPalette() {
  openPalette?.();
}

export function closeCommandPalette() {
  closePalette?.();
}

