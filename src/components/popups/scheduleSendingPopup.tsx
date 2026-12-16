import {createSignal, Show} from 'solid-js';
import showDatePickerPopup from '@components/popups/datePicker';
import PopupElement from '@components/popups/indexTsx';
import Button from '@components/buttonTsx';
import Row from '@components/rowTsx';
import InlineSelect from '@components/sidebarLeft/tabs/passcodeLock/inlineSelect';
import {IconTsx} from '@components/iconTsx';
import I18n, {i18n} from '@lib/langPack';
import {hideToast, toastNew} from '@components/toast';
import anchorCallback from '@helpers/dom/anchorCallback';
import {SEND_WHEN_ONLINE_TIMESTAMP} from '@appManagers/constants';
import rootScope from '@lib/rootScope';
import tsNow from '@helpers/tsNow';
import {hotReloadGuard} from '@lib/solidjs/hotReloadGuardProvider';

const DAY = 86400;
const REPEAT_OPTIONS: {value: number, label: () => HTMLElement}[] = [
  {value: 0, label: () => i18n('Never')},
  {value: DAY, label: () => i18n('Schedule.Repeat.Daily')},
  {value: 7 * DAY, label: () => i18n('Schedule.Repeat.Weekly')},
  {value: 14 * DAY, label: () => i18n('Schedule.Repeat.Biweekly')},
  {value: 30 * DAY, label: () => i18n('Schedule.Repeat.Monthly')},
  {value: 91 * DAY, label: () => i18n('Schedule.Repeat.Every3Months')},
  {value: 182 * DAY, label: () => i18n('Schedule.Repeat.Every6Months')},
  {value: 365 * DAY, label: () => i18n('Schedule.Repeat.Yearly')}
];

const SCHEDULE_MIN_SECONDS = 10;

export function refuseScheduleTimeInPast(timestamp: number) {
  if(timestamp === SEND_WHEN_ONLINE_TIMESTAMP || timestamp > tsNow(true) + SCHEDULE_MIN_SECONDS) {
    return false;
  }

  toastNew({langPackKey: 'Schedule.TimeInPast'});
  return true;
}

export type ScheduleSendingPopupOptions = {
  initDate?: Date,
  addMinutes?: boolean,
  initRepeatPeriod?: number,
  initSilent?: boolean,
  canSendSilently?: boolean,
  canSendWhenOnline?: boolean,
  onPick: (timestamp: number, repeatPeriod: number | undefined, silent: boolean) => void
};

function formatTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch{
    return '';
  }
}

