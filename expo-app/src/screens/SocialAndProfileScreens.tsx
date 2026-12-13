import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../data/AppContext';
import { LeaderboardEntry } from '../data/supabaseClient';
import { ACCENT_COLORS } from '../theme/themes';
import { BottomDock, DockTabKey, ScreenContainer, TopBar, formatSeconds } from '../components/CommonUI';
import { BannerAdSlot } from '../ads/components/BannerAd';

export const LeaderboardScreen: React.FC<{
  onBack: () => void;
}> = ({ onBack }) => {
  const { state, palette, bestScore, totalStars, loadLeaderboard } = useApp();
  const [scope, setScope] = useState<'Global' | 'Friends'>('Global');
  const [period, setPeriod] = useState<'Weekly' | 'Monthly'>('Weekly');
  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    setLoading(true);
    loadLeaderboard()
      .then((rows) => {
        if (rows.length > 0) setEntries(rows);
        else {
          setEntries(
            [
              { player_name: 'AaravLogic', score: 18420, stars: 342 },
              { player_name: 'NehaGrid', score: 15890, stars: 290 },
              { player_name: 'ShikakuPro', score: 14200, stars: 255 },
              { player_name: state.playerName, score: bestScore, stars: totalStars },
            ].sort((a, b) => b.score - a.score)
          );
        }
      })
      .finally(() => setLoading(false));
  }, [state.playerName, bestScore, totalStars]);

  return (
    <ScreenContainer>
      <TopBar title="Leaderboard" subtitle="TilesWala rankings" onBack={onBack} />
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          {(['Global', 'Friends'] as const).map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setScope(f)}
              style={[
                styles.chip,
                {
                  backgroundColor: scope === f ? ACCENT_COLORS.primary : palette.surfaceContainer,
                  borderColor: scope === f ? ACCENT_COLORS.primary : palette.outlineVariant,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: scope === f ? ACCENT_COLORS.onPrimary : palette.onSurface }}>{f}</Text>
            </TouchableOpacity>
          ))}
          {(['Weekly', 'Monthly'] as const).map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setPeriod(f)}
              style={[
                styles.chip,
                {
                  backgroundColor: period === f ? ACCENT_COLORS.primary : palette.surfaceContainer,
                  borderColor: period === f ? ACCENT_COLORS.primary : palette.outlineVariant,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: period === f ? ACCENT_COLORS.onPrimary : palette.onSurface }}>{f}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading && <ActivityIndicator color={ACCENT_COLORS.primary} style={{ marginVertical: 10 }} />}

        <FlatList
          data={entries}
          keyExtractor={(item, i) => `${item.player_name}_${i}`}
          contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
          renderItem={({ item, index }) => {
            const rank = index + 1;
            const isMe = item.player_name === state.playerName;
            return (
              <View
                style={[
                  styles.rankRow,
                  {
                    backgroundColor: isMe ? `${ACCENT_COLORS.primary}26` : palette.surfaceContainer,
                    borderColor: isMe ? ACCENT_COLORS.primary : palette.outlineVariant,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Text style={[styles.mono, { fontSize: 15, color: rank <= 3 ? ACCENT_COLORS.warning : palette.onSurfaceVariant }]}>
                    #{rank}
                  </Text>
                  <View>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: palette.onSurface }}>{item.player_name}</Text>
                    <Text style={{ fontSize: 12, color: ACCENT_COLORS.warning }}>{item.stars} ★</Text>
                  </View>
                </View>
                <Text style={[styles.mono, { fontSize: 16, color: ACCENT_COLORS.secondary }]}>{item.score}</Text>
              </View>
            );
          }}
        />

        <View style={[styles.pinnedBar, { backgroundColor: palette.surfaceContainerHigh, borderColor: ACCENT_COLORS.primary }]}>
          <Text style={{ fontWeight: '700', color: palette.onSurface }}>Your Best: {state.playerName}</Text>
          <Text style={[styles.mono, { color: ACCENT_COLORS.primary }]}>{bestScore} pts · {totalStars} ★</Text>
        </View>
      </ScreenContainer>
  );
};

