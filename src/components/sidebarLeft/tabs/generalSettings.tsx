import {createSignal, For, onCleanup, onMount, Show} from 'solid-js';
import {GrowHeightReveal} from '@helpers/solid/animations';
import Section from '@components/section';
import Row from '@components/rowTsx';
import RangeSettingSelector from '@components/rangeSettingSelector';
import RadioFieldTsx from '@components/radioFieldTsx';
import CheckboxFieldTsx from '@components/checkboxFieldTsx';
import Modes from '@config/modes';
import {i18n, LangPackKey} from '@lib/langPack';
import I18n from '@lib/langPack';
import rootScope from '@lib/rootScope';
import {useAppSettings} from '@stores/appSettings';
import {useSuperTab} from '@components/solidJsTabs/superTabProvider';
import {subscribeOn} from '@helpers/solid/subscribeOn';
import IS_GEOLOCATION_SUPPORTED from '@environment/geolocationSupport';
import {StateSettings} from '@config/state';
import {AccentPreset, getAccentPresetsForBase, presetThemeId} from '@config/themePresets';
import {BaseTheme} from '@layer';
import Scrollable from '@components/scrollable2';
import themeController from '@helpers/themeController';
import liteMode from '@helpers/liteMode';
import {joinDeepPath} from '@helpers/object/setDeepProperty';
import eachMinute from '@helpers/eachMinute';
import fastSmoothScroll from '@helpers/fastSmoothScroll';
import ChatThemesPicker from '@components/chatThemesPicker';
import ChatBackgroundStore from '@lib/chatBackgroundStore';
import appDownloadManager from '@lib/appDownloadManager';
import {hotReloadGuard} from '@lib/solidjs/hotReloadGuardProvider';
import openSettingsTab from '@components/openSettingsTab';
import useSpeechToTextAvailable from '@components/sidebarLeft/tabs/speechToTextAvailable';
import {applyThemeCustomization, DEFAULT_THEME_CUSTOMIZATION, THEME_CUSTOMIZATION_PRESETS, ThemeCustomization} from '@helpers/themeCustomization';
import {applyCustomCss, applySavedCustomCss, CUSTOM_CSS_MAX_LENGTH, getCustomCssState, removeCustomCssStyleElement, sanitizeCustomCss, setCustomCssState, validateCustomCss} from '@helpers/customCss';

const SettingsSection = () => {
  const [tab] = useSuperTab();
  const [appSettings, setAppSettings] = useAppSettings();
  const speechToTextAvailable = useSpeechToTextAvailable();

  const liteModeStatus = (): LangPackKey =>
    appSettings.liteMode.all ? 'Checkbox.Enabled' : 'Checkbox.Disabled';

  const liteModeStatusEl = new I18n.IntlElement();

  const onUpdate = () => {
    liteModeStatusEl.compareAndUpdate({key: liteModeStatus()});
  };

  onMount(() => {
    onUpdate();
    ChatBackgroundStore.preloadWallPapers(rootScope.managers, appDownloadManager);
  });
  subscribeOn(rootScope)('settings_updated', onUpdate);

  return (
    <Section name="Settings">
      <RangeSettingSelector
        textLeft={i18n('TextSize')}
        textRight={(value) => '' + value}
        step={1}
        value={appSettings.messagesTextSize}
        minValue={12}
        maxValue={20}
        onChange={(value) => setAppSettings('messagesTextSize', value)}
      />
      <Row clickable={() => tab.slider.createTab(hotReloadGuard.tabs.AppChatBackgroundTab).open()}>
        <Row.Icon icon="appearance_filled" />
        <Row.Title>{i18n('ChatBackground')}</Row.Title>
      </Row>
      <Show when={Modes.a11y}>
        <Row>
          <Row.CheckboxFieldToggle>
            <CheckboxFieldTsx stateKey={joinDeepPath('settings', 'increaseContrast')} toggle />
          </Row.CheckboxFieldToggle>
          <Row.Title>{i18n('GeneralSettings.IncreaseContrast')}</Row.Title>
          <Row.Subtitle>{i18n('GeneralSettings.IncreaseContrastInfo')}</Row.Subtitle>
        </Row>
      </Show>
      <Row clickable={() => tab.slider.createTab(hotReloadGuard.tabs.AppPowerSavingTab).open()}>
        <Row.Icon icon="sputnik_filled" />
        <Row.Title titleRight={liteModeStatusEl.element} titleRightSecondary>
          {i18n('LiteMode.EnableText')}
        </Row.Title>
      </Row>
      <Show when={speechToTextAvailable()}>
        <Row clickable={() => openSettingsTab(tab.slider, hotReloadGuard.tabs.AppSpeechToTextTab)}>
          <Row.Icon icon="microphone_filled" />
          <Row.Title>{i18n('SpeechToText.Title')}</Row.Title>
        </Row>
      </Show>
    </Section>
  );
};

