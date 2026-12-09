import { fireEvent, screen } from '@testing-library/react-native';
import React, { useState } from 'react';
import { Button, Dialog, useDialog, type ConfirmOptions } from '@/design-system';
import { renderWithTheme } from '@/test/render';

function ConfirmHarness({ options, onResult }: { options: ConfirmOptions; onResult: (ok: boolean) => void }) {
  const dialog = useDialog();
  return <Button label="Abrir" testID="open" onPress={() => void dialog.confirm(options).then(onResult)} />;
}

async function openConfirm(options: ConfirmOptions = { title: 'Excluir cartão?', message: 'Não dá pra desfazer.' }) {
  const onResult = jest.fn();
  await renderWithTheme(<ConfirmHarness options={options} onResult={onResult} />);
  await fireEvent.press(screen.getByTestId('open'));
  return onResult;
}

describe('useDialog().confirm', () => {
  it('mostra título, mensagem e os rótulos padrão; Confirmar resolve true', async () => {
    const onResult = await openConfirm();
    expect(screen.getByTestId('dialog-title')).toHaveTextContent('Excluir cartão?');
    expect(screen.getByTestId('dialog-message')).toHaveTextContent('Não dá pra desfazer.');
    expect(screen.getByTestId('dialog-confirm')).toHaveTextContent('Confirmar');
    expect(screen.getByTestId('dialog-cancel')).toHaveTextContent('Cancelar');
    await fireEvent.press(screen.getByTestId('dialog-confirm'));
    expect(onResult).toHaveBeenCalledWith(true);
    expect(onResult).toHaveBeenCalledTimes(1);
  });

  it('Cancelar e tocar fora resolvem false', async () => {
    const onCancel = await openConfirm();
    await fireEvent.press(screen.getByTestId('dialog-cancel'));
    expect(onCancel).toHaveBeenCalledWith(false);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('tocar fora resolve false', async () => {
    const onResult = await openConfirm();
    await fireEvent.press(screen.getByTestId('dialog-overlay', { includeHiddenElements: true }));
    expect(onResult).toHaveBeenCalledWith(false);
  });

  it('aceita rótulos e testID próprios', async () => {
    await openConfirm({ title: 'Sair?', confirmLabel: 'Sair', cancelLabel: 'Ficar', tone: 'danger', testID: 'bye' });
    expect(screen.getByTestId('bye-confirm')).toHaveTextContent('Sair');
    expect(screen.getByTestId('bye-cancel')).toHaveTextContent('Ficar');
  });
});

describe('Dialog', () => {
  it('controlado: botões livres chamam o onPress e fecham', async () => {
    const pick = jest.fn();
    function Harness() {
      const [open, setOpen] = useState(true);
      return (
        <Dialog
          visible={open}
          title="Lançar a entrada?"
          actions={[
            { label: 'Lançar', onPress: () => pick('lancar'), testID: 'a1' },
            { label: 'Só marcar', variant: 'surface', onPress: () => pick('marcar'), testID: 'a2' },
            { label: 'Cancelar', testID: 'a3' },
          ]}
          onClose={() => setOpen(false)}
        />
      );
    }
    await renderWithTheme(<Harness />);
    await fireEvent.press(screen.getByTestId('a2'));
    expect(pick).toHaveBeenCalledWith('marcar');
  });
});
