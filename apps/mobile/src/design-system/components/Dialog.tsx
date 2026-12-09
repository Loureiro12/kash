import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '../theme';
import { Icon, type IconName } from '../icons';
import { motion } from '../tokens/motion';
import { radii } from '../tokens/radii';
import { shadows } from '../tokens/shadows';
import { Button, type ButtonVariant } from './Button';
import { Pressable } from './Pressable';
import { Text } from './Text';

export type DialogTone = 'default' | 'danger';

export interface DialogAction {
  label: string;
  /** default: 'primary' no primeiro botão, 'ghost' nos demais */
  variant?: ButtonVariant;
  onPress?: () => void;
  testID?: string;
}

export interface DialogProps {
  visible: boolean;
  title: string;
  message?: string;
  /** ícone num círculo acima do título */
  icon?: IconName;
  /** 'danger' pinta o ícone de vermelho (ações que apagam ou saem) */
  tone?: DialogTone;
  /** botões empilhados, na ordem dada: a ação principal primeiro, "Cancelar" por último */
  actions: DialogAction[];
  /** tocar fora, voltar do Android ou um botão: o diálogo fecha */
  onClose: () => void;
  /** tocar fora fecha (default true) */
  dismissable?: boolean;
  /** conteúdo extra entre a mensagem e os botões */
  children?: React.ReactNode;
  testID?: string;
}

/**
 * Diálogo centralizado do Kash (no lugar do Alert nativo): overlay, cartão com ícone opcional,
 * título, mensagem e botões empilhados. Entrada em fade + escala 0.94→1.
 * Para confirmar uma ação de qualquer tela, prefira `useDialog().confirm(...)`.
 */
export function Dialog({ visible, title, message, icon, tone = 'default', actions, onClose, dismissable = true, children, testID = 'dialog' }: DialogProps) {
  const { colors } = useTheme();
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);

  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      progress.value = withTiming(1, { duration: motion.duration.base, easing: motion.easing.sheet });
    } else {
      progress.value = withTiming(0, { duration: motion.duration.fast, easing: motion.easing.standard }, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
  }, [visible, progress]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.94 + progress.value * 0.06 }],
  }));

  if (!mounted) return null;

  const danger = tone === 'danger';
  // a ação roda antes de fechar: o host sabe que fechou por um botão (e não por tocar fora)
  const press = (action: DialogAction) => {
    action.onPress?.();
    onClose();
  };

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root} pointerEvents={visible ? 'auto' : 'none'}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }, overlayStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={dismissable ? onClose : undefined}
            haptic={false}
            pressedOpacity={1}
            accessibilityLabel="Fechar"
            testID={`${testID}-overlay`}
          />
        </Animated.View>
        <Animated.View
          testID={testID}
          accessibilityViewIsModal
          // gesto de voltar do VoiceOver (o fundo fica fora da leitura enquanto o diálogo está aberto)
          onAccessibilityEscape={dismissable ? onClose : undefined}
          accessibilityRole="alert"
          style={[styles.card, { backgroundColor: colors.bg, borderColor: colors.line }, shadows.dialog, cardStyle]}
        >
          {icon ? (
            <View style={[styles.icon, { backgroundColor: danger ? colors.negSoft : colors.posSoft }]}>
              <Icon name={icon} size={22} color={danger ? colors.neg : colors.accentText} />
            </View>
          ) : null}
          <View style={styles.texts}>
            <Text variant="pageTitle" style={styles.center} testID={`${testID}-title`}>
              {title}
            </Text>
            {message ? (
              <Text variant="subtitle" color="muted" style={styles.center} testID={`${testID}-message`}>
                {message}
              </Text>
            ) : null}
          </View>
          {children}
          <View style={styles.actions}>
            {actions.map((action, i) => (
              <Button
                key={action.label}
                label={action.label}
                variant={action.variant ?? (i === 0 ? 'primary' : 'ghost')}
                size="md"
                onPress={() => press(action)}
                testID={action.testID ?? `${testID}-action-${i}`}
              />
            ))}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

export interface ConfirmOptions {
  title: string;
  message?: string;
  icon?: IconName;
  tone?: DialogTone;
  /** default "Confirmar" */
  confirmLabel?: string;
  /** default "Cancelar" */
  cancelLabel?: string;
  testID?: string;
}

export interface ShowDialogOptions extends Omit<DialogProps, 'visible' | 'onClose' | 'children'> {
  /** chamado quando fecha sem botão (tocar fora, voltar do Android) */
  onDismiss?: () => void;
}

interface DialogApi {
  /** abre um diálogo com botões livres */
  show: (options: ShowDialogOptions) => void;
  /** pergunta e resolve true (confirmou) ou false (cancelou, tocou fora ou voltou) */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const DialogContext = createContext<DialogApi | null>(null);

/** Diálogos de qualquer tela: `const ok = await useDialog().confirm({ title: 'Excluir?' })`. */
export function useDialog(): DialogApi {
  const api = useContext(DialogContext);
  if (!api) throw new Error('useDialog precisa do <DialogProvider> (app/_layout.tsx).');
  return api;
}

/** Hospeda o diálogo único do app; fica dentro do ThemeProvider. */
export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<ShowDialogOptions | null>(null);
  const [visible, setVisible] = useState(false);
  // uma ação de botão fecha antes de rodar: o onDismiss só vale para fechar sem botão
  const pendingDismiss = useRef<(() => void) | undefined>(undefined);

  const show = useCallback((options: ShowDialogOptions) => {
    pendingDismiss.current?.();
    pendingDismiss.current = options.onDismiss;
    setCurrent(options);
    setVisible(true);
  }, []);

  const confirm = useCallback(
    ({ confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', tone, ...rest }: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        const testID = rest.testID ?? 'dialog';
        show({
          ...rest,
          tone,
          testID,
          onDismiss: () => resolve(false),
          actions: [
            { label: confirmLabel, variant: tone === 'danger' ? 'danger' : 'primary', onPress: () => resolve(true), testID: `${testID}-confirm` },
            { label: cancelLabel, variant: 'ghost', onPress: () => resolve(false), testID: `${testID}-cancel` },
          ],
        });
      }),
    [show],
  );

  const close = useCallback(() => {
    const dismiss = pendingDismiss.current;
    pendingDismiss.current = undefined;
    setVisible(false);
    dismiss?.();
  }, []);

  const api = useMemo(() => ({ show, confirm }), [show, confirm]);

  // botão: tira o onDismiss antes de fechar, para a ação não resolver duas vezes
  const actions = (current?.actions ?? []).map((a) => ({
    ...a,
    onPress: () => {
      pendingDismiss.current = undefined;
      a.onPress?.();
    },
  }));

  return (
    <DialogContext.Provider value={api}>
      {children}
      {current ? <Dialog {...current} actions={actions} visible={visible} onClose={close} /> : null}
    </DialogContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  card: { width: '100%', maxWidth: 380, borderRadius: radii.cardXl, borderWidth: StyleSheet.hairlineWidth, padding: 24, gap: 16, alignItems: 'center' },
  icon: { width: 52, height: 52, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
  texts: { gap: 8, alignSelf: 'stretch' },
  center: { textAlign: 'center' },
  actions: { gap: 8, alignSelf: 'stretch', marginTop: 4 },
});