const THEME_VARIANTS: [StateSettings['theme'], LangPackKey][] = [
  ['day', 'ThemeDay'],
  ['night', 'ThemeNight'],
  ['light', 'ThemeLight'],
  ['tinted', 'ThemeTinted'],
  ['system', 'AutoNightSystemDefault']
];

const ThemeSection = () => {
  const stateKey = joinDeepPath('settings', 'theme');

  const readThemeState = () => {
    const theme = themeController.getTheme();
    return {id: String(theme.id ?? ''), name: theme.name};
  };
  const [themeState, setThemeState] = createSignal(readThemeState(), {
    equals: (a, b) => a.id === b.id && a.name === b.name
  });
  subscribeOn(rootScope)('theme_changed', () => setThemeState(readThemeState()));

  const selectedThemeId = () => themeState().id;
  const pickerBaseTheme = (): BaseTheme['_'] => themeController.getBaseThemeForName(themeState().name);

  subscribeOn(rootScope)('settings_updated', ({key}) => {
    if(key === stateKey) {
      rootScope.dispatchEvent('theme_change');
    }
  });

  // Only the tinted base has accent-dependent wallpapers and surface colours, so only it can offer the accent picker.
  const [isDark, setIsDark] = createSignal(themeController.getResolvedThemeName() === 'tinted');
  subscribeOn(rootScope)('theme_changed', () => setIsDark(themeController.getResolvedThemeName() === 'tinted'));

  return (
    <Section name="ColorTheme">
      <ChatThemesPicker
        selectedId={selectedThemeId}
        baseTheme={pickerBaseTheme}
        onSelect={(theme) => themeController.applyNewTheme(theme)}
        recenterOnBaseChange
      />
      <form style={{'margin-top': '.5rem'}}>
        {THEME_VARIANTS.map(([value, langKey]) => (
          <Row>
            <Row.RadioField>
              <RadioFieldTsx name="theme" value={value} stateKey={stateKey} />
            </Row.RadioField>
            <Row.Title>{i18n(langKey)}</Row.Title>
          </Row>
        ))}
      </form>
      <GrowHeightReveal when={isDark()} appear={false} class="accent-picker-frame">
        <AccentPickerRow />
      </GrowHeightReveal>
    </Section>
  );
};

const hexFromInt = (n: number) => '#' + n.toString(16).padStart(6, '0');

