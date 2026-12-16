import {registerCommands, getCommands} from '@lib/commandPalette/registry';
import {hotReloadGuard} from '@lib/solidjs/hotReloadGuardProvider';
import openSettingsTab from '@components/openSettingsTab';
import rootScope from '@lib/rootScope';
import {listMessageTemplates} from '@lib/messageTemplates/store';
import {insertMessageTemplateIntoCurrentChat} from '@lib/messageTemplates/insert';

let registered = false;

function openSettings() {
  const {appSidebarLeft, tabs} = hotReloadGuard;
  if(!appSidebarLeft || !tabs?.AppGeneralSettingsTab) return;
  openSettingsTab(appSidebarLeft, tabs.AppGeneralSettingsTab);
}

export function ensureDefaultCommands() {
  if(registered || getCommands().length) return;
  registered = true;

  registerCommands([
    {
      id: 'open-settings',
      title: 'Open settings',
      category: 'settings',
      keywords: ['settings', 'preferences', 'configuracoes', 'configurações', 'ajustes'],
      icon: 'settings',
      run: openSettings
    },
    {
      id: 'open-saved-messages',
      title: 'Open saved messages',
      category: 'navigation',
      keywords: ['saved', 'messages', 'mensagens salvas', 'salvas'],
      icon: 'savedmessages',
      run: () => {
        const myId = rootScope.myId;
        if(!myId) return;
        hotReloadGuard.appImManager?.setInnerPeer({peerId: myId.toPeerId()});
      }
    },
    {
      id: 'open-archived-chats',
      title: 'Open archived chats',
      category: 'navigation',
      keywords: ['archived', 'archive', 'arquivadas', 'arquivo'],
      icon: 'archive',
      run: () => {
        const {appSidebarLeft, tabs} = hotReloadGuard;
        const ctor = tabs?.AppArchivedTab;
        if(!appSidebarLeft || !ctor) return;
        appSidebarLeft.createTab(ctor).open();
      }
    },
    {
      id: 'open-search',
      title: 'Open search',
      category: 'actions',
      keywords: ['search', 'find', 'buscar', 'pesquisa'],
      icon: 'search',
      run: () => {
        const sidebar = hotReloadGuard.appSidebarLeft as any;
        sidebar?.initSearch?.().open?.();
      }
    },
    {
      id: 'open-advanced-search',
      title: 'Advanced search',
      category: 'actions',
      keywords: ['advanced search', 'search filters', 'buscar mensagens', 'pesquisa avancada', 'pesquisa avançada', 'filtros'],
      icon: 'search',
      run: async() => {
        const {default: showAdvancedSearchPopup} = await import('@components/popups/advancedSearch');
        const peerId = hotReloadGuard.appImManager?.chat?.peerId;
        showAdvancedSearchPopup(peerId);
      }
    },
    {
      id: 'open-notifications-settings',
      title: 'Notifications settings',
      category: 'settings',
      keywords: ['notifications', 'notificacoes', 'notificações'],
      icon: 'unmute',
      run: () => {
        const {appSidebarLeft, tabs} = hotReloadGuard;
        if(!appSidebarLeft || !tabs?.AppNotificationsTab) return;
        openSettingsTab(appSidebarLeft, tabs.AppNotificationsTab);
      }
    },
    {
      id: 'open-privacy-settings',
      title: 'Privacy and security',
      category: 'settings',
      keywords: ['privacy', 'security', 'privacidade', 'seguranca', 'segurança'],
      icon: 'lock',
      run: () => {
        const {appSidebarLeft, tabs} = hotReloadGuard;
        if(!appSidebarLeft || !tabs?.AppPrivacyAndSecurityTab) return;
        openSettingsTab(appSidebarLeft, tabs.AppPrivacyAndSecurityTab);
      }
    },
    {
      id: 'open-chat-folders',
      title: 'Chat folders',
      category: 'settings',
      keywords: ['folders', 'pastas'],
      icon: 'folder',
      run: () => {
        const {appSidebarLeft, tabs} = hotReloadGuard;
        if(!appSidebarLeft || !tabs?.AppChatFoldersTab) return;
        openSettingsTab(appSidebarLeft, tabs.AppChatFoldersTab);
      }
    },
    {
      id: 'open-contacts',
      title: 'Open contacts',
      category: 'navigation',
      keywords: ['contacts', 'contatos'],
      icon: 'user',
      run: () => {
        const {appSidebarLeft, tabs} = hotReloadGuard;
        if(!appSidebarLeft || !tabs?.AppContactsTab) return;
        appSidebarLeft.createTab(tabs.AppContactsTab).open();
      }
    },
    {
      id: 'open-custom-css',
      title: 'Custom CSS',
      category: 'settings',
      keywords: ['custom css', 'css', 'appearance', 'theme', 'style', 'aparencia', 'aparência', 'personalizar', 'estilo'],
      icon: 'colorize',
      run: openSettings
    },
    {
      id: 'open-message-templates',
      title: 'Message templates',
      category: 'actions',
      keywords: ['templates', 'modelos', 'template', 'mensagens prontas'],
      icon: 'edit',
      run: async() => {
        const {default: showMessageTemplatesPopup} = await import('@components/popups/messageTemplates');
        showMessageTemplatesPopup('manage');
      }
    },
    {
      id: 'insert-message-template',
      title: 'Insert message template',
      category: 'actions',
      keywords: ['insert', 'template', 'modelo', 'inserir'],
      icon: 'message',
      enabled: () => !!hotReloadGuard.appImManager?.chat?.input,
      run: async() => {
        const {default: showMessageTemplatesPopup} = await import('@components/popups/messageTemplates');
        showMessageTemplatesPopup('insert');
      }
    },
    {
      id: 'open-scheduled-messages',
      title: 'Open scheduled messages',
      category: 'actions',
      keywords: ['schedule', 'scheduled', 'agendadas', 'agendar'],
      icon: 'schedule',
      enabled: () => !!hotReloadGuard.appImManager?.chat?.peerId,
      run: () => {
        const peerId = hotReloadGuard.appImManager?.chat?.peerId;
        if(!peerId) return;
        hotReloadGuard.appImManager.openScheduled(peerId);
      }
    }
  ]);
}
