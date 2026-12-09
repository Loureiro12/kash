import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '../theme';
import { Icon } from '../icons';

export interface CheckCircleProps {
  checked: boolean;
  /** circle: 26px redondo verde (contas fixas) · square: 24px r7 vermelho (confirmar exclusão) */
  shape?: 'circle' | 'square';
  /** esperando o servidor: troca o check por um spinner (mantém a cor do estado atual) */
  loading?: boolean;
  testID?: string;
}

/** Indicador de check (não é clicável sozinho; o pai controla o toque). */
export function CheckCircle({ checked, shape = 'circle', loading = false, testID }: CheckCircleProps) {
  const { colors } = useTheme();
  const isCircle = shape === 'circle';
  const size = isCircle ? 26 : 24;
  const activeColor = isCircle ? colors.accent : colors.neg;
  const onActive = isCircle ? '#0B0C0E' : '#FFFFFF';
  return (
    <View
      testID={testID}
      accessibilityState={{ checked, busy: loading }}
      style={{
        width: size,
        height: size,
        borderRadius: isCircle ? size / 2 : 7,
        borderWidth: 2,
        borderColor: checked ? activeColor : colors.muted,
        backgroundColor: checked ? activeColor : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={checked ? onActive : colors.muted} style={{ transform: [{ scale: 0.7 }] }} testID={testID ? `${testID}-loading` : undefined} />
      ) : checked ? (
        <Icon name="check" size={13} color={onActive} strokeWidth={3.5} />
      ) : null}
    </View>
  );
}