const AccentPickerRow = () => {
  let scrollableEl: HTMLDivElement;

  const computeState = () => {
    const theme = themeController.getTheme();
    const base = themeController.getBaseThemeForName(theme.name);
    const presets = getAccentPresetsForBase(base);
    const isTinted = base === 'baseThemeTinted';
    let activeId = String(theme.id ?? '');
    // The factory tinted theme has an empty id but uses the first preset's blue colours. Mark that swatch active after a reset.
    if(isTinted && activeId === '' && presets.length) {
      activeId = presetThemeId(presets[0]);
    }
    return {presets, activeId, showDefault: !isTinted};
  };

  const [state, setState] = createSignal(computeState());

  const scrollActiveIntoView = () => {
    const active = scrollableEl?.querySelector<HTMLElement>('.accent-circle--active');
    if(!active) return;
    fastSmoothScroll({
      element: active,
      container: scrollableEl,
      axis: 'x',
      position: 'center'
    });
  };

  subscribeOn(rootScope)('theme_changed', () => {
    setState(computeState());
    queueMicrotask(scrollActiveIntoView);
  });

  const onDefault = () => themeController.resetActiveTheme();
  const onPreset = (preset: AccentPreset) => themeController.applyAccentPreset(preset);

  return (
    <Scrollable axis="x" class="accent-picker" ref={(el) => (scrollableEl = el)}>
      <Show when={state().showDefault}>
        <div
          class="accent-circle accent-circle--default"
          classList={{'accent-circle--active': state().activeId === ''}}
          onClick={onDefault}
          title="Default"
        >
          <div class="accent-circle__inner" />
        </div>
      </Show>
      <For each={state().presets}>{(preset) => {
        const accent = hexFromInt(preset.accent_color);
        const fill1 = hexFromInt(preset.message_colors[0] ?? preset.accent_color);
        const fill2 = preset.message_colors[1] !== undefined ? hexFromInt(preset.message_colors[1]) : fill1;
        return (
          <div
            class="accent-circle"
            classList={{'accent-circle--active': state().activeId === presetThemeId(preset)}}
            style={{
              '--accent-circle-ring': accent,
              '--accent-circle-fill-1': fill1,
              '--accent-circle-fill-2': fill2
            }}
            onClick={() => onPreset(preset)}
          >
            <div class="accent-circle__inner" />
          </div>
        );
      }}</For>
    </Scrollable>
  );
};

const ThemeCustomizationSection = () => {
  const [appSettings, setAppSettings] = useAppSettings();
  const customization = () => appSettings.themeCustomization || DEFAULT_THEME_CUSTOMIZATION;

  const update = (patch: Partial<ThemeCustomization>) => {
    const next = {...customization(), ...patch, enabled: true};
    setAppSettings('themeCustomization', next);
  };

  const reset = () => {
    setAppSettings('themeCustomization', {enabled: false});
    themeController.setTheme();
  };

  const applyPreset = (value: ThemeCustomization) => {
    setAppSettings('themeCustomization', {...value});
    if(!value.enabled) themeController.setTheme();
  };

  const colorInput = (label: string, key: keyof ThemeCustomization) => (
    <Row>
      <Row.Title>{label}</Row.Title>
      <Row.RightContent>
        <input
          type="color"
          value={(customization()[key] as string) || '#3390ec'}
          onInput={(e) => update({[key]: (e.currentTarget as HTMLInputElement).value} as Partial<ThemeCustomization>)}
        />
      </Row.RightContent>
    </Row>
  );

  return (
    <Section name={'Theme customization' as any} caption={'Customize colors and layout. Changes apply in real time.' as any}>
      <Row>
        <Row.CheckboxFieldToggle>
          <CheckboxFieldTsx
            checked={!!customization().enabled}
            toggle
            onChange={() => {
              const enabled = !customization().enabled;
              const next = {...customization(), enabled};
              setAppSettings('themeCustomization', next);
              if(!enabled) themeController.setTheme();
            }}
          />
        </Row.CheckboxFieldToggle>
        <Row.Title>Enable custom theme</Row.Title>
      </Row>
      {colorInput('Primary color', 'primaryColor')}
      {colorInput('Accent color', 'accentColor')}
      {colorInput('Background color', 'backgroundColor')}
      {colorInput('Surface color', 'surfaceColor')}
      {colorInput('Outgoing message color', 'messageOutColor')}
      {colorInput('Incoming message color', 'messageInColor')}
      {colorInput('Text color', 'textColor')}
      <RangeSettingSelector
        textLeft={'Font size' as any}
        textRight={(value) => '' + value}
        step={1}
        value={customization().fontSize || appSettings.messagesTextSize}
        minValue={12}
        maxValue={20}
        onChange={(value) => update({fontSize: value})}
      />
      <RangeSettingSelector
        textLeft={'Border radius' as any}
        textRight={(value) => value + 'px'}
        step={1}
        value={customization().borderRadius ?? 12}
        minValue={0}
        maxValue={24}
        onChange={(value) => update({borderRadius: value})}
      />
      <RangeSettingSelector
        textLeft={'Bubble opacity' as any}
        textRight={(value) => value + '%'}
        step={5}
        value={customization().bubbleTransparency ?? 100}
        minValue={20}
        maxValue={100}
        onChange={(value) => update({bubbleTransparency: value})}
      />
      <Row>
        <Row.Title>Font</Row.Title>
        <Row.RightContent>
          <select
            value={customization().fontFamily || 'system-ui'}
            onChange={(e) => update({fontFamily: (e.currentTarget as HTMLSelectElement).value})}
          >
            <option value="system-ui">System</option>
            <option value="Roboto">Roboto</option>
            <option value="Segoe UI">Segoe UI</option>
            <option value="Arial">Arial</option>
            <option value="Georgia">Georgia</option>
            <option value="monospace">Monospace</option>
          </select>
        </Row.RightContent>
      </Row>
      <div style={{display: 'flex', gap: '8px', padding: '0 1rem 1rem', 'flex-wrap': 'wrap'}}>
        <For each={THEME_CUSTOMIZATION_PRESETS}>{(preset) => (
          <button class="btn-primary btn-transparent primary" onClick={() => applyPreset(preset.value)}>{preset.title}</button>
        )}</For>
      </div>
      <Row clickable={reset}>
        <Row.Title>Reset to default</Row.Title>
      </Row>
    </Section>
  );
};

