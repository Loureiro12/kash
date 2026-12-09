import { LinearGradient } from 'expo-linear-gradient';
import { usePathname, useRouter, type Href } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Pressable, Text, layout, radii, shadows, useTheme, withAlpha, type IconName } from '@/design-system';
import { useKashStore } from '@/store';

interface TabDef {
  key: string;
  label: string;
  icon: IconName;
  href: Href;
  match: (pathname: string) => boolean;
}

const TABS: TabDef[] = [
  { key: 'home', label: 'Início', icon: 'home', href: '/', match: (p) => p === '/' || p === '/index' },
  { key: 'analysis', label: 'Análise', icon: 'chart', href: '/analysis', match: (p) => p.startsWith('/analysis') },
  { key: 'cards', label: 'Cartões', icon: 'card', href: '/cards', match: (p) => p.startsWith('/cards') },
  { key: 'accounts', label: 'Contas', icon: 'wallet', href: '/accounts', match: (p) => p.startsWith('/accounts') },
  // perfil: a inicial da pessoa no lugar do ícone (ativa também nas páginas internas do perfil)
  { key: 'profile', label: 'Perfil', icon: 'home', href: '/profile', match: (p) => p === '/profile' || p.startsWith('/profile/') },
];

/** abas à esquerda do + (o resto fica à direita) */
const LEFT = 3;

/**
 * Tab bar flutuante (pílula 66px, 20px das laterais, 32px do fundo) com 5 abas
 * (Início, Análise, Cartões | + | Contas, Perfil) e botão + (54px) sempre no centro: cada lado ocupa
 * metade da barra. Em páginas internas nenhuma aba fica ativa; nas do perfil, o Perfil fica.
 */
export function FloatingTabBar() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const openSheet = useKashStore((s) => s.openSheet);
  const bottom = Math.max(insets.bottom - 2, 20);

  // telas focadas, sem a tab bar: boas-vindas, importação (rodapé próprio), limite mensal (teclado numérico) e assistente (campo de texto)
  if (pathname === '/welcome' || pathname === '/import' || pathname === '/profile/budget' || pathname === '/assistant') return null;

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }} testID="tab-bar">
      <LinearGradient
        pointerEvents="none"
        colors={[withAlpha(colors.bg, 0), colors.bg, colors.bg]}
        locations={[0, 0.3, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: layout.tabBarHeight + bottom + 24 }}
      />
      <View style={{ paddingHorizontal: layout.tabBarSideInset, paddingBottom: bottom, paddingTop: 10 }}>
        <View
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              height: layout.tabBarHeight,
              borderRadius: radii.pill,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.line,
              paddingHorizontal: 8,
            },
            shadows.tabBar,
          ]}
        >
          <View style={{ flex: 1, flexDirection: 'row' }}>
            {TABS.slice(0, LEFT).map((t) => (
              <TabButton key={t.key} tab={t} active={t.match(pathname)} onPress={() => router.navigate(t.href)} />
            ))}
          </View>
          <Pressable
            onPress={() => openSheet('expense')}
            testID="tab-add"
            haptic="medium"
            accessibilityRole="button"
            accessibilityLabel="Lançar gasto"
            style={[
              {
                width: layout.tabBarPlusSize,
                height: layout.tabBarPlusSize,
                borderRadius: layout.tabBarPlusSize / 2,
                backgroundColor: colors.accent,
                alignItems: 'center',
                justifyContent: 'center',
              },
              shadows.plusButton,
            ]}
          >
            <Icon name="plus" size={24} color={colors.onAccent} strokeWidth={2.8} />
          </Pressable>
          <View style={{ flex: 1, flexDirection: 'row' }}>
            {TABS.slice(LEFT).map((t) => (
              <TabButton key={t.key} tab={t} active={t.match(pathname)} onPress={() => router.navigate(t.href)} />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

function TabButton({ tab, active, onPress }: { tab: TabDef; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const color = active ? colors.accentText : colors.muted;
  const initial = useKashStore((s) => (s.user.name.trim()[0] ?? 'K').toUpperCase());
  return (
    <Pressable
      onPress={onPress}
      testID={`tab-${tab.key}`}
      haptic="selection"
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: active }}
      style={{ flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', gap: 4 }}
    >
      {tab.key === 'profile' ? (
        <View
          style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? colors.accentText : colors.surface2, borderWidth: active ? 0 : 1.5, borderColor: colors.muted }}
          testID="tab-profile-avatar"
        >
          <Text variant="microBold" color={active ? colors.bg : colors.muted}>
            {initial}
          </Text>
        </View>
      ) : (
        <Icon name={tab.icon} size={22} color={color} />
      )}
      <Text variant="tab" color={color} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
        {tab.label}
      </Text>
    </Pressable>
  );
}
