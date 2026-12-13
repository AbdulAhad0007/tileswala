import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../data/AppContext';
import { ACCENT_COLORS } from '../theme/themes';

export function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ScreenContainer: React.FC<{ children: React.ReactNode; maxWidth?: number }> = ({
  children,
  maxWidth = 540,
}) => {
  const { palette } = useApp();
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.surface }]} edges={['top', 'left', 'right']}>
      <View style={[styles.inner, { maxWidth }]}>{children}</View>
    </SafeAreaView>
  );
};

export const TopBar: React.FC<{
  title: string;
  subtitle?: string;
  onBack?: () => void;
  trailing?: React.ReactNode;
}> = ({ title, subtitle, onBack, trailing }) => {
  const { palette } = useApp();
  return (
    <View style={styles.topBar}>
      {onBack && (
        <TouchableOpacity
          onPress={onBack}
          style={[styles.backBtn, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
        >
          <Ionicons name="arrow-back" size={20} color={palette.onSurface} />
        </TouchableOpacity>
      )}
      <View style={{ flex: 1 }}>
        <Text style={[styles.topTitle, { color: palette.onSurface }]}>{title}</Text>
        {!!subtitle && <Text style={[styles.topSub, { color: palette.onSurfaceVariant }]}>{subtitle}</Text>}
      </View>
      {trailing}
    </View>
  );
};

export const CoinPill: React.FC<{ coins: number; onPress?: () => void }> = ({ coins, onPress }) => {
  const { palette } = useApp();
  return (
    <TouchableOpacity
      disabled={!onPress}
      onPress={onPress}
      style={[styles.coinPill, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
    >
      <Ionicons name="logo-bitcoin" size={16} color={ACCENT_COLORS.warning} />
      <Text style={[styles.monoText, { color: palette.onSurface }]}>{coins}</Text>
    </TouchableOpacity>
  );
};

export const StarRow: React.FC<{ stars: number; size?: number }> = ({ stars, size = 16 }) => {
  const { palette } = useApp();
  return (
    <View style={{ flexDirection: 'row', gap: 3 }}>
      {[1, 2, 3].map((i) => (
        <Ionicons
          key={i}
          name={i <= stars ? 'star' : 'star-outline'}
          size={size}
          color={i <= stars ? ACCENT_COLORS.warning : palette.outline}
        />
      ))}
    </View>
  );
};

export const MiniBoardPreview: React.FC<{ count?: number; tileColors: string[]; size?: number }> = ({
  count = 3,
  tileColors,
  size = 56,
}) => {
  const { palette } = useApp();
  const n = Math.max(2, Math.min(4, count));
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        backgroundColor: palette.surfaceContainerLow,
        borderWidth: 1,
        borderColor: palette.outlineVariant,
        padding: 4,
        gap: 2,
      }}
    >
      {Array.from({ length: n }).map((_, r) => (
        <View key={r} style={{ flex: 1, flexDirection: 'row', gap: 2 }}>
          {Array.from({ length: n }).map((__, c) => {
            const filled = (r + c) % 2 === 0;
            const color = tileColors[(r * n + c) % tileColors.length];
            return (
              <View
                key={c}
                style={{
                  flex: 1,
                  borderRadius: 3,
                  backgroundColor: filled ? color : palette.gridCell,
                }}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
};

export type DockTabKey = 'home' | 'puzzles' | 'marketplace' | 'profile';

export const BottomDock: React.FC<{
  current: DockTabKey;
  onNavigate: (route: DockTabKey) => void;
}> = ({ current, onNavigate }) => {
  const { palette } = useApp();
  const tabs: { key: DockTabKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: 'home', label: 'Home', icon: 'home' },
    { key: 'puzzles', label: 'Puzzles', icon: 'grid' },
    { key: 'marketplace', label: 'Market', icon: 'cart' },
    { key: 'profile', label: 'Profile', icon: 'person' },
  ];

  return (
    <SafeAreaView
      edges={['bottom']}
      style={[
        styles.dock,
        { backgroundColor: palette.surfaceContainer, borderTopColor: palette.outlineVariant },
      ]}
    >
      <View style={styles.dockRow}>
        {tabs.map((t) => {
          const active = current === t.key;
          return (
            <TouchableOpacity key={t.key} style={styles.dockTab} onPress={() => onNavigate(t.key)}>
              <Ionicons
                name={t.icon}
                size={21}
                color={active ? ACCENT_COLORS.primary : palette.onSurfaceVariant}
              />
              <Text
                style={[
                  styles.dockLabel,
                  { color: active ? ACCENT_COLORS.primary : palette.onSurfaceVariant, fontWeight: active ? '700' : '500' },
                ]}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  inner: { flex: 1, width: '100%', alignSelf: 'center', paddingHorizontal: 16 },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 22, fontWeight: '700' },
  topSub: { fontSize: 12, marginTop: 2 },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  monoText: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  dock: { borderTopWidth: 1, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  dockRow: { flexDirection: 'row', paddingVertical: 6, paddingHorizontal: 8 },
  dockTab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, gap: 2 },
  dockLabel: { fontSize: 11 },
});