function makeQuickDate(kind: '15m' | '30m' | '1h' | 'tonight' | 'tomorrow') {
  const now = new Date();
  const d = new Date(now);
  if(kind === '15m') d.setMinutes(d.getMinutes() + 15);
  else if(kind === '30m') d.setMinutes(d.getMinutes() + 30);
  else if(kind === '1h') d.setHours(d.getHours() + 1);
  else if(kind === 'tonight') {
    d.setHours(20, 0, 0, 0);
    if(d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
  } else if(kind === 'tomorrow') {
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
  }
  return d;
}

export default function showScheduleSendingPopup(opts: ScheduleSendingPopupOptions): void {
  // Plain mutable variable rather than a Solid signal �?" we only need to read
  // it once at confirm time, and the RepeatRow component owns the reactive
  // state internally for its own UI.
  let selectedRepeatPeriod = opts.initRepeatPeriod || 0;
  let selectedSilent = !!opts.initSilent;
  const popupRef: {current?: any} = {};

  const pick = (timestamp: number, repeatPeriod?: number) => {
    if(refuseScheduleTimeInPast(timestamp)) {
      return false;
    }

    opts.onPick(timestamp, repeatPeriod ?? (selectedRepeatPeriod || undefined), selectedSilent);
    popupRef.current?.hide();
    return true;
  };

  showDatePickerPopup({
    initDate: opts.initDate ?? new Date(),
    addMinutes: opts.addMinutes ?? (opts.initDate === undefined),
    minDate: new Date(),
    withTime: true,
    onPick: (timestamp) => {
      return pick(timestamp);
    },
    headerActions: opts.canSendSilently === false ? undefined : () => (
      <SilentToggle
        initValue={selectedSilent}
        onChange={(value) => selectedSilent = value}
      />
    ),
    bodyAfter: () => (
      <div style={{padding: '0 1rem 0.5rem', display: 'flex', 'flex-direction': 'column', gap: '0.5rem'}}>
        <div style={{display: 'flex', 'flex-wrap': 'wrap', gap: '0.5rem'}}>
          <button class="btn-primary btn-transparent primary" onClick={() => pick(Math.floor(makeQuickDate('15m').getTime() / 1000))}>In 15 min</button>
          <button class="btn-primary btn-transparent primary" onClick={() => pick(Math.floor(makeQuickDate('30m').getTime() / 1000))}>In 30 min</button>
          <button class="btn-primary btn-transparent primary" onClick={() => pick(Math.floor(makeQuickDate('1h').getTime() / 1000))}>In 1 hour</button>
          <button class="btn-primary btn-transparent primary" onClick={() => pick(Math.floor(makeQuickDate('tonight').getTime() / 1000))}>Tonight</button>
          <button class="btn-primary btn-transparent primary" onClick={() => pick(Math.floor(makeQuickDate('tomorrow').getTime() / 1000))}>Tomorrow</button>
        </div>
        <div style={{color: 'var(--secondary-text-color)', 'font-size': 'var(--font-size-14)'}}>
          {`Time zone: ${formatTimeZone()}`}
        </div>
        <RepeatRow
          initValue={opts.initRepeatPeriod || 0}
          onChange={(v) => selectedRepeatPeriod = v}
        />
      </div>
    ),
    footerAfter: opts.canSendWhenOnline ? () => (
      <PopupElement.FooterButton
        color="secondary"
        class="popup-schedule-secondary"
        langKey="Schedule.SendWhenOnline"
        callback={() => pick(SEND_WHEN_ONLINE_TIMESTAMP)}
      />
    ) : undefined
  });

  popupRef.current = (PopupElement as any).POPUPS?.at(-1);
}

function SilentToggle(props: {initValue: boolean, onChange: (value: boolean) => void}) {
  const [silent, setSilent] = createSignal(props.initValue);

  const onClick = () => {
    const value = !silent();
    setSilent(value);
    props.onChange(value);
  };

  return (
    <Button.Icon
      icon={silent() ? 'mute' : 'unmute'}
      class="date-picker-silent primary"
      tabIndex={0}
      aria-pressed={silent()}
      aria-label={I18n.format('Chat.Send.WithoutSound', true)}
      on:keydown={(event) => {
        if(event.key === 'Enter') event.stopPropagation();
      }}
      onClick={onClick}
    />
  );
}

function RepeatRow(props: {initValue: number, onChange: (value: number) => void}) {
  const [value, setValue] = createSignal(props.initValue);
  const [selectOpen, setSelectOpen] = createSignal(false);
  let rowEl: HTMLElement;

  function onClick() {
    if(!rootScope.premium) {
      toastNew({
        langPackKey: 'Schedule.Repeat.PremiumRequired',
        langPackArguments: [
          anchorCallback(() => {
            hideToast();
            hotReloadGuard.showPremiumPopup();
          })
        ]
      });
      return;
    }
    setSelectOpen((v) => !v);
  }

  return (
    <Row
      ref={rowEl}
      clickable={onClick}
      class="popup-schedule-repeat"
    >
      <Row.Title>{i18n('Schedule.Repeat')}</Row.Title>
      <Row.RightContent>
        <InlineSelect
          value={value()}
          onChange={(next: number) => {
            setValue(next);
            props.onChange(next);
            setSelectOpen(false);
          }}
          options={REPEAT_OPTIONS}
          parent={rowEl}
          isOpen={selectOpen()}
          onClose={() => setSelectOpen(false)}
        />
        <Show when={!rootScope.premium}>
          <IconTsx icon="premium_lock" class="primary" />
        </Show>
      </Row.RightContent>
    </Row>
  );
}
