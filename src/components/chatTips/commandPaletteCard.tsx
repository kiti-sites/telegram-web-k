import TipCard, {useTipReady} from '@components/chatTips/tipCard';

export default function CommandPaletteTipCard() {
  const markReady = useTipReady();
  markReady();

  return (
    <TipCard
      title={'Command Palette'}
      buttons={[]}
      contentTitle={'Dica / Tip'}
      description={'Para encontrar funções escondidas, basta clicar Ctrl + K (Cmd + K no Mac). / To find hidden features, press Ctrl + K (Cmd + K on Mac).'}
    >
      <div style={{display: 'flex', 'align-items': 'center', 'justify-content': 'center', gap: '12px', padding: '24px 16px', color: 'var(--primary-text-color)'}}>
        <div style={{display: 'inline-flex', 'align-items': 'center', gap: '8px', padding: '10px 14px', 'border-radius': '12px', background: 'var(--surface-color)', border: '1px solid var(--border-color)', 'font-weight': '600'}}>
          <span>Ctrl</span>
          <span>+</span>
          <span>K</span>
        </div>
        <span style={{color: 'var(--secondary-text-color)'}}>funções escondidas / hidden features</span>
      </div>
    </TipCard>
  );
}
