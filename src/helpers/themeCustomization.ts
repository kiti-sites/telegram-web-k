export type ThemeCustomization = {
  enabled: boolean,
  primaryColor?: string,
  accentColor?: string,
  backgroundColor?: string,
  surfaceColor?: string,
  messageOutColor?: string,
  messageInColor?: string,
  textColor?: string,
  borderRadius?: number,
  fontFamily?: string,
  fontSize?: number,
  density?: number,
  bubbleTransparency?: number,
  shadowIntensity?: number
};

export const DEFAULT_THEME_CUSTOMIZATION: ThemeCustomization = {
  enabled: false
};

export const THEME_CUSTOMIZATION_PRESETS: Array<{id: string, title: string, value: ThemeCustomization}> = [
  {id: 'default', title: 'Default', value: {enabled: false}},
  {id: 'ocean', title: 'Ocean', value: {enabled: true, primaryColor: '#2a9df4', accentColor: '#4fc3f7', backgroundColor: '#0f1b24', surfaceColor: '#162532', messageOutColor: '#1f6f8b', messageInColor: '#1b2b38', textColor: '#e8f4ff', borderRadius: 16, fontSize: 16, density: 0, bubbleTransparency: 100, shadowIntensity: 20}},
  {id: 'mint', title: 'Mint', value: {enabled: true, primaryColor: '#2ea97d', accentColor: '#45c486', backgroundColor: '#f3fbf8', surfaceColor: '#ffffff', messageOutColor: '#dff5ea', messageInColor: '#ffffff', textColor: '#1f2d2a', borderRadius: 18, fontSize: 16, density: 0, bubbleTransparency: 100, shadowIntensity: 15}},
  {id: 'contrast', title: 'High contrast', value: {enabled: true, primaryColor: '#0a84ff', accentColor: '#0a84ff', backgroundColor: '#000000', surfaceColor: '#121212', messageOutColor: '#0a3d66', messageInColor: '#1c1c1c', textColor: '#ffffff', borderRadius: 10, fontSize: 17, density: 0, bubbleTransparency: 100, shadowIntensity: 0}}
];

const HEX_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

export function sanitizeHex(value: string | undefined) {
  if(!value) return undefined;
  const v = value.trim();
  return HEX_RE.test(v) ? v : undefined;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function hexToRgb(value: string) {
  const hex = value.replace('#', '');
  const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
  const num = parseInt(full, 16);
  return {r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255};
}

function rgba(hex: string, alpha: number) {
  const {r, g, b} = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function applyThemeCustomization(customization: ThemeCustomization | undefined, root: HTMLElement = document.documentElement) {
  if(!customization?.enabled) return;

  const primary = sanitizeHex(customization.primaryColor);
  const accent = sanitizeHex(customization.accentColor);
  const background = sanitizeHex(customization.backgroundColor);
  const surface = sanitizeHex(customization.surfaceColor);
  const messageOut = sanitizeHex(customization.messageOutColor);
  const messageIn = sanitizeHex(customization.messageInColor);
  const text = sanitizeHex(customization.textColor);

  if(primary) {
    const {r, g, b} = hexToRgb(primary);
    root.style.setProperty('--primary-color', primary);
    root.style.setProperty('--primary-color-rgb', `${r},${g},${b}`);
    root.style.setProperty('--secondary-color', primary);
  }
  if(accent) root.style.setProperty('--message-out-primary-color', accent);
  if(background) {
    root.style.setProperty('--body-background-color', background);
    root.style.setProperty('--background-color', background);
  }
  if(surface) root.style.setProperty('--surface-color', surface);
  if(messageOut) {
    const alpha = clamp((customization.bubbleTransparency ?? 100) / 100, 0.2, 1);
    root.style.setProperty('--message-out-background-color', alpha < 1 ? rgba(messageOut, alpha) : messageOut);
  }
  if(messageIn) {
    const alpha = clamp((customization.bubbleTransparency ?? 100) / 100, 0.2, 1);
    root.style.setProperty('--message-background-color', alpha < 1 ? rgba(messageIn, alpha) : messageIn);
  }
  if(text) {
    root.style.setProperty('--primary-text-color', text);
  }

  if(typeof customization.borderRadius === 'number') {
    const radius = clamp(customization.borderRadius, 0, 24);
    root.style.setProperty('--border-radius', radius + 'px');
  }

  if(customization.fontFamily) {
    const allowed = ['system-ui', 'Roboto', 'Segoe UI', 'Arial', 'Georgia', 'monospace'];
    if(allowed.includes(customization.fontFamily)) {
      root.style.setProperty('--font-family', customization.fontFamily === 'system-ui' ? 'Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' : customization.fontFamily);
    }
  }

  if(typeof customization.fontSize === 'number') {
    const size = clamp(customization.fontSize, 12, 20);
    root.style.setProperty('--messages-text-size', String(size));
  }

  if(typeof customization.density === 'number') {
    const density = clamp(customization.density, -2, 2);
    root.style.setProperty('--leafole-density', String(density));
  }

  if(typeof customization.shadowIntensity === 'number') {
    const shadow = clamp(customization.shadowIntensity, 0, 100) / 100;
    root.style.setProperty('--leafole-shadow-intensity', String(shadow));
  }
}