export const AchievementsScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { state, palette, claimAchievement } = useApp();
  const unlockedCount = state.achievements.filter((a) => a.unlocked).length;

  return (
    <ScreenContainer>
      <TopBar title="Achievements" subtitle={`${unlockedCount} / ${state.achievements.length} unlocked`} onBack={onBack} />
      <FlatList
        data={state.achievements}
        keyExtractor={(a) => a.id}
        contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
        renderItem={({ item }) => (
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.surfaceContainer,
                borderColor: item.unlocked ? ACCENT_COLORS.success : palette.outlineVariant,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: ACCENT_COLORS.secondary }}>{item.category.toUpperCase()}</Text>
                <Text style={{ fontSize: 16, fontWeight: '700', color: palette.onSurface }}>{item.title}</Text>
                <Text style={{ fontSize: 12, color: palette.onSurfaceVariant }}>{item.description}</Text>
              </View>
              {item.unlocked && !item.claimed ? (
                <TouchableOpacity onPress={() => claimAchievement(item.id)} style={styles.claimBtn}>
                  <Text style={{ fontWeight: '800', color: ACCENT_COLORS.onPrimary }}>+{item.rewardCoins}</Text>
                </TouchableOpacity>
              ) : (
                <Text style={{ fontWeight: '700', color: item.claimed ? ACCENT_COLORS.success : ACCENT_COLORS.warning }}>
                  {item.claimed ? 'Claimed' : `${item.rewardCoins} 🪙`}
                </Text>
              )}
            </View>
            <View style={[styles.track, { backgroundColor: palette.surfaceContainerHigh }]}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${Math.min(100, (item.progress / Math.max(1, item.target)) * 100)}%`,
                    backgroundColor: item.unlocked ? ACCENT_COLORS.success : ACCENT_COLORS.primary,
                  },
                ]}
              />
            </View>
            <Text style={{ fontSize: 11, color: palette.onSurfaceVariant }}>{item.progress} / {item.target}</Text>
          </View>
        )}
      />
      <BannerAdSlot screen="achievements" respectBottomInset />
    </ScreenContainer>
  );
};

export const ProfileScreen: React.FC<{
  onAchievements: () => void;
  onLeaderboard: () => void;
  onBackup: () => void;
  onSettings: () => void;
  onNavigateTab: (tab: DockTabKey) => void;
}> = ({ onAchievements, onLeaderboard, onBackup, onSettings, onNavigateTab }) => {
  const { state, palette, completedCount, totalStars, fastestSolve } = useApp();

  return (
    <View style={{ flex: 1, backgroundColor: palette.surface }}>
      <ScreenContainer>
        <TopBar
          title="Profile"
          trailing={
            <TouchableOpacity onPress={onSettings} style={{ padding: 8 }}>
              <Ionicons name="settings-outline" size={22} color={palette.onSurface} />
            </TouchableOpacity>
          }
        />
        <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 24 }}>
          <View style={[styles.identityCard, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
            <View style={styles.bigAvatar}>
              <Text style={{ fontSize: 26, fontWeight: '800', color: ACCENT_COLORS.onPrimary }}>
                {state.playerName.slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={{ gap: 4 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: palette.onSurface }}>{state.playerName}</Text>
              <Text style={[styles.mono, { fontSize: 12, color: palette.onSurfaceVariant }]}>ID: {state.playerId}</Text>
              <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999, backgroundColor: state.isGuest ? `${ACCENT_COLORS.warning}33` : `${ACCENT_COLORS.success}33` }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: state.isGuest ? ACCENT_COLORS.warning : ACCENT_COLORS.success }}>
                  {state.isGuest ? 'Guest Account (Local)' : state.supabaseEmail || 'Cloud Linked'}
                </Text>
              </View>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <StatTile label="Levels" value={String(completedCount)} />
            <StatTile label="Stars" value={`${totalStars} ★`} />
          </View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <StatTile label="Playtime" value={formatSeconds(state.totalPlaytimeSeconds)} />
            <StatTile label="Best Solve" value={fastestSolve > 0 ? formatSeconds(fastestSolve) : '--:--'} />
          </View>

          <TouchableOpacity onPress={onAchievements} style={[styles.outlineBtn, { borderColor: palette.outlineVariant }]}>
            <Ionicons name="trophy-outline" size={18} color={ACCENT_COLORS.warning} />
            <Text style={{ fontWeight: '700', color: palette.onSurface }}>View Achievements</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onLeaderboard} style={[styles.outlineBtn, { borderColor: palette.outlineVariant }]}>
            <Ionicons name="podium-outline" size={18} color={ACCENT_COLORS.secondary} />
            <Text style={{ fontWeight: '700', color: palette.onSurface }}>Leaderboard</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onBackup} style={styles.primaryBtn}>
            <Ionicons name="cloud-upload-outline" size={18} color={ACCENT_COLORS.onPrimary} />
            <Text style={{ fontWeight: '800', color: ACCENT_COLORS.onPrimary }}>
              {state.isGuest ? 'Save & Backup Progress' : 'Cloud Sync Status'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </ScreenContainer>
      <BannerAdSlot screen="profile" />
      <BottomDock current="profile" onNavigate={onNavigateTab} />
    </View>
  );
};

const StatTile: React.FC<{ label: string; value: string }> = ({ label, value }) => {
  const { palette } = useApp();
  return (
    <View style={[styles.statTile, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
      <Text style={{ fontSize: 11, color: palette.onSurfaceVariant }}>{label}</Text>
      <Text style={[styles.mono, { fontSize: 20, color: palette.onSurface }]}>{value}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  chip: { flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  rankRow: { borderRadius: 14, borderWidth: 1, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  mono: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  pinnedBar: { marginVertical: 8, borderRadius: 14, borderWidth: 1, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
  claimBtn: { backgroundColor: ACCENT_COLORS.success, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  track: { height: 6, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  identityCard: { borderRadius: 20, borderWidth: 1, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 16 },
  bigAvatar: { width: 62, height: 62, borderRadius: 999, backgroundColor: ACCENT_COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  statTile: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 16, gap: 4 },
  outlineBtn: { height: 50, borderRadius: 14, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryBtn: { height: 50, borderRadius: 14, backgroundColor: ACCENT_COLORS.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
