import {defineStories} from '../registry';

defineStories('Telefole', [
  {
    id: 'messageTemplates/manage',
    title: 'Message templates — manage',
    open: async() => {
      const {default: showMessageTemplatesPopup} = await import('@components/popups/messageTemplates');
      showMessageTemplatesPopup('manage');
    }
  },
  {
    id: 'messageTemplates/insert',
    title: 'Message templates — insert',
    open: async() => {
      const {default: showMessageTemplatesPopup} = await import('@components/popups/messageTemplates');
      showMessageTemplatesPopup('insert');
    }
  },
  {
    id: 'advancedSearch/default',
    title: 'Advanced search',
    managers: (ctx) => ({
      appPeersManager: {
        getPeerTitle: async() => 'Saved Messages'
      },
      appMessagesManager: {
        getHistory: async() => ({history: [ctx.mid('private')]}),
        getMessageByPeer: async() => ctx.message('private')
      }
    }),
    open: async(ctx) => {
      const {default: showAdvancedSearchPopup} = await import('@components/popups/advancedSearch');
      showAdvancedSearchPopup(ctx.peer('private'));
    }
  }
]);
