import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../data/AppContext';
import { Difficulty, SUPPORTED_GRID_SIZES } from '../engine/shikakuEngine';
import { ACCENT_COLORS, PASTEL_TILES } from '../theme/themes';
import { MiniBoardPreview, BottomDock, DockTabKey, ScreenContainer, StarRow, TopBar } from '../components/CommonUI';
import { BannerAdSlot } from '../ads/components/BannerAd';
import { NativeAdvancedAdCard } from '../ads/components/NativeAdvancedAd';

const DIFFICULTIES: { id: Difficulty; title: string; subtitle: string; accent: string }[] = [
  { id: 'EASY', title: 'Easy', subtitle: 'Smaller rectangles, centered clues', accent: ACCENT_COLORS.success },
  { id: 'MEDIUM', title: 'Medium', subtitle: 'Balanced layouts, mixed clue positions', accent: ACCENT_COLORS.primary },
  { id: 'HARD', title: 'Hard', subtitle: 'Larger regions, edge-placed clues', accent: ACCENT_COLORS.error },
];

export const DifficultySelectionScreen: React.FC<{
  onSelect: (d: Difficulty) => void;
  onBack?: () => void;
  onNavigateTab?: (tab: DockTabKey) => void;
}> = ({ onSelect, onBack, onNavigateTab }) => {
  const { state, palette } = useApp();

  return (
    <View style={{ flex: 1, backgroundColor: palette.surface }}>
      <ScreenContainer>
        <TopBar title="Puzzles" subtitle="Choose difficulty · 12,000 levels" onBack={onBack} />
        <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 24 }}>
          {DIFFICULTIES.map((d, idx) => {
            const entries = Object.entries(state.levelProgress).filter(([k]) => k.startsWith(`${d.id}_`));
            const done = entries.length;
            const stars = entries.reduce((acc, [, v]) => acc + v.stars, 0);
            return (
              <TouchableOpacity
                key={d.id}
                onPress={() => onSelect(d.id)}
                style={[styles.rowCard, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
              >
                <MiniBoardPreview count={idx + 2} tileColors={PASTEL_TILES} />
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: palette.onSurface }}>{d.title}</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: ACCENT_COLORS.warning }}>{stars} ★</Text>
                  </View>
                  <Text style={{ fontSize: 12, color: palette.onSurfaceVariant }}>{d.subtitle}</Text>
                  <View style={[styles.track, { backgroundColor: palette.surfaceContainerHigh }]}>
                    <View style={[styles.fill, { width: `${Math.max(1, (done / 4000) * 100)}%`, backgroundColor: d.accent }]} />
                  </View>
                  <Text style={{ fontSize: 11, color: palette.onSurfaceVariant }}>{done} / 4,000 completed</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </ScreenContainer>
      <BannerAdSlot screen="difficulty_selection" respectBottomInset={!onNavigateTab} />
      {onNavigateTab && <BottomDock current="puzzles" onNavigate={onNavigateTab} />}
    </View>
  );
};

