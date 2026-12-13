import React, { useEffect, useRef } from 'react';
import { Animated, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../data/AppContext';
import { ACCENT_COLORS, PASTEL_TILES } from '../theme/themes';
import { BottomDock, CoinPill, DockTabKey, ScreenContainer } from '../components/CommonUI';

export const SplashScreen: React.FC<{ onFinished: () => void }> = ({ onFinished }) => {
  const { palette } = useApp();
  const progress = useRef(new Animated.Value(0)).current;

  const hasNavigatedRef = useRef(false);

  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: 1200, useNativeDriver: false }).start(() => {
      if (!hasNavigatedRef.current) {
        hasNavigatedRef.current = true;
        onFinished();
      }
    });
  }, []);

  const barWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={[styles.splashRoot, { backgroundColor: '#151820' }]}>
      <Image
        source={require('../../assets/splash-icon.png')}
        style={styles.splashLogo}
        resizeMode="contain"
      />

      <Text style={[styles.brand, { color: '#F3F5FA' }]}>TilesWala</Text>
      <Text style={[styles.tagline, { color: '#A8B0C2' }]}>
        Think Ahead. Draw Smart. Beat Every Level.
      </Text>

      <View style={[styles.track, { backgroundColor: '#252C38' }]}>
        <Animated.View style={[styles.trackFill, { width: barWidth }]} />
      </View>
    </View>
  );
};