const DistanceUnitsSection = () => {
  const stateKey = joinDeepPath('settings', 'distanceUnit');
  const radios: [StateSettings['distanceUnit'], LangPackKey][] = [
    ['kilometers', 'DistanceUnitsKilometers'],
    ['miles', 'DistanceUnitsMiles']
  ];

  return (
    <Section name="DistanceUnitsTitle">
      <form>
        {radios.map(([value, langKey]) => (
          <Row>
            <Row.RadioField>
              <RadioFieldTsx name="distance-unit" value={value} stateKey={stateKey} />
            </Row.RadioField>
            <Row.Title>{i18n(langKey)}</Row.Title>
          </Row>
        ))}
      </form>
    </Section>
  );
};

const TimeFormatSection = () => {
  const stateKey = joinDeepPath('settings', 'timeFormat');
  const formats: [StateSettings['timeFormat'], LangPackKey][] = [
    ['h12', 'General.TimeFormat.h12'],
    ['h23', 'General.TimeFormat.h23']
  ];

  const items = formats.map(([format, langKey]) => {
    const [subtitle, setSubtitle] = createSignal<string>('');
    return {format, langKey, subtitle, setSubtitle};
  });

  const updateAll = () => {
    const date = new Date();
    items.forEach(({format, setSubtitle}) => {
      const str = date.toLocaleTimeString('en-us-u-hc-' + format, {
        hour: '2-digit',
        minute: '2-digit'
      });
      setSubtitle(str);
    });
  };

  updateAll();
  const cancel = eachMinute(updateAll);
  onCleanup(cancel);

  return (
    <Section name="General.TimeFormat">
      <form>
        {items.map(({format, langKey, subtitle}) => (
          <Row>
            <Row.RadioField>
              <RadioFieldTsx name="time-format" value={format} stateKey={stateKey} />
            </Row.RadioField>
            <Row.Title>{i18n(langKey)}</Row.Title>
            <Row.Subtitle>{subtitle()}</Row.Subtitle>
          </Row>
        ))}
      </form>
    </Section>
  );
};