export const GridSizeSelectionScreen: React.FC<{
  difficulty: Difficulty;
  onSelect: (size: number) => void;
  onBack: () => void;
}> = ({ difficulty, onSelect, onBack }) => {
  const { state, palette } = useApp();

  return (
    <ScreenContainer>
      <TopBar title={`${difficulty} Grids`} subtitle="1,000 levels per grid size" onBack={onBack} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 24 }}>
        {SUPPORTED_GRID_SIZES.map((size) => {
          const entries = Object.entries(state.levelProgress).filter(([k]) => k.startsWith(`${difficulty}_${size}_`));
          const done = entries.length;
          const stars = entries.reduce((acc, [, v]) => acc + v.stars, 0);
          return (
            <TouchableOpacity
              key={size}
              onPress={() => onSelect(size)}
              style={[styles.rowCard, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
            >
              <MiniBoardPreview count={size >= 6 ? 4 : size} tileColors={PASTEL_TILES} />
              <View style={{ flex: 1, gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: palette.onSurface }}>{size}×{size} Grid</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: ACCENT_COLORS.secondary }}>{size * size} cells</Text>
                </View>
                <Text style={{ fontSize: 12, color: palette.onSurfaceVariant }}>{done} / 1,000 levels · {stars} ★</Text>
                <View style={[styles.track, { backgroundColor: palette.surfaceContainerHigh }]}>
                  <View style={[styles.fill, { width: `${Math.max(1, (done / 1000) * 100)}%`, backgroundColor: ACCENT_COLORS.primary }]} />
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <BannerAdSlot screen="grid_size_selection" respectBottomInset />
    </ScreenContainer>
  );
};

export const LevelSelectionScreen: React.FC<{
  difficulty: Difficulty;
  gridSize: number;
  onSelectLevel: (levelNumber: number, isBoss: boolean) => void;
  onBack: () => void;
}> = ({ difficulty, gridSize, onSelectLevel, onBack }) => {
  const { state, palette } = useApp();

  const { comboMap, latestUnlocked } = useMemo(() => {
    const map = new Map<number, number>();
    let maxDone = 0;
    const prefix = `${difficulty}_${gridSize}_`;
    for (const [k, v] of Object.entries(state.levelProgress)) {
      if (k.startsWith(prefix)) {
        const lvl = Number(k.slice(prefix.length));
        if (!Number.isNaN(lvl)) {
          map.set(lvl, v.stars);
          if (lvl > maxDone) maxDone = lvl;
        }
      }
    }
    return { comboMap: map, latestUnlocked: Math.min(1000, maxDone + 1) };
  }, [state.levelProgress, difficulty, gridSize]);

  const [chapter, setChapter] = useState(Math.floor((latestUnlocked - 1) / 50));
  const levels = useMemo(() => {
    const start = chapter * 50 + 1;
    return Array.from({ length: 50 }, (_, i) => start + i);
  }, [chapter]);

  return (
    <ScreenContainer>
      <TopBar
        title={`${difficulty} · ${gridSize}×${gridSize}`}
        subtitle={`Latest unlocked: Level ${latestUnlocked}`}
        onBack={onBack}
        trailing={
          <TouchableOpacity
            onPress={() => onSelectLevel(latestUnlocked, latestUnlocked % 50 === 0)}
            style={styles.quickBtn}
          >
            <Ionicons name="play" size={16} color={ACCENT_COLORS.onPrimary} />
            <Text style={{ fontWeight: '700', color: ACCENT_COLORS.onPrimary }}>L{latestUnlocked}</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, minHeight: 50, marginBottom: 12 }}
        contentContainerStyle={{ gap: 8, alignItems: 'center', paddingVertical: 4 }}
      >
        {Array.from({ length: 20 }, (_, i) => {
          const active = i === chapter;
          return (
            <TouchableOpacity
              key={i}
              onPress={() => setChapter(i)}
              style={[
                styles.chapterChip,
                {
                  backgroundColor: active ? ACCENT_COLORS.primary : palette.surfaceContainer,
                  borderColor: active ? ACCENT_COLORS.primary : palette.outlineVariant,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: active ? ACCENT_COLORS.onPrimary : palette.onSurface }}>
                {i * 50 + 1}–{(i + 1) * 50}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={levels}
        numColumns={4}
        keyExtractor={(item) => String(item)}
        columnWrapperStyle={{ gap: 10, marginBottom: 10 }}
        contentContainerStyle={{ paddingBottom: 24 }}
        ListFooterComponent={<NativeAdvancedAdCard screen="level_selection" />}
        renderItem={({ item: lvl }) => {
          const stars = comboMap.get(lvl) ?? 0;
          const unlocked = lvl <= latestUnlocked;
          const isCurrent = lvl === latestUnlocked;
          const isBoss = lvl % 50 === 0;
          return (
            <TouchableOpacity
              disabled={!unlocked}
              onPress={() => onSelectLevel(lvl, isBoss)}
              style={[
                styles.levelCell,
                {
                  backgroundColor: isCurrent
                    ? `${ACCENT_COLORS.primary}33`
                    : isBoss && unlocked
                    ? `${ACCENT_COLORS.warning}26`
                    : unlocked
                    ? palette.surfaceContainer
                    : palette.surfaceContainerLow,
                  borderColor: isCurrent ? ACCENT_COLORS.primary : isBoss ? ACCENT_COLORS.warning : palette.outlineVariant,
                },
              ]}
            >
              {!unlocked ? (
                <>
                  <Ionicons name="lock-closed" size={16} color={palette.outline} />
                  <Text style={{ fontSize: 12, color: palette.outline }}>{lvl}</Text>
                </>
              ) : (
                <>
                  {isBoss && <Ionicons name="flash" size={13} color={ACCENT_COLORS.warning} />}
                  <Text style={{ fontSize: 16, fontWeight: '700', color: palette.onSurface }}>{lvl}</Text>
                  <StarRow stars={stars} size={11} />
                </>
              )}
            </TouchableOpacity>
          );
        }}
      />
      <BannerAdSlot screen="level_selection" respectBottomInset />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  rowCard: { borderRadius: 18, borderWidth: 1, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 16 },
  track: { height: 6, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: ACCENT_COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  chapterChip: {
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelCell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 14,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
});
