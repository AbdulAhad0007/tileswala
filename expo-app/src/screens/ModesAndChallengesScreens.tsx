import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp, todayIso } from '../data/AppContext';
import { Difficulty, GAME_MODES, GameModeId, generateDailyPuzzle, getParTimeSeconds } from '../engine/shikakuEngine';
import { ACCENT_COLORS } from '../theme/themes';
import { ScreenContainer, TopBar } from '../components/CommonUI';
import { BannerAdSlot } from '../ads/components/BannerAd';
import { NativeAdvancedAdCard } from '../ads/components/NativeAdvancedAd';
import { useRewardedAd } from '../ads/hooks/useRewardedAd';
import { confirmAndRunRewardedAd } from '../ads/components/RewardAdPrompt';

export const DailyChallengeScreen: React.FC<{
  onStartDaily: () => void;
  onBack: () => void;
}> = ({ onStartDaily, onBack }) => {
  const { state, palette, isStreakRestoreEligible, grantAdReward, showToast } = useApp();
  const { requestRewardedAd, isRequesting } = useRewardedAd();
  const streakRestoreEligible = isStreakRestoreEligible();
  const today = useMemo(() => new Date(), []);
  const iso = todayIso();
  const dailyPuzzle = useMemo(() => generateDailyPuzzle(today), [today]);
  const todayDone = Boolean(state.dailyCompletions[iso]);

  const [countdown, setCountdown] = useState('00:00:00');
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
      const sec = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
      const h = String(Math.floor(sec / 3600)).padStart(2, '0');
      const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      setCountdown(`${h}:${m}:${s}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const prefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const weeks: number[][] = [];
  for (let d = 1; d <= daysInMonth; d += 7) {
    weeks.push(Array.from({ length: Math.min(7, daysInMonth - d + 1) }, (_, i) => d + i));
  }

  return (
    <ScreenContainer>
      <TopBar title="Daily Challenge" subtitle={`Next puzzle in ${countdown}`} onBack={onBack} />
      <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 24 }}>
        <View style={[styles.card, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="calendar" size={20} color={ACCENT_COLORS.warning} />
              <Text style={{ fontSize: 16, fontWeight: '700', color: palette.onSurface }}>{iso}</Text>
            </View>
            {todayDone && <Text style={{ color: ACCENT_COLORS.success, fontWeight: '700' }}>Solved ✓</Text>}
          </View>
          <Text style={{ fontSize: 22, fontWeight: '700', color: palette.onSurface }}>
            {dailyPuzzle.difficulty} · {dailyPuzzle.gridSize}×{dailyPuzzle.gridSize} Grid
          </Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={onStartDaily}>
            <Text style={styles.primaryBtnText}>{todayDone ? "Replay Today's Puzzle" : "Play Today's Puzzle"}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: palette.onSurface }}>Monthly Calendar</Text>
          {weeks.map((week, wi) => (
            <View key={wi} style={{ flexDirection: 'row', gap: 6 }}>
              {week.map((day) => {
                const dateStr = `${prefix}-${String(day).padStart(2, '0')}`;
                const solved = Boolean(state.dailyCompletions[dateStr]);
                const isToday = day === today.getDate();
                return (
                  <View
                    key={day}
                    style={[
                      styles.calDay,
                      {
                        backgroundColor: solved
                          ? ACCENT_COLORS.success
                          : isToday
                          ? `${ACCENT_COLORS.primary}33`
                          : palette.surfaceContainerLow,
                        borderColor: isToday ? ACCENT_COLORS.primary : palette.outlineVariant,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: solved ? ACCENT_COLORS.onPrimary : palette.onSurface }}>
                      {day}
                    </Text>
                  </View>
                );
              })}
              {Array.from({ length: 7 - week.length }).map((_, i) => (
                <View key={`empty_${i}`} style={{ flex: 1 }} />
              ))}
            </View>
          ))}
        </View>

        <View style={[styles.card, { backgroundColor: palette.surfaceContainerLow, borderColor: palette.outlineVariant }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: palette.onSurface }}>Streak Chest Milestone</Text>
            <Text style={{ fontWeight: '700', color: ACCENT_COLORS.warning }}>{state.currentStreak} / 7 days</Text>
          </View>
          <View style={[styles.track, { backgroundColor: palette.surfaceContainerHigh }]}>
            <View style={[styles.fill, { width: `${Math.min(100, (state.currentStreak / 7) * 100)}%`, backgroundColor: ACCENT_COLORS.warning }]} />
          </View>
          {streakRestoreEligible && (
            <TouchableOpacity
              disabled={isRequesting}
              onPress={() =>
                confirmAndRunRewardedAd({
                  rewardType: 'STREAK_RESTORE',
                  runAd: (onGranted) => requestRewardedAd('STREAK_RESTORE', { screen: 'daily_challenge' }, onGranted),
                  onGranted: (tx) => grantAdReward(tx),
                  onStatusMessage: showToast,
                })
              }
              style={[styles.primaryBtn, { backgroundColor: ACCENT_COLORS.warning, opacity: isRequesting ? 0.5 : 1 }]}
            >
              <Text style={styles.primaryBtnText}>Restore Streak (Watch Ad)</Text>
            </TouchableOpacity>
          )}
        </View>

        <NativeAdvancedAdCard screen="daily_challenge" />
      </ScrollView>
      <BannerAdSlot screen="daily_challenge" respectBottomInset />
    </ScreenContainer>
  );
};

export const GameModesScreen: React.FC<{
  onSelectMode: (modeId: GameModeId) => void;
  onBack: () => void;
}> = ({ onSelectMode, onBack }) => {
  const { palette } = useApp();
  return (
    <ScreenContainer>
      <TopBar title="Game Modes" subtitle="Choose your challenge style" onBack={onBack} />
      <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
        {GAME_MODES.map((m) => (
          <TouchableOpacity
            key={m.id}
            onPress={() => onSelectMode(m.id)}
            style={[styles.modeRow, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: palette.onSurface }}>{m.title}</Text>
              <Text style={{ fontSize: 12, color: palette.onSurfaceVariant }}>{m.description}</Text>
            </View>
            <View style={styles.modePlay}>
              <Ionicons name="play" size={18} color={ACCENT_COLORS.primary} />
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </ScreenContainer>
  );
};

export const BossLevelScreen: React.FC<{
  difficulty: Difficulty;
  gridSize: number;
  levelNumber: number;
  onStartBoss: () => void;
  onBack: () => void;
}> = ({ difficulty, gridSize, levelNumber, onStartBoss, onBack }) => {
  const { palette } = useApp();
  const parTime = getParTimeSeconds(gridSize, difficulty, true, 'boss');

  return (
    <ScreenContainer>
      <TopBar title="Boss Milestone" subtitle={`${difficulty} · ${gridSize}×${gridSize} · Level ${levelNumber}`} onBack={onBack} />
      <View style={[styles.card, { backgroundColor: palette.surfaceContainer, borderColor: ACCENT_COLORS.warning, borderWidth: 1.5 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name="flash" size={26} color={ACCENT_COLORS.warning} />
          <Text style={{ fontSize: 22, fontWeight: '700', color: palette.onSurface }}>Strict Boss Rules</Text>
        </View>
        <Text style={{ color: palette.onSurfaceVariant }}>• Time Limit: {parTime}s strict countdown</Text>
        <Text style={{ color: palette.onSurfaceVariant }}>• Max Mistakes: 1 mistake ends the challenge</Text>
        <Text style={{ color: palette.onSurfaceVariant }}>• No Hints: Pure deduction only</Text>
        <View style={{ backgroundColor: `${ACCENT_COLORS.warning}22`, borderRadius: 12, padding: 12 }}>
          <Text style={{ fontWeight: '700', color: ACCENT_COLORS.warning }}>Victory Rewards</Text>
          <Text style={{ fontSize: 12, color: palette.onSurface }}>+120 Coins · Boss Milestone Badge · 3★ Mastery</Text>
        </View>
        <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: ACCENT_COLORS.warning }]} onPress={onStartBoss}>
          <Text style={styles.primaryBtnText}>Start Boss Challenge</Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 12 },
  primaryBtn: { height: 50, borderRadius: 14, backgroundColor: ACCENT_COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontSize: 16, fontWeight: '800', color: ACCENT_COLORS.onPrimary },
  calDay: { flex: 1, aspectRatio: 1, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  track: { height: 8, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  modeRow: { borderRadius: 16, borderWidth: 1, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  modePlay: { width: 44, height: 44, borderRadius: 12, backgroundColor: `${ACCENT_COLORS.primary}26`, alignItems: 'center', justifyContent: 'center' },
});
