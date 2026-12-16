import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {
  applyCustomCss,
  applySavedCustomCss,
  CUSTOM_CSS_MAX_LENGTH,
  disableCustomCss,
  getCustomCssState,
  removeCustomCssStyleElement,
  setCustomCssState,
  validateCustomCss
} from '@helpers/customCss';

const STORAGE_KEY = 'telefole_custom_css';

describe('customCss', () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
    document.getElementById('telefole-custom-css')?.remove();
  });

  afterEach(() => {
    localStorage.removeItem(STORAGE_KEY);
    document.getElementById('telefole-custom-css')?.remove();
  });

  it('saves and loads state', () => {
    setCustomCssState({enabled: true, css: '.a{color:red}', updatedAt: 1});
    expect(getCustomCssState()).toEqual({enabled: true, css: '.a{color:red}', updatedAt: 1});
  });

  it('rejects dangerous or external CSS constructs', () => {
    expect(validateCustomCss('@import url("https://evil.test/x.css");').ok).toBe(false);
    expect(validateCustomCss('.x{background:url(https://evil.test/a.png)}').ok).toBe(false);
    expect(validateCustomCss('.x{background:url(//evil.test/a.png)}').ok).toBe(false);
    expect(validateCustomCss('.x{behavior:url(x.htc)}').ok).toBe(false);
    expect(validateCustomCss('.x{width:expression(alert(1))}').ok).toBe(false);
    expect(validateCustomCss('.x{background:url(javascript:alert(1))}').ok).toBe(false);
  });

  it('allows local/safe CSS including data image and fragment url', () => {
    const result = validateCustomCss('.a{color:red;} .b{background:url(#icon)} .c{background:url(data:image/png;base64,abc)}');
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('enforces max size', () => {
    const huge = '.x{color:red}'.repeat(5000);
    const result = validateCustomCss(huge);
    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.includes(String(CUSTOM_CSS_MAX_LENGTH)))).toBe(true);
  });

  it('applies CSS to a controlled style element and removes it when disabled', () => {
    const result = applyCustomCss('.x{color: rgb(1, 2, 3);}', true);
    expect(result.ok).toBe(true);
    const el = document.getElementById('telefole-custom-css') as HTMLStyleElement | null;
    expect(el).not.toBeNull();
    expect(el?.textContent).toContain('.x{color: rgb(1, 2, 3);}');

    applyCustomCss('.x{color:red}', false);
    expect(document.getElementById('telefole-custom-css')).toBeNull();
  });

  it('does not apply invalid CSS', () => {
    const result = applyCustomCss('@import "https://evil.test/x.css";', true);
    expect(result.ok).toBe(false);
    expect(document.getElementById('telefole-custom-css')).toBeNull();
  });

  it('reapplies saved CSS and can be disabled without losing content', () => {
    setCustomCssState({enabled: true, css: '.saved{color:blue}', updatedAt: 1});
    const applied = applySavedCustomCss();
    expect(applied.ok).toBe(true);
    expect(document.getElementById('telefole-custom-css')?.textContent).toContain('.saved{color:blue}');

    disableCustomCss();
    expect(document.getElementById('telefole-custom-css')).toBeNull();
    expect(getCustomCssState().enabled).toBe(false);
    expect(getCustomCssState().css).toContain('.saved{color:blue}');
  });

  it('does not execute scripts (style content only)', () => {
    applyCustomCss('.x{color:red}', true);
    const el = document.getElementById('telefole-custom-css') as HTMLStyleElement | null;
    expect(el?.tagName.toLowerCase()).toBe('style');
    expect(document.querySelectorAll('script[data-telefole="custom-css"]').length).toBe(0);
  });
});
