export type CustomCssState = {
  enabled: boolean,
  css: string,
  updatedAt: number
};

const STORAGE_KEY = 'telefole_custom_css';
const MAX_CSS_LENGTH = 20000;

const DEFAULT_STATE: CustomCssState = {
  enabled: false,
  css: '',
  updatedAt: 0
};

const DISALLOWED_PATTERNS: Array<{re: RegExp, reason: string}> = [
  {re: /@import\b/i, reason: '@import is not allowed'},
  {re: /expression\s*\(/i, reason: 'expression() is not allowed'},
  {re: /behavior\s*:/i, reason: 'behavior is not allowed'},
  {re: /-moz-binding\s*:/i, reason: '-moz-binding is not allowed'},
  {re: /javascript\s*:/i, reason: 'javascript: URLs are not allowed'},
  {re: /<\/?script/i, reason: 'Script tags are not allowed'}
];

function validateUrls(css: string): string[] {
  const errors: string[] = [];
  const re = /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi;
  let match: RegExpExecArray | null;
  while((match = re.exec(css))) {
    const value = (match[2] || '').trim();
    const lower = value.toLowerCase();
    if(lower.startsWith('data:image/') || lower.startsWith('data:font/') || lower.startsWith('data:application/font-')) continue;
    if(lower.startsWith('blob:')) continue;
    if(lower.startsWith('#')) continue;
    if(!value) continue;
    errors.push(`External/resource URL is not allowed: ${value.slice(0, 60)}`);
  }
  return errors;
}

export function getCustomCssState(): CustomCssState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return {...DEFAULT_STATE};
    const parsed = JSON.parse(raw);
    return {
      enabled: !!parsed?.enabled,
      css: typeof parsed?.css === 'string' ? parsed.css : '',
      updatedAt: Number(parsed?.updatedAt) || 0
    };
  } catch{
    return {...DEFAULT_STATE};
  }
}

export function setCustomCssState(state: CustomCssState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    enabled: !!state.enabled,
    css: state.css || '',
    updatedAt: state.updatedAt || Date.now()
  }));
}

export function validateCustomCss(css: string): {ok: boolean, errors: string[]} {
  const errors: string[] = [];
  if(css.length > MAX_CSS_LENGTH) {
    errors.push(`CSS is too large (${css.length}/${MAX_CSS_LENGTH} characters).`);
  }

  for(const item of DISALLOWED_PATTERNS) {
    if(item.re.test(css)) errors.push(item.reason);
  }

  errors.push(...validateUrls(css));

  if(typeof (globalThis as any).CSSStyleSheet !== 'undefined' && (CSSStyleSheet as any).prototype?.replaceSync) {
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
    } catch(err: any) {
      errors.push('CSS syntax error: ' + (err?.message || 'invalid CSS'));
    }
  }

  return {ok: errors.length === 0, errors};
}

export function sanitizeCustomCss(css: string) {
  return (css || '').slice(0, MAX_CSS_LENGTH);
}

export function ensureCustomCssStyleElement() {
  let el = document.getElementById('telefole-custom-css') as HTMLStyleElement | null;
  if(!el) {
    el = document.createElement('style');
    el.id = 'telefole-custom-css';
    el.setAttribute('data-telefole', 'custom-css');
    document.head.appendChild(el);
  }
  return el;
}

export function removeCustomCssStyleElement() {
  document.getElementById('telefole-custom-css')?.remove();
}

export function applyCustomCss(css: string, enabled = true) {
  if(!enabled) {
    removeCustomCssStyleElement();
    return {ok: true, errors: [] as string[]};
  }

  const safeCss = sanitizeCustomCss(css);
  const validation = validateCustomCss(safeCss);
  if(!validation.ok) return validation;

  const el = ensureCustomCssStyleElement();
  el.textContent = safeCss;
  return {ok: true, errors: [] as string[]};
}

export function applySavedCustomCss() {
  const state = getCustomCssState();
  if(!state.enabled || !state.css.trim()) {
    removeCustomCssStyleElement();
    return {ok: true, errors: [] as string[]};
  }
  return applyCustomCss(state.css, true);
}

export function disableCustomCss() {
  const state = getCustomCssState();
  setCustomCssState({...state, enabled: false, updatedAt: Date.now()});
  removeCustomCssStyleElement();
}

export const CUSTOM_CSS_MAX_LENGTH = MAX_CSS_LENGTH;
