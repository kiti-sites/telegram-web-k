import {hotReloadGuard} from '@lib/solidjs/hotReloadGuardProvider';

export function insertMessageTemplateIntoCurrentChat(content: string) {
  const chat = hotReloadGuard.appImManager?.chat;
  const input = chat?.input;
  const field = input?.messageInputField as unknown as HTMLElement | undefined;
  if(!field || !input) return false;

  field.focus();
  const selection = field.ownerDocument.getSelection();
  if(!selection) return false;

  const ok = document.execCommand('insertText', false, content);
  if(!ok) {
    const range = selection.rangeCount ? selection.getRangeAt(0) : null;
    if(range) {
      range.deleteContents();
      range.insertNode(document.createTextNode(content));
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
      field.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: content}));
      return true;
    }
    return false;
  }

  return true;
}
