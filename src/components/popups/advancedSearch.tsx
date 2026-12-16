import {createSignal, For, Show} from 'solid-js';
import PopupElement, {createPopup} from '@components/popups/indexTsx';
import {hotReloadGuard} from '@lib/solidjs/hotReloadGuardProvider';
import rootScope from '@lib/rootScope';
import type {MyInputMessagesFilter} from '@appManagers/appMessagesManager';
import {bindManagersToSession} from '@lib/accounts/bindManagersToAccount';

type SearchFilter = '' | 'inputMessagesFilterPhotos' | 'inputMessagesFilterVideo' | 'inputMessagesFilterDocument' | 'inputMessagesFilterUrl' | 'inputMessagesFilterVoice' | 'inputMessagesFilterMusic' | 'inputMessagesFilterRoundVideo';

const FILTERS: Array<{id: SearchFilter, label: string}> = [
  {id: '', label: 'All'},
  {id: 'inputMessagesFilterPhotos', label: 'Photos'},
  {id: 'inputMessagesFilterVideo', label: 'Videos'},
  {id: 'inputMessagesFilterDocument', label: 'Files'},
  {id: 'inputMessagesFilterUrl', label: 'Links'},
  {id: 'inputMessagesFilterVoice', label: 'Voice'},
  {id: 'inputMessagesFilterRoundVideo', label: 'Video messages'},
  {id: 'inputMessagesFilterMusic', label: 'Music'}
];

function formatDate(ts?: number) {
  if(!ts) return '';
  try {
    return new Date(ts * 1000).toLocaleString();
  } catch(e) {
    return '';
  }
}

