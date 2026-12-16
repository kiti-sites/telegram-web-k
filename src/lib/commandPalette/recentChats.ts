import {Command} from '@lib/commandPalette/registry';
import rootScope from '@lib/rootScope';
import {hotReloadGuard} from '@lib/solidjs/hotReloadGuardProvider';
import getPeerTitle from '@components/wrappers/getPeerTitle';

export async function getRecentChatCommands(): Promise<Command[]> {
  try {
    const dialogs = await rootScope.managers.dialogsStorage.getDialogs({filterId: 0});
    const slice = (dialogs?.dialogs || []).slice(0, 8);
    const commands: Command[] = [];
    for(const dialog of slice) {
      const peerId = dialog.peerId;
      if(!peerId) continue;
      const title = await getPeerTitle({peerId, plainText: true});
      commands.push({
        id: 'open-chat-' + peerId,
        title: title || String(peerId),
        category: 'chats',
        keywords: ['chat', 'conversation', 'conversa', title || ''],
        icon: 'user',
        run: () => {
          hotReloadGuard.appImManager?.setInnerPeer({peerId});
        }
      });
    }
    return commands;
  } catch{
    return [];
  }
}