export const HomeScreen: React.FC<{
  onPlay: () => void;
  onContinue: () => void;
  onDaily: () => void;
  onModes: () => void;
  onRewards: () => void;
  onThemes: () => void;
  onSettings: () => void;
  onNavigateTab: (tab: DockTabKey) => void;
}> = ({ onPlay, onContinue, onDaily, onModes, onRewards, onThemes, onSettings, onNavigateTab }) => {
  const { state, palette, completedCount, totalStars } = useApp();
  const masteryPct = Math.max(2, Math.min(100, (completedCount / 12000) * 100));

  return (
    <View style={{ flex: 1, backgroundColor: palette.surface }}>
      <ScreenContainer>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 12, gap: 16 }}>
          {/* Top Bar */}
          <View style={styles.headerRow}>
            <TouchableOpacity
              onPress={() => onNavigateTab('profile')}
              style={[styles.profilePill, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
            >
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarLetter}>{state.playerName.slice(0, 1).toUpperCase()}</Text>
              </View>
              <View>
                <Text style={[styles.playerName, { color: palette.onSurface }]}>{state.playerName}</Text>
                <Text style={{ fontSize: 11, color: palette.onSurfaceVariant }}>
                  {state.isGuest ? 'Guest · Local' : 'Synced'}
                </Text>
              </View>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TouchableOpacity
                onPress={onRewards}
                style={[styles.streakPill, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
              >
                <Ionicons name="flame" size={16} color={ACCENT_COLORS.error} />
                <Text style={[styles.mono, { color: palette.onSurface }]}>{state.currentStreak}d</Text>
              </TouchableOpacity>

              <CoinPill coins={state.coins} onPress={onRewards} />

              <TouchableOpacity
                onPress={onSettings}
                style={[styles.iconBtn, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
              >
                <Ionicons name="settings-outline" size={20} color={palette.onSurface} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Hero PLAY CTA */}
          <View style={[styles.card, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: ACCENT_COLORS.secondary }}>SHIKAKU LOGIC ARCADE</Text>
            <Text style={{ fontSize: 26, fontWeight: '700', color: palette.onSurface, lineHeight: 32 }}>
              Draw Rectangles.{'\n'}Master Every Grid.
            </Text>
            <TouchableOpacity style={styles.playBtn} onPress={onPlay}>
              <Ionicons name="play" size={20} color={ACCENT_COLORS.onPrimary} />
              <Text style={styles.playBtnText}>PLAY</Text>
            </TouchableOpacity>
          </View>

          {/* Continue Playing */}
          <TouchableOpacity
            onPress={onContinue}
            style={[styles.continueCard, { backgroundColor: palette.surfaceContainerHigh, borderColor: palette.outlineVariant }]}
          >
            <View style={{ gap: 3 }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: ACCENT_COLORS.primary }}>CONTINUE PLAYING</Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: palette.onSurface }}>
                {state.lastDifficulty} · {state.lastGridSize}×{state.lastGridSize}
              </Text>
              <Text style={[styles.mono, { color: palette.onSurfaceVariant, fontSize: 13 }]}>
                Level {state.lastLevelNumber}
              </Text>
            </View>
            <View style={styles.continueIcon}>
              <Ionicons name="play" size={22} color={ACCENT_COLORS.onPrimary} />
            </View>
          </TouchableOpacity>

          {/* Daily + Modes */}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <TouchableOpacity
              onPress={onDaily}
              style={[styles.halfCard, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
            >
              <Ionicons name="calendar" size={22} color={ACCENT_COLORS.warning} />
              <Text style={{ fontSize: 16, fontWeight: '700', color: palette.onSurface }}>Daily Challenge</Text>
              <Text style={{ fontSize: 12, color: palette.onSurfaceVariant }}>Today's seeded puzzle</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onModes}
              style={[styles.halfCard, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
            >
              <Ionicons name="extension-puzzle" size={22} color={ACCENT_COLORS.secondary} />
              <Text style={{ fontSize: 16, fontWeight: '700', color: palette.onSurface }}>Game Modes</Text>
              <Text style={{ fontSize: 12, color: palette.onSurfaceVariant }}>7 arcade modes</Text>
            </TouchableOpacity>
          </View>

          {/* Total Mastery */}
          <View style={[styles.card, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: palette.onSurface }}>Total Mastery</Text>
              <Text style={[styles.mono, { fontSize: 12, color: palette.onSurfaceVariant }]}>
                {totalStars} ★ · {completedCount} / 12,000
              </Text>
            </View>
            <View style={[styles.progressTrack, { backgroundColor: palette.surfaceContainerHigh }]}>
              <View style={[styles.progressFill, { width: `${masteryPct}%`, backgroundColor: ACCENT_COLORS.success }]} />
            </View>
          </View>

          {/* Themes Shortcut */}
          <TouchableOpacity
            onPress={onThemes}
            style={[styles.continueCard, { backgroundColor: palette.surfaceContainerLow, borderColor: palette.outlineVariant }]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Ionicons name="color-palette" size={22} color={ACCENT_COLORS.primary} />
              <View>
                <Text style={{ fontSize: 16, fontWeight: '600', color: palette.onSurface }}>Board Themes</Text>
                <Text style={{ fontSize: 12, color: palette.onSurfaceVariant }}>7 pastel & dark themes</Text>
              </View>
            </View>
            <Text style={{ fontSize: 13, fontWeight: '700', color: ACCENT_COLORS.primary }}>Customize</Text>
          </TouchableOpacity>
        </ScrollView>
      </ScreenContainer>
      <BottomDock current="home" onNavigate={onNavigateTab} />
    </View>
  );
};

const styles = StyleSheet.create({
  splashRoot: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  splashLogo: { width: 156, height: 156, borderRadius: 32 },
  brand: { fontSize: 36, fontWeight: '800', marginTop: 22 },
  tagline: { fontSize: 14, textAlign: 'center', marginTop: 8 },
  track: { width: 180, height: 6, borderRadius: 999, marginTop: 32, overflow: 'hidden' },
  trackFill: { height: '100%', backgroundColor: ACCENT_COLORS.primary },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
    paddingLeft: 6,
    paddingRight: 12,
    borderRadius: 999,
    borderWidth: 1,
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: ACCENT_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { fontWeight: '700', color: ACCENT_COLORS.onPrimary },
  playerName: { fontSize: 13, fontWeight: '700' },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mono: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  card: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 12 },
  playBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: ACCENT_COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  playBtnText: { fontSize: 16, fontWeight: '800', color: ACCENT_COLORS.onPrimary },
  continueCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  continueIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: ACCENT_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halfCard: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
  progressTrack: { height: 8, borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
});
