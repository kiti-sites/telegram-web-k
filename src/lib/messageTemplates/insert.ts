import {hotReloadGuard} from '@lib/solidjs/hotReloadGuardProvider';

export function insertMessageTemplateIntoCurrentChat(content: string) {
  const chat = hotReloadGuard.appImManager?.chat;
  const input = chat?.input as any;
  const field = input?.messageInputField?.input as HTMLElement | undefined;
  if(!field || !input) return false;

  field.focus();
  const selection = field.ownerDocument.getSelection();
  if(!selection) return false;

  if(selection.rangeCount === 0 || !field.contains(selection.anchorNode)) {
    const range = field.ownerDocument.createRange();
    range.selectNodeContents(field);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  const ok = document.execCommand('insertText', false, content);
  if(!ok) {
    const range = selection.rangeCount ? selection.getRangeAt(0) : null;
    if(range && field.contains(range.commonAncestorContainer)) {
      range.deleteContents();
      const node = document.createTextNode(content);
      range.insertNode(node);
      range.setStartAfter(node);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      field.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: content, composed: true}));
      return true;
    }
    return false;
  }

  return true;
}