const CustomCssSection = () => {
  const initial = getCustomCssState();
  const [enabled, setEnabled] = createSignal(initial.enabled);
  const [savedCss, setSavedCss] = createSignal(initial.css || '');
  const [draft, setDraft] = createSignal(initial.css || '');
  const [errors, setErrors] = createSignal<string[]>([]);
  const [status, setStatus] = createSignal('');
  const [livePreview, setLivePreview] = createSignal(true);
  let fileInput: HTMLInputElement | undefined;
  let previewTimer = 0;

  const dirty = () => draft() !== savedCss();

  onCleanup(() => {
    window.clearTimeout(previewTimer);
    if(dirty()) {
      const state = getCustomCssState();
      if(state.enabled && state.css.trim()) applyCustomCss(state.css, true);
      else removeCustomCssStyleElement();
    }
  });

  const lineNumbers = () => {
    const count = Math.max(1, draft().split('\n').length);
    return Array.from({length: count}, (_, i) => String(i + 1)).join('\n');
  };

  const schedulePreview = (value: string) => {
    window.clearTimeout(previewTimer);
    previewTimer = window.setTimeout(() => {
      if(!livePreview()) return;
      const result = applyCustomCss(sanitizeCustomCss(value), true);
      setErrors(result.ok ? [] : result.errors);
      if(result.ok) setStatus('Preview applied (not saved).');
    }, 300);
  };

  const onApply = () => {
    const css = sanitizeCustomCss(draft());
    const result = applyCustomCss(css, true);
    setErrors(result.errors);
    setStatus(result.ok ? 'Preview applied (not saved).' : '');
  };

  const onSave = () => {
    const css = sanitizeCustomCss(draft());
    const result = validateCustomCss(css);
    setErrors(result.errors);
    if(!result.ok) return;
    setCustomCssState({enabled: enabled(), css, updatedAt: Date.now()});
    setSavedCss(css);
    setDraft(css);
    applyCustomCss(css, enabled());
    setStatus('Saved.');
  };

  const onCancel = () => {
    setDraft(savedCss());
    setErrors([]);
    setStatus('Changes discarded.');
    const state = getCustomCssState();
    if(state.enabled && state.css.trim()) applyCustomCss(state.css, true);
    else removeCustomCssStyleElement();
  };

  const onClear = () => {
    setDraft('');
    setErrors([]);
    setStatus('Editor cleared (not saved).');
    schedulePreview('');
  };

  const onResetSaved = () => {
    setDraft('');
    setSavedCss('');
    setEnabled(false);
    setErrors([]);
    setCustomCssState({enabled: false, css: '', updatedAt: Date.now()});
    removeCustomCssStyleElement();
    setStatus('Custom CSS reset.');
  };

  const onToggle = () => {
    const next = !enabled();
    setEnabled(next);
    setCustomCssState({enabled: next, css: savedCss(), updatedAt: Date.now()});
    if(next) {
      if(savedCss().trim()) {
        const result = applyCustomCss(savedCss(), true);
        setErrors(result.errors);
        setStatus(result.ok ? 'Custom CSS enabled.' : '');
      } else {
        removeCustomCssStyleElement();
        setStatus('Custom CSS enabled. Save CSS to apply it.');
      }
    } else {
      removeCustomCssStyleElement();
      setStatus('Custom CSS disabled.');
    }
  };

  const onExport = () => {
    const blob = new Blob([draft()], {type: 'text/css;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'telefole-custom.css';
    a.click();
    URL.revokeObjectURL(url);
  };

  const onImportClick = () => fileInput?.click();

  const onImport = async(e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if(!file) return;
    const text = sanitizeCustomCss(await file.text());
    setDraft(text);
    setErrors([]);
    setStatus('CSS imported. Review and save.');
  };

  return (
    <Section name={'Custom CSS' as any} caption={'For advanced users. CSS only (no JavaScript). Changes can be previewed before saving.' as any}>
      <Row>
        <Row.CheckboxFieldToggle>
          <CheckboxFieldTsx checked={enabled()} toggle onChange={onToggle} />
        </Row.CheckboxFieldToggle>
        <Row.Title>Enable custom CSS</Row.Title>
        <Row.Subtitle>{dirty() ? 'Unsaved changes' : (enabled() ? 'Enabled' : 'Disabled')}</Row.Subtitle>
      </Row>
      <Row>
        <Row.CheckboxFieldToggle>
          <CheckboxFieldTsx checked={livePreview()} toggle onChange={() => {
            const next = !livePreview();
            setLivePreview(next);
            if(next) schedulePreview(draft());
          }} />
        </Row.CheckboxFieldToggle>
        <Row.Title>Live preview</Row.Title>
        <Row.Subtitle>Applies draft while typing (not saved)</Row.Subtitle>
      </Row>
      <div style={{padding: '0 1rem 1rem', display: 'flex', 'flex-direction': 'column', gap: '0.75rem'}}>
        <div style={{display: 'flex', border: '1px solid var(--border-color)', 'border-radius': '12px', overflow: 'hidden', background: 'var(--surface-color)'}}>
          <pre style={{margin: '0', padding: '0.75rem 0.5rem', 'text-align': 'right', color: 'var(--secondary-text-color)', 'user-select': 'none', 'min-width': '3rem', 'line-height': '1.5', 'font-family': 'monospace', 'font-size': '13px'}}>{lineNumbers()}</pre>
          <textarea
            value={draft()}
            onInput={(e) => {
              const value = (e.currentTarget as HTMLTextAreaElement).value;
              setDraft(value);
              setStatus('');
              schedulePreview(value);
            }}
            spellcheck={false}
            placeholder={'/* Custom CSS */\n.message { border-radius: 12px; }'}
            style={{flex: '1', 'min-height': '220px', resize: 'vertical', border: '0', outline: 'none', padding: '0.75rem', background: 'transparent', color: 'var(--primary-text-color)', 'font-family': 'monospace', 'font-size': '13px', 'line-height': '1.5'}}
          />
        </div>
        <div style={{color: 'var(--secondary-text-color)', 'font-size': '12px'}}>
          {`${draft().length}/${CUSTOM_CSS_MAX_LENGTH} characters`}
        </div>
        <Show when={errors().length > 0}>
          <div style={{color: 'var(--danger-color)', 'font-size': '13px', 'white-space': 'pre-wrap'}}>{errors().join('\n')}</div>
        </Show>
        <Show when={!!status()}>
          <div style={{color: 'var(--secondary-text-color)', 'font-size': '13px'}}>{status()}</div>
        </Show>
        <div style={{display: 'flex', gap: '8px', 'flex-wrap': 'wrap'}}>
          <button class="btn-primary btn-transparent primary" onClick={onApply}>Apply preview</button>
          <button class="btn-primary btn-color-primary" onClick={onSave}>Save</button>
          <button class="btn-primary btn-transparent primary" onClick={onCancel}>Restore saved</button>
          <button class="btn-primary btn-transparent primary" onClick={onClear}>Clear</button>
          <button class="btn-primary btn-transparent danger" onClick={onResetSaved}>Reset saved</button>
          <button class="btn-primary btn-transparent primary" onClick={onExport}>Export</button>
          <button class="btn-primary btn-transparent primary" onClick={onImportClick}>Import</button>
        </div>
        <input ref={fileInput} type="file" accept=".css,text/css" style={{display: 'none'}} onChange={onImport} />
        <div style={{color: 'var(--secondary-text-color)', 'font-size': '12px'}}>
          Limitations: CSS is local to this browser/account context, capped at 20,000 characters, and blocks obvious external/dangerous constructs (@import, external url(), javascript:, etc.). CSS can still affect layout/readability; use Reset if needed.
        </div>
      </div>
    </Section>
  );
};

const GeneralSettings = () => {
  return (
    <>
      <SettingsSection />
      <ThemeSection />
      <ThemeCustomizationSection />
      {IS_GEOLOCATION_SUPPORTED && <DistanceUnitsSection />}
      <TimeFormatSection />
      <CustomCssSection />
    </>
  );
};

export default GeneralSettings;
