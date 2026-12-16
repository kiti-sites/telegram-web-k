import {createSignal, For, Show} from 'solid-js';
import PopupElement, {createPopup} from '@components/popups/indexTsx';
import {deleteMessageTemplate, listMessageTemplates, MessageTemplate, saveMessageTemplate, searchMessageTemplates} from '@lib/messageTemplates/store';
import {insertMessageTemplateIntoCurrentChat} from '@lib/messageTemplates/insert';

export default function showMessageTemplatesPopup(mode: 'manage' | 'insert' = 'manage') {
  createPopup(() => {
    const [query, setQuery] = createSignal('');
    const [items, setItems] = createSignal<MessageTemplate[]>(listMessageTemplates());
    const [name, setName] = createSignal('');
    const [content, setContent] = createSignal('');
    const [editingId, setEditingId] = createSignal<string | undefined>();
    const [showForm, setShowForm] = createSignal(mode === 'manage');

    const refresh = () => setItems(searchMessageTemplates(query()));
    const resetForm = () => {
      setEditingId(undefined);
      setName('');
      setContent('');
      if(mode === 'insert') setShowForm(false);
    };
    const save = () => {
      const n = name().trim();
      const c = content();
      if(!n || !c.trim()) return;
      saveMessageTemplate({id: editingId(), name: n, content: c});
      resetForm();
      refresh();
    };
    const startEdit = (item: MessageTemplate) => {
      setEditingId(item.id);
      setName(item.name);
      setContent(item.content);
      setShowForm(true);
    };
    const remove = (id: string) => {
      deleteMessageTemplate(id);
      if(editingId() === id) resetForm();
      refresh();
    };

    return (
      <PopupElement class="popup-message-templates" closable>
        <PopupElement.Header>
          <PopupElement.CloseButton />
          <PopupElement.Title title={(mode === 'insert' ? 'Insert template' : 'Message templates') as any} />
        </PopupElement.Header>
        <PopupElement.Body>
          <div style={{padding: '0 1rem 1rem', display: 'flex', 'flex-direction': 'column', gap: '0.75rem'}}>
            <input class="input-field-input" placeholder="Search templates..." value={query()} onInput={(e) => { setQuery(e.currentTarget.value); refresh(); }} />
            <Show when={mode === 'insert' && !showForm()}>
              <div style={{display: 'flex', gap: '8px', 'flex-wrap': 'wrap'}}>
                <button class="btn-primary btn-color-primary" onClick={() => { resetForm(); setShowForm(true); }}>Create new template</button>
              </div>
            </Show>
            <Show when={showForm()}>
              <input class="input-field-input" placeholder="Template name" value={name()} onInput={(e) => setName(e.currentTarget.value)} />
              <textarea class="input-field-input" placeholder="Template content" value={content()} onInput={(e) => setContent(e.currentTarget.value)} style={{'min-height': '96px', resize: 'vertical'}} />
              <div style={{display: 'flex', gap: '8px', 'flex-wrap': 'wrap'}}>
                <button class="btn-primary btn-color-primary" onClick={save}>{editingId() ? 'Save changes' : 'Create template'}</button>
                <Show when={mode === 'insert' || !!editingId()}>
                  <button class="btn-primary btn-transparent primary" onClick={resetForm}>Cancel</button>
                </Show>
              </div>
            </Show>
            <div style={{display: 'flex', 'flex-direction': 'column', gap: '0.5rem'}}>
              <For each={items()}>{(item) => (
                <div style={{border: '1px solid var(--border-color)', 'border-radius': '12px', padding: '0.75rem', display: 'flex', 'flex-direction': 'column', gap: '0.5rem'}}>
                  <div style={{'font-weight': '600'}}>{item.name}</div>
                  <div style={{'white-space': 'pre-wrap', color: 'var(--secondary-text-color)'}}>{item.content}</div>
                  <div style={{display: 'flex', gap: '8px', 'flex-wrap': 'wrap'}}>
                    <Show when={mode === 'insert'}>
                      <button class="btn-primary btn-color-primary" onClick={() => { const ok = insertMessageTemplateIntoCurrentChat(item.content); if(ok) { (document.querySelector('.popup-message-templates .popup-close') as HTMLElement)?.click(); } }}>Insert</button>
                    </Show>
                    <Show when={mode === 'manage'}>
                      <button class="btn-primary btn-transparent primary" onClick={() => startEdit(item)}>Edit</button>
                      <button class="btn-primary btn-transparent danger" onClick={() => remove(item.id)}>Delete</button>
                    </Show>
                  </div>
                </div>
              )}</For>
              <Show when={items().length === 0}>
                <div style={{color: 'var(--secondary-text-color)', padding: '0.5rem 0'}}>No templates found.</div>
              </Show>
            </div>
          </div>
        </PopupElement.Body>
      </PopupElement>
    );
  });
}
