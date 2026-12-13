import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp, levelKey } from '../data/AppContext';
import { useRewardedAd } from '../ads/hooks/useRewardedAd';
import { useInterstitialAd } from '../ads/hooks/useInterstitialAd';
import { BannerAdSlot } from '../ads/components/BannerAd';
import { confirmAndRunRewardedAd } from '../ads/components/RewardAdPrompt';
import {
  Cell,
  Difficulty,
  DragValidation,
  GAME_MODES,
  GameModeId,
  PlacedRect,
  PuzzleLevel,
  RectBounds,
  calculateCoinsEarned,
  calculateScore,
  calculateStars,
  generateDailyPuzzle,
  generateLevel,
  getHintRect,
  getParTimeSeconds,
  isBoardSolved,
  rectArea,
  rectContains,
  validateDrag,
} from '../engine/shikakuEngine';
import { ACCENT_COLORS, getBoardTheme } from '../theme/themes';
import { ScreenContainer, StarRow, formatSeconds } from '../components/CommonUI';
import { ShikakuBoard } from '../components/ShikakuBoard';

interface Props {
  difficulty: Difficulty;
  gridSize: number;
  levelNumber: number;
  modeId: GameModeId;
  onExitHome: () => void;
  onNextLevel: (nextLevel: number, isBoss: boolean) => void;
  onReturnToLevels: () => void;
  onOpenSettings: () => void;
}