export default function showAdvancedSearchPopup(initPeerId?: PeerId) {
  createPopup(() => {
    const [query, setQuery] = createSignal('');
    const [peerId, setPeerId] = createSignal<PeerId | undefined>(initPeerId);
    const [filter, setFilter] = createSignal<SearchFilter>('');
    const [minDate, setMinDate] = createSignal('');
    const [maxDate, setMaxDate] = createSignal('');
    const [loading, setLoading] = createSignal(false);
    const [error, setError] = createSignal('');
    const [results, setResults] = createSignal<any[]>([]);
    const [nextOffsetId, setNextOffsetId] = createSignal(0);
    const [hasMore, setHasMore] = createSignal(false);
    const [peerTitle, setPeerTitle] = createSignal('');

    const updatePeerTitle = async() => {
      const p = peerId();
      if(!p) {
        setPeerTitle('No chat selected (use current chat)');
        return;
      }
      const managers = bindManagersToSession(rootScope.managers);
      try {
        const title = await (managers.appPeersManager as any).getPeerTitle(p, false, true);
        setPeerTitle(title || String(p));
      } catch(e) {
        setPeerTitle(String(p));
      }
    };
    void updatePeerTitle();

    const parseDate = (value: string, endOfDay = false) => {
      if(!value) return undefined;
      const d = new Date(value + (endOfDay ? 'T23:59:59' : 'T00:00:00'));
      const ts = Math.floor(d.getTime() / 1000);
      return Number.isFinite(ts) ? ts : undefined;
    };

    const doSearch = async(loadMore = false) => {
      const p = peerId();
      if(!p) {
        setError('Select a chat first. This advanced search currently runs within a specific chat using Telegram search/history APIs.');
        setResults([]);
        setHasMore(false);
        return;
      }

      const managers = bindManagersToSession(rootScope.managers);
      setLoading(true);
      setError('');
      try {
        const f = filter();
        const inputFilter = f ? ({_: f} as unknown as MyInputMessagesFilter) : undefined;
        const res: any = await managers.appMessagesManager.getHistory({
          peerId: p,
          query: query().trim() || undefined,
          inputFilter,
          minDate: parseDate(minDate()),
          maxDate: parseDate(maxDate(), true),
          offsetId: loadMore ? nextOffsetId() : 0,
          limit: 20,
          addOffset: 0
        } as any);

        const ids: number[] = (res?.history || []).slice();
        const resolved = (await Promise.all(ids.map((mid: number) => managers.appMessagesManager.getMessageByPeer(p, mid)))).filter(Boolean);
        const merged = loadMore ? [...results(), ...resolved] : resolved;
        setResults(merged);
        const last = merged[merged.length - 1] as any;
        setNextOffsetId(last?.mid || 0);
        setHasMore(ids.length >= 20 && !!last?.mid);
      } catch(e: any) {
        console.error(e);
        setError(e?.message || 'Search failed.');
        if(!loadMore) setResults([]);
        setHasMore(false);
      } finally {
        setLoading(false);
      }
    };

    const clearFilters = () => {
      setQuery('');
      setFilter('');
      setMinDate('');
      setMaxDate('');
      setResults([]);
      setError('');
      setHasMore(false);
      setNextOffsetId(0);
    };

    const useCurrentChat = () => {
      const current = hotReloadGuard.appImManager?.chat?.peerId;
      setPeerId(current || undefined);
      void updatePeerTitle();
    };

    let popupEl: any;
    const openResult = (message: any) => {
      if(!message?.peerId || !message?.mid) return;
      hotReloadGuard.appImManager?.setInnerPeer({peerId: message.peerId, lastMsgId: message.mid});
      popupEl?.hide();
    };

    return (
      <PopupElement ref={(el: any) => { popupEl = el; }} class="popup-advanced-search" closable>
        <PopupElement.Header>
          <PopupElement.CloseButton />
          <PopupElement.Title title={'Advanced Search' as any} />
        </PopupElement.Header>
        <PopupElement.Body>
          <div style={{padding: '0 1rem 1rem', display: 'flex', 'flex-direction': 'column', gap: '0.75rem'}}>
            <div style={{color: 'var(--secondary-text-color)', 'font-size': '13px'}}>
              Scope: <b>{peerTitle()}</b>
            </div>
            <div style={{display: 'flex', gap: '8px', 'flex-wrap': 'wrap'}}>
              <button class="btn-primary btn-transparent primary" onClick={useCurrentChat}>Use current chat</button>
              <button class="btn-primary btn-transparent primary" onClick={() => { setPeerId(undefined); void updatePeerTitle(); }}>Clear chat scope</button>
              <button class="btn-primary btn-transparent danger" onClick={clearFilters}>Clear filters</button>
            </div>
            <input class="input-field-input" value={query()} onInput={(e) => setQuery(e.currentTarget.value)} placeholder="Search text" />
            <div style={{display: 'flex', gap: '8px', 'flex-wrap': 'wrap'}}>
              <label style={{display: 'flex', 'flex-direction': 'column', gap: '4px', 'font-size': '12px', color: 'var(--secondary-text-color)'}}>
                From date
                <input type="date" class="input-field-input" value={minDate()} onInput={(e) => setMinDate(e.currentTarget.value)} />
              </label>
              <label style={{display: 'flex', 'flex-direction': 'column', gap: '4px', 'font-size': '12px', color: 'var(--secondary-text-color)'}}>
                To date
                <input type="date" class="input-field-input" value={maxDate()} onInput={(e) => setMaxDate(e.currentTarget.value)} />
              </label>
            </div>
            <div style={{display: 'flex', gap: '6px', 'flex-wrap': 'wrap'}}>
              <For each={FILTERS}>{(item) => (
                <button class={`btn-primary btn-transparent ${filter() === item.id ? 'primary' : ''}`} style={filter() === item.id ? {'font-weight': '600'} : {}} onClick={() => setFilter(item.id)}>
                  {item.label}
                </button>
              )}</For>
            </div>
            <div style={{display: 'flex', gap: '8px'}}>
              <button class="btn-primary btn-color-primary" disabled={loading()} onClick={() => { setNextOffsetId(0); void doSearch(false); }}>
                {loading() ? 'Searching...' : 'Search'}
              </button>
            </div>
            <Show when={!!error()}>
              <div style={{color: 'var(--danger-color)', 'font-size': '13px'}}>{error()}</div>
            </Show>
            <div style={{display: 'flex', 'flex-direction': 'column', gap: '8px'}}>
              <For each={results()}>{(message: any) => (
                <button class="btn-primary btn-transparent" style={{'text-align': 'left', padding: '0.75rem', border: '1px solid var(--border-color)', 'border-radius': '10px', background: 'var(--surface-color)'}} onClick={() => openResult(message)}>
                  <div style={{display: 'flex', 'justify-content': 'space-between', gap: '8px', 'font-size': '12px', color: 'var(--secondary-text-color)'}}>
                    <span>{message.fromId ? String(message.fromId) : 'Message'}</span>
                    <span>{formatDate(message.date)}</span>
                  </div>
                  <div style={{color: 'var(--primary-text-color)', 'white-space': 'pre-wrap', 'word-break': 'break-word', 'margin-top': '4px'}}>
                    {(message.message || []).slice(0, 220)}
                  </div>
                </button>
              )}</For>
            </div>
            <Show when={!loading() && !results().length && !error()}>
              <div style={{color: 'var(--secondary-text-color)', 'font-size': '13px'}}>No results yet. Choose filters and press Search.</div>
            </Show>
            <Show when={hasMore()}>
              <button class="btn-primary btn-transparent primary" disabled={loading()} onClick={() => void doSearch(true)}>Load more</button>
            </Show>
            <div style={{color: 'var(--secondary-text-color)', 'font-size': '12px'}}>
              Uses Telegram search/history APIs. Scope is a specific chat. Sender/forwarded-specific filters are limited by API support.
            </div>
          </div>
        </PopupElement.Body>
      </PopupElement>
    );
  });
}