export const GameplayScreen: React.FC<Props> = ({
  difficulty,
  gridSize,
  levelNumber,
  modeId,
  onExitHome,
  onNextLevel,
  onReturnToLevels,
  onOpenSettings,
}) => {
  const {
    state,
    palette,
    completedCount,
    showToast,
    recordLevelComplete,
    recordDailyComplete,
    consumeHint,
    consumeExtraTime,
    grantAdReward,
  } = useApp();
  const { requestRewardedAd, isRequesting } = useRewardedAd();
  const { showIfEligible } = useInterstitialAd();
  const boardTheme = getBoardTheme(state.selectedBoardTheme);
  const levelSessionId = useMemo(
    () => `${difficulty}_${gridSize}_${levelNumber}_${Date.now()}`,
    [difficulty, gridSize, levelNumber]
  );

  const puzzle: PuzzleLevel = useMemo(() => {
    if (modeId === 'daily') return generateDailyPuzzle(new Date());
    return generateLevel(difficulty, gridSize, levelNumber);
  }, [difficulty, gridSize, levelNumber, modeId]);

  const effectiveModeId: GameModeId = puzzle.isBoss && modeId === 'classic' ? 'boss' : modeId;
  const modeSpec = GAME_MODES.find((m) => m.id === effectiveModeId) ?? GAME_MODES[0];
  const parSeconds = useMemo(
    () => getParTimeSeconds(puzzle.gridSize, puzzle.difficulty, puzzle.isBoss, effectiveModeId),
    [puzzle, effectiveModeId]
  );

  const prevRecord = state.levelProgress[levelKey(puzzle.difficulty, puzzle.gridSize, puzzle.levelNumber)];

  const [placed, setPlaced] = useState<PlacedRect[]>([]);
  const [dragStart, setDragStart] = useState<Cell | null>(null);
  const [dragEnd, setDragEnd] = useState<Cell | null>(null);
  const [dragValidation, setDragValidation] = useState<DragValidation | null>(null);
  const [invalidFlash, setInvalidFlash] = useState<RectBounds | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [remaining, setRemaining] = useState(parSeconds);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [completed, setCompleted] = useState<{ stars: number; coins: number; finalScore: number; isNewBest: boolean } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const colorCounterRef = useRef(0);

  const resetBoard = () => {
    colorCounterRef.current = 0;
    setPlaced([]);
    setDragStart(null);
    setDragEnd(null);
    setDragValidation(null);
    setInvalidFlash(null);
    setElapsed(0);
    setRemaining(parSeconds);
    setScore(0);
    setMistakes(0);
    setCombo(0);
    setMaxCombo(0);
    setHintsUsed(0);
    setPaused(false);
    setCompleted(null);
    setFailed(null);
  };

  useEffect(() => {
    resetBoard();
  }, [difficulty, gridSize, levelNumber, modeId]);

  useEffect(() => {
    if (paused || completed || failed || isRequesting) return;
    const id = setInterval(() => {
      setElapsed((e) => e + 1);
      if (modeSpec.hasTimer) {
        setRemaining((r) => {
          if (r <= 1) {
            setFailed("Time's up!");
            return 0;
          }
          return r - 1;
        });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [paused, completed, failed, isRequesting, modeSpec.hasTimer]);

  const finishLevel = (nextPlaced: PlacedRect[], nextMaxCombo: number, nextScore: number, nextHints: number, nextMistakes: number) => {
    const stars = calculateStars(elapsed, parSeconds, nextMistakes, nextHints);
    const finalScore = Math.max(
      nextScore,
      calculateScore(puzzle.gridSize, puzzle.difficulty, elapsed, parSeconds, nextMistakes, nextMaxCombo, nextHints)
    );
    const isDaily = effectiveModeId === 'daily';
    const coins = calculateCoinsEarned(stars, puzzle.isBoss, isDaily);
    const isNewBest = !prevRecord || prevRecord.bestTimeSeconds === 0 || elapsed < prevRecord.bestTimeSeconds;

    setCompleted({ stars, coins, finalScore, isNewBest });
    if (isDaily) {
      recordDailyComplete(stars, elapsed, finalScore, coins);
    } else {
      recordLevelComplete({
        difficulty: puzzle.difficulty,
        gridSize: puzzle.gridSize,
        levelNumber: puzzle.levelNumber,
        stars,
        timeSeconds: elapsed,
        score: finalScore,
        coinsEarned: coins,
        maxCombo: nextMaxCombo,
        hintsUsed: nextHints,
        mistakes: nextMistakes,
      });
    }
  };

  const handleDragStart = (cell: Cell) => {
    if (paused || completed || failed) return;
    setDragStart(cell);
    setDragEnd(cell);
    setDragValidation(validateDrag(cell, cell, puzzle, placed));
  };

  const handleDragMove = (cell: Cell) => {
    if (!dragStart) return;
    setDragEnd(cell);
    setDragValidation(validateDrag(dragStart, cell, puzzle, placed));
  };

  const handleDragEnd = (): boolean | null => {
    if (!dragStart) return null;
    const end = dragEnd ?? dragStart;

    if (dragStart.row === end.row && dragStart.col === end.col) {
      const existing = placed.find((p) => rectContains(p.bounds, dragStart));
      if (existing) {
        setPlaced((prev) => prev.filter((p) => p !== existing));
        setDragStart(null);
        setDragEnd(null);
        setDragValidation(null);
        return null;
      }
    }

    const v = validateDrag(dragStart, end, puzzle, placed);
    const bounds: RectBounds = {
      top: Math.min(dragStart.row, end.row),
      left: Math.min(dragStart.col, end.col),
      bottom: Math.max(dragStart.row, end.row),
      right: Math.max(dragStart.col, end.col),
    };

    setDragStart(null);
    setDragEnd(null);
    setDragValidation(null);

    if (v.type === 'valid') {
      const nextPlaced = [...placed, { bounds, clue: v.clue, colorIndex: colorCounterRef.current++ % 8 }];
      const nextCombo = combo + 1;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);
      const nextScore = score + rectArea(bounds) * 25 * nextCombo;
      setPlaced(nextPlaced);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setScore(nextScore);
      if (isBoardSolved(puzzle, nextPlaced)) {
        finishLevel(nextPlaced, nextMaxCombo, nextScore, hintsUsed, mistakes);
      }
      return true;
    }

    if (v.type === 'invalid') {
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      setCombo(0);
      setInvalidFlash(bounds);
      setTimeout(() => setInvalidFlash(null), 320);
      if (nextMistakes >= modeSpec.maxMistakes) {
        setFailed(`Too many mistakes (${nextMistakes}/${modeSpec.maxMistakes})`);
      }
      return false;
    }

    return null;
  };

  const handleHint = () => {
    if (!modeSpec.allowHints || paused || completed || failed) return;
    if (state.hintsRemaining <= 0) {
      confirmAndRunRewardedAd({
        rewardType: 'HINT',
        runAd: (onGranted) =>
          requestRewardedAd('HINT', { screen: 'gameplay', levelSessionId, gridSize, difficulty, levelNumber }, onGranted),
        onGranted: (tx) => {
          grantAdReward(tx);
        },
        onStatusMessage: showToast,
      });
      return;
    }
    const rect = getHintRect(puzzle, placed);
    if (!rect) return;
    const clue = puzzle.clues.find((c) => rectContains(rect, c.cell));
    if (!clue || !consumeHint()) return;

    const nextPlaced = [...placed, { bounds: rect, clue, colorIndex: colorCounterRef.current++ % 8 }];
    const nextHints = hintsUsed + 1;
    setPlaced(nextPlaced);
    setHintsUsed(nextHints);
    setCombo(0);
    if (isBoardSolved(puzzle, nextPlaced)) {
      finishLevel(nextPlaced, maxCombo, score, nextHints, mistakes);
    }
  };

  const handleAddTime = () => {
    if (!modeSpec.hasTimer || completed || failed) return;
    if (state.extraTimeRemaining > 0 && consumeExtraTime()) {
      setRemaining((r) => r + 30);
      return;
    }
    confirmAndRunRewardedAd({
      rewardType: 'EXTRA_TIME',
      runAd: (onGranted) =>
        requestRewardedAd('EXTRA_TIME', { screen: 'gameplay', levelSessionId, gridSize, difficulty, levelNumber }, onGranted),
      onGranted: (tx) => {
        if (grantAdReward(tx)) {
          setRemaining((r) => r + tx.rewardQuantity);
        }
      },
      onStatusMessage: showToast,
    });
  };

  const handleWatchAdExtraTimeOnFail = () => {
    if (!modeSpec.hasTimer || completed || mistakes >= modeSpec.maxMistakes) return;
    confirmAndRunRewardedAd({
      rewardType: 'EXTRA_TIME',
      runAd: (onGranted) =>
        requestRewardedAd('EXTRA_TIME', { screen: 'time_up', levelSessionId, gridSize, difficulty, levelNumber }, onGranted),
      onGranted: (tx) => {
        if (grantAdReward(tx)) {
          setRemaining((r) => r + tx.rewardQuantity);
          setFailed(null);
        }
      },
      onStatusMessage: showToast,
    });
  };

  const handleRecoverMistake = () => {
    if (mistakes <= 0 || completed || failed) return;
    confirmAndRunRewardedAd({
      rewardType: 'MISTAKE_RECOVERY',
      runAd: (onGranted) =>
        requestRewardedAd(
          'MISTAKE_RECOVERY',
          { screen: 'gameplay', levelSessionId, gridSize, difficulty, levelNumber },
          onGranted
        ),
      onGranted: (tx) => {
        if (grantAdReward(tx)) {
          setMistakes((m) => Math.max(0, m - 1));
        }
      },
      onStatusMessage: showToast,
    });
  };

  const handleRestartPress = () => {
    if (state.confirmRestart) {
      Alert.alert('Restart Level?', 'Your current rectangles and combo will be cleared.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Restart', style: 'destructive', onPress: resetBoard },
      ]);
    } else {
      resetBoard();
    }
  };

  const dragStatusText = !dragValidation
    ? 'Drag from any number to draw its rectangle'
    : dragValidation.type === 'valid'
    ? `Area ${dragValidation.area} / ${dragValidation.clue.targetArea} · Valid!`
    : dragValidation.type === 'incomplete'
    ? dragValidation.targetArea
      ? `Area ${dragValidation.currentArea} / ${dragValidation.targetArea}`
      : `Area: ${dragValidation.currentArea}`
    : dragValidation.reason;

  const pillBorder =
    dragValidation?.type === 'valid'
      ? ACCENT_COLORS.success
      : dragValidation?.type === 'invalid'
      ? ACCENT_COLORS.error
      : dragValidation?.type === 'incomplete'
      ? ACCENT_COLORS.primary
      : palette.outlineVariant;

  const solvedCells = placed.reduce((acc, p) => acc + rectArea(p.bounds), 0);
  const totalCells = puzzle.gridSize * puzzle.gridSize;

  return (
    <View style={{ flex: 1, backgroundColor: palette.surface }}>
      <ScreenContainer maxWidth={600}>
        <View style={styles.mainCol}>
          {/* Top HUD */}
          <View style={styles.hudRow}>
            <TouchableOpacity
              onPress={() => setPaused(true)}
              style={[styles.pauseBtn, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}
            >
              <Ionicons name="pause" size={20} color={palette.onSurface} />
            </TouchableOpacity>

            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: puzzle.isBoss ? ACCENT_COLORS.warning : ACCENT_COLORS.secondary }}>
                {puzzle.difficulty} · {puzzle.gridSize}×{puzzle.gridSize}
              </Text>
              <Text style={{ fontSize: 18, fontWeight: '700', color: palette.onSurface }}>
                {effectiveModeId === 'daily' ? 'Daily Challenge' : `Level ${puzzle.levelNumber}`}
              </Text>
            </View>

            <View style={[styles.timerPill, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
              <Ionicons
                name="timer-outline"
                size={17}
                color={modeSpec.hasTimer && remaining <= 15 ? ACCENT_COLORS.error : ACCENT_COLORS.warning}
              />
              <Text style={[styles.mono, { color: palette.onSurface }]}>
                {formatSeconds(modeSpec.hasTimer ? remaining : elapsed)}
              </Text>
            </View>
          </View>

          {/* Status Strip */}
          <View style={[styles.statusStrip, { backgroundColor: palette.surfaceContainerLow, borderColor: palette.outlineVariant }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontSize: 11, color: palette.onSurfaceVariant }}>SCORE</Text>
              <Text style={[styles.mono, { color: palette.onSurface }]}>{score}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontSize: 11, color: palette.onSurfaceVariant }}>MISTAKES</Text>
              <Text style={[styles.mono, { color: mistakes === 0 ? ACCENT_COLORS.success : ACCENT_COLORS.error }]}>
                {modeSpec.maxMistakes >= 99 ? mistakes : `${mistakes}/${modeSpec.maxMistakes}`}
              </Text>
            </View>
            <View style={styles.comboPill}>
              <Text style={[styles.mono, { fontSize: 11, color: ACCENT_COLORS.onSecondary }]}>
                ×{Math.max(1, combo)} COMBO
              </Text>
            </View>
          </View>

          {/* Board + Feedback */}
          <View style={{ alignItems: 'center', gap: 10 }}>
            {state.showAreaCounter && (
              <View style={[styles.feedbackPill, { backgroundColor: palette.surfaceContainerHigh, borderColor: pillBorder }]}>
                <Ionicons name="hand-left-outline" size={14} color={ACCENT_COLORS.primary} />
                <Text style={[styles.mono, { fontSize: 12, color: palette.onSurface }]}>{dragStatusText}</Text>
              </View>
            )}

            <ShikakuBoard
              puzzle={puzzle}
              placedRects={placed}
              dragStart={dragStart}
              dragEnd={dragEnd}
              dragValidation={dragValidation}
              invalidFlashBounds={invalidFlash}
              boardTheme={boardTheme}
              hapticsEnabled={state.hapticsEnabled}
              onDragStart={handleDragStart}
              onDragMove={handleDragMove}
              onDragEnd={handleDragEnd}
            />

            <Text style={{ fontSize: 12, color: palette.onSurfaceVariant }}>
              Tap a locked rectangle to clear it
            </Text>
          </View>

          {/* Power-Ups Bar */}
          <View style={{ gap: 8, paddingBottom: 8 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                disabled={placed.length === 0}
                onPress={() => setPlaced((p) => p.slice(0, -1))}
                style={[styles.powerBtn, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant, opacity: placed.length === 0 ? 0.5 : 1 }]}
              >
                <Ionicons name="arrow-undo" size={18} color={palette.onSurface} />
                <Text style={{ fontWeight: '600', color: palette.onSurface }}>Undo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                disabled={!modeSpec.allowHints || isRequesting}
                onPress={handleHint}
                style={[
                  styles.powerBtn,
                  {
                    backgroundColor: ACCENT_COLORS.secondary,
                    borderColor: ACCENT_COLORS.secondary,
                    opacity: !modeSpec.allowHints || isRequesting ? 0.45 : 1,
                  },
                ]}
              >
                <Ionicons name="bulb" size={18} color={ACCENT_COLORS.onSecondary} />
                <Text style={{ fontWeight: '700', color: ACCENT_COLORS.onSecondary }}>
                  {state.hintsRemaining > 0 ? `Hint (${state.hintsRemaining})` : 'Free Hint'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                disabled={!modeSpec.hasTimer || isRequesting}
                onPress={handleAddTime}
                style={[
                  styles.powerBtn,
                  {
                    backgroundColor: palette.surfaceContainer,
                    borderColor: palette.outlineVariant,
                    opacity: !modeSpec.hasTimer || isRequesting ? 0.45 : 1,
                  },
                ]}
              >
                <Ionicons name="time" size={18} color={ACCENT_COLORS.warning} />
                <Text style={{ fontWeight: '600', color: palette.onSurface }}>
                  {state.extraTimeRemaining > 0 ? `+30s (${state.extraTimeRemaining})` : '+10s Ad'}
                </Text>
              </TouchableOpacity>
            </View>

            {mistakes > 0 && !completed && !failed && (
              <TouchableOpacity
                disabled={isRequesting}
                onPress={handleRecoverMistake}
                style={[styles.recoveryChip, { backgroundColor: palette.surfaceContainerLow, borderColor: palette.outlineVariant }]}
              >
                <Ionicons name="heart-outline" size={15} color={ACCENT_COLORS.success} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: palette.onSurface }}>
                  Recover 1 Mistake (Watch Ad)
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScreenContainer>
      <BannerAdSlot screen="gameplay" respectBottomInset />

      {/* SCREEN 7: PAUSE OVERLAY */}
      {paused && !completed && !failed && (
        <View style={[styles.overlay, { backgroundColor: `${palette.surface}EE` }]}>
          <View style={[styles.modalCard, { backgroundColor: palette.surfaceContainer, borderColor: palette.outlineVariant }]}>
            <Text style={{ fontSize: 22, fontWeight: '700', color: palette.onSurface }}>Game Paused</Text>
            <Text style={[styles.mono, { color: palette.onSurfaceVariant }]}>
              Solved {solvedCells}/{totalCells} cells · {formatSeconds(elapsed)}
            </Text>
            <TouchableOpacity style={styles.primaryModalBtn} onPress={() => setPaused(false)}>
              <Text style={styles.primaryModalBtnText}>Resume</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.outlineModalBtn, { borderColor: palette.outlineVariant }]} onPress={handleRestartPress}>
              <Text style={{ fontWeight: '600', color: palette.onSurface }}>Restart</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.outlineModalBtn, { borderColor: palette.outlineVariant }]} onPress={onOpenSettings}>
              <Text style={{ fontWeight: '600', color: palette.onSurface }}>Settings</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onExitHome} style={{ paddingVertical: 10 }}>
              <Text style={{ fontWeight: '700', color: ACCENT_COLORS.error }}>Exit to Home</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* SCREEN 8: LEVEL COMPLETED OVERLAY */}
      {completed && (
        <View style={[styles.overlay, { backgroundColor: `${palette.surface}F2` }]}>
          <View style={[styles.modalCard, { backgroundColor: palette.surfaceContainer, borderColor: ACCENT_COLORS.success }]}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: ACCENT_COLORS.success }}>
              {puzzle.isBoss ? 'BOSS DEFEATED!' : 'LEVEL COMPLETED!'}
            </Text>
            <StarRow stars={completed.stars} size={34} />
            {completed.isNewBest && (
              <View style={{ backgroundColor: `${ACCENT_COLORS.warning}33`, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: ACCENT_COLORS.warning }}>NEW BEST TIME!</Text>
              </View>
            )}
            <View style={[styles.statBox, { backgroundColor: palette.surfaceContainerLow }]}>
              <StatRow label="Score" value={String(completed.finalScore)} />
              <StatRow label="Time" value={formatSeconds(elapsed)} />
              <StatRow label="Mistakes" value={String(mistakes)} />
              <StatRow label="Hints Used" value={String(hintsUsed)} />
              <StatRow label="Coins Earned" value={`+${completed.coins}`} />
            </View>
            <TouchableOpacity
              style={styles.primaryModalBtn}
              onPress={async () => {
                if (effectiveModeId === 'daily') {
                  onReturnToLevels();
                } else {
                  await showIfEligible(
                    { screen: 'level_completed', levelSessionId, gridSize, difficulty, levelNumber },
                    completedCount
                  );
                  const next = Math.min(1000, puzzle.levelNumber + 1);
                  onNextLevel(next, next % 50 === 0);
                }
              }}
            >
              <Text style={styles.primaryModalBtnText}>
                {effectiveModeId === 'daily' ? 'Done' : 'Next Level'}
              </Text>
            </TouchableOpacity>
            <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
              <TouchableOpacity style={[styles.outlineModalBtn, { flex: 1, borderColor: palette.outlineVariant }]} onPress={resetBoard}>
                <Text style={{ fontWeight: '600', color: palette.onSurface }}>Replay</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.outlineModalBtn, { flex: 1, borderColor: palette.outlineVariant }]} onPress={onExitHome}>
                <Text style={{ fontWeight: '600', color: palette.onSurface }}>Home</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* SCREEN 9: TIME UP / LEVEL FAILED OVERLAY */}
      {failed && !completed && (
        <View style={[styles.overlay, { backgroundColor: `${palette.surface}F2` }]}>
          <View style={[styles.modalCard, { backgroundColor: palette.surfaceContainer, borderColor: ACCENT_COLORS.error }]}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: ACCENT_COLORS.error }}>{failed}</Text>
            <Text style={{ fontSize: 13, color: palette.onSurfaceVariant, textAlign: 'center' }}>
              Almost there! Every attempt sharpens your spatial intuition.
            </Text>
            {prevRecord && (
              <View style={[styles.statBox, { backgroundColor: palette.surfaceContainerLow }]}>
                <StatRow label="Best Score" value={String(prevRecord.bestScore)} />
                {prevRecord.bestTimeSeconds > 0 && (
                  <StatRow label="Best Time" value={formatSeconds(prevRecord.bestTimeSeconds)} />
                )}
              </View>
            )}
            {modeSpec.hasTimer && mistakes < modeSpec.maxMistakes && (
              <TouchableOpacity
                disabled={isRequesting}
                style={[styles.primaryModalBtn, { backgroundColor: ACCENT_COLORS.warning, opacity: isRequesting ? 0.5 : 1 }]}
                onPress={handleWatchAdExtraTimeOnFail}
              >
                <Text style={styles.primaryModalBtnText}>Watch Ad for +10s</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.primaryModalBtn} onPress={resetBoard}>
              <Text style={styles.primaryModalBtnText}>Retry</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onReturnToLevels} style={{ paddingVertical: 8 }}>
              <Text style={{ color: palette.onSurfaceVariant, fontWeight: '600' }}>Return to Levels</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const StatRow: React.FC<{ label: string; value: string }> = ({ label, value }) => {
  const { palette } = useApp();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={{ color: palette.onSurfaceVariant, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: palette.onSurface, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{value}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  mainCol: { flex: 1, justifyContent: 'space-between', paddingVertical: 10 },
  hudRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pauseBtn: { width: 48, height: 48, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  timerPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  mono: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  statusStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  comboPill: { backgroundColor: ACCENT_COLORS.secondary, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  feedbackPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  powerBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 24 },
  modalCard: { width: '100%', maxWidth: 380, borderRadius: 24, borderWidth: 1.5, padding: 22, alignItems: 'center', gap: 12 },
  statBox: { width: '100%', borderRadius: 14, padding: 14, gap: 6 },
  primaryModalBtn: { width: '100%', height: 50, borderRadius: 14, backgroundColor: ACCENT_COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  primaryModalBtnText: { fontSize: 16, fontWeight: '800', color: ACCENT_COLORS.onPrimary },
  outlineModalBtn: { width: '100%', height: 46, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  recoveryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
});
