import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Difficulty } from '../engine/shikakuEngine';
import { AppThemeMode, DARK_PALETTE, LIGHT_PALETTE, ThemePalette } from '../theme/themes';
import {
  CloudSavePayload,
  GAME_ID,
  LeaderboardEntry,
  fetchCloudSave,
  fetchLeaderboard,
  recordRewardTransaction,
  submitLeaderboardScore,
  upsertCloudSave,
} from './supabaseClient';
import { RewardTransaction } from '../ads/AdTypes';

const STORAGE_KEY = 'tileswala_state_v1';

export interface LevelProgressRecord {
  stars: number;
  bestTimeSeconds: number;
  bestScore: number;
}

export interface AchievementItem {
  id: string;
  category: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  rewardCoins: number;
  unlocked: boolean;
  claimed: boolean;
}

export interface RewardHistoryItem {
  id: string;
  title: string;
  amount: number;
  timestamp: number;
}

export interface PersistedState {
  playerId: string;
  playerName: string;
  isGuest: boolean;
  coins: number;
  hintsRemaining: number;
  extraTimeRemaining: number;
  undoRemaining: number;
  mistakeRecoveryRemaining: number;
  currentStreak: number;
  lastStreakClaimDate: string;
  lastRestoredStreakDate: string;
  streakBroken: boolean;
  streakDayIndex: number;
  totalPlaytimeSeconds: number;
  lastDifficulty: Difficulty;
  lastGridSize: number;
  lastLevelNumber: number;
  selectedBoardTheme: string;
  unlockedThemes: string[];
  ownedMarketItems: string[];
  equippedMarketItems: string[];
  marketInventory: Record<string, number>;
  processedAdTxIds: string[];
  themeMode: AppThemeMode;
  showAreaCounter: boolean;
  hapticsEnabled: boolean;
  confirmRestart: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  language: string;
  supabaseUserId: string;
  supabaseEmail: string;
  supabaseAccessToken: string;
  lastCloudSyncAt: number;
  levelProgress: Record<string, LevelProgressRecord>;
  dailyCompletions: Record<string, LevelProgressRecord>;
  achievements: AchievementItem[];
  rewardHistory: RewardHistoryItem[];
}

const DEFAULT_ACHIEVEMENTS: AchievementItem[] = [
  { id: 'lvl_10', category: 'Level Milestones', title: 'First Steps', description: 'Complete 10 levels across any grid', progress: 0, target: 10, rewardCoins: 50, unlocked: false, claimed: false },
  { id: 'lvl_100', category: 'Level Milestones', title: 'Century Solver', description: 'Complete 100 levels', progress: 0, target: 100, rewardCoins: 200, unlocked: false, claimed: false },
  { id: 'speed_15', category: 'Speed Solver', title: 'Flash Logic', description: 'Solve any 4×4+ level under 15s', progress: 0, target: 1, rewardCoins: 75, unlocked: false, claimed: false },
  { id: 'perfect_10', category: 'Perfect Solver', title: 'Zero Flaws', description: 'Earn 3★ on 10 different levels', progress: 0, target: 10, rewardCoins: 100, unlocked: false, claimed: false },
  { id: 'streak_7', category: 'Daily Streak', title: 'Weekly Ritual', description: 'Reach a 7-day daily streak', progress: 1, target: 7, rewardCoins: 150, unlocked: false, claimed: false },
  { id: 'nohint_25', category: 'No-Hint Master', title: 'Pure Deduction', description: 'Solve 25 levels without hints', progress: 0, target: 25, rewardCoins: 120, unlocked: false, claimed: false },
  { id: 'combo_8', category: 'Combo Master', title: 'Flow State', description: 'Reach an 8× rectangle combo', progress: 0, target: 8, rewardCoins: 90, unlocked: false, claimed: false },
  { id: 'hard_20', category: 'Hard Expert', title: 'Iron Mind', description: 'Complete 20 Hard difficulty levels', progress: 0, target: 20, rewardCoins: 180, unlocked: false, claimed: false },
  { id: 'grid_10', category: 'Grid Master', title: 'Grand Architect', description: 'Complete 5 levels on 10×10 grid', progress: 0, target: 5, rewardCoins: 160, unlocked: false, claimed: false },
];

function createInitialState(): PersistedState {
  const rand = Math.random().toString(36).substring(2, 10).toUpperCase();
  return {
    playerId: `TW-${rand}`,
    playerName: 'Guest Solver',
    isGuest: true,
    coins: 250,
    hintsRemaining: 5,
    extraTimeRemaining: 3,
    undoRemaining: 3,
    mistakeRecoveryRemaining: 1,
    currentStreak: 1,
    lastStreakClaimDate: '',
    lastRestoredStreakDate: '',
    streakBroken: false,
    streakDayIndex: 1,
    totalPlaytimeSeconds: 0,
    lastDifficulty: 'MEDIUM',
    lastGridSize: 6,
    lastLevelNumber: 1,
    selectedBoardTheme: 'classic',
    unlockedThemes: ['classic'],
    ownedMarketItems: [],
    equippedMarketItems: [],
    marketInventory: {},
    processedAdTxIds: [],
    themeMode: 'dark',
    showAreaCounter: true,
    hapticsEnabled: true,
    confirmRestart: true,
    musicEnabled: false,
    sfxEnabled: true,
    language: 'English',
    supabaseUserId: '',
    supabaseEmail: '',
    supabaseAccessToken: '',
    lastCloudSyncAt: 0,
    levelProgress: {},
    dailyCompletions: {},
    achievements: DEFAULT_ACHIEVEMENTS,
    rewardHistory: [],
  };
}

export function levelKey(difficulty: Difficulty, gridSize: number, levelNumber: number): string {
  return `${difficulty}_${gridSize}_${levelNumber}`;
}

export function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

interface AppContextValue {
  state: PersistedState;
  palette: ThemePalette;
  toast: string | null;
  showToast: (msg: string) => void;
  totalStars: number;
  completedCount: number;
  bestScore: number;
  fastestSolve: number;
  recordLevelComplete: (params: {
    difficulty: Difficulty;
    gridSize: number;
    levelNumber: number;
    stars: number;
    timeSeconds: number;
    score: number;
    coinsEarned: number;
    maxCombo: number;
    hintsUsed: number;
    mistakes: number;
  }) => void;
  recordDailyComplete: (stars: number, timeSeconds: number, score: number, coinsEarned: number) => void;
  consumeHint: () => boolean;
  consumeExtraTime: () => boolean;
  consumeUndo: () => boolean;
  consumeMistakeRecovery: () => boolean;
  isStreakRestoreEligible: () => boolean;
  grantAdReward: (tx: RewardTransaction) => boolean;
  claimDailyLogin: () => void;
  buyPowerUp: (type: 'hint' | 'time', cost: number) => void;
  buyOrToggleMarketItem: (item: import('./marketplaceCatalog').MarketItem, quantity?: number) => void;
  selectOrUnlockTheme: (themeId: string, cost: number) => void;
  claimAchievement: (id: string) => void;
  updateSettings: (patch: Partial<PersistedState>) => void;
  setAuthSession: (uid: string, email: string, token: string) => void;
  signOut: () => void;
  buildLocalCloudPayload: () => CloudSavePayload;
  uploadLocalToCloud: () => Promise<CloudSavePayload>;
  fetchRemoteCloudSave: () => Promise<CloudSavePayload | null>;
  applyCloudSave: (cloud: CloudSavePayload) => void;
  loadLeaderboard: () => Promise<LeaderboardEntry[]>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(createInitialState);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const systemScheme = useColorScheme();

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          setState((prev) => ({ ...prev, ...parsed }));
        }
      })
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
    }
  }, [state, loaded]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2200);
  };

  const palette = useMemo<ThemePalette>(() => {
    const useDark =
      state.themeMode === 'dark' || (state.themeMode === 'system' && systemScheme !== 'light');
    return useDark ? DARK_PALETTE : LIGHT_PALETTE;
  }, [state.themeMode, systemScheme]);

  const { totalStars, completedCount, bestScore, fastestSolve } = useMemo(() => {
    const values = Object.values(state.levelProgress);
    let stars = 0;
    let best = 0;
    let fastest = 0;
    for (const r of values) {
      stars += r.stars;
      if (r.bestScore > best) best = r.bestScore;
      if (r.bestTimeSeconds > 0 && (fastest === 0 || r.bestTimeSeconds < fastest)) {
        fastest = r.bestTimeSeconds;
      }
    }
    return { totalStars: stars, completedCount: values.length, bestScore: best, fastestSolve: fastest };
  }, [state.levelProgress]);

  const recordLevelComplete: AppContextValue['recordLevelComplete'] = ({
    difficulty,
    gridSize,
    levelNumber,
    stars,
    timeSeconds,
    score,
    coinsEarned,
    maxCombo,
    hintsUsed,
    mistakes,
  }) => {
    setState((prev) => {
      const k = levelKey(difficulty, gridSize, levelNumber);
      const existing = prev.levelProgress[k];
      const nextProgress = {
        ...prev.levelProgress,
        [k]: {
          stars: Math.max(existing?.stars ?? 0, stars),
          bestTimeSeconds:
            !existing || existing.bestTimeSeconds === 0
              ? timeSeconds
              : Math.min(existing.bestTimeSeconds, timeSeconds),
          bestScore: Math.max(existing?.bestScore ?? 0, score),
        },
      };

      const entries = Object.entries(nextProgress);
      const totalDone = entries.length;
      const threeStarCount = entries.filter(([, v]) => v.stars === 3).length;
      const hardCount = entries.filter(([key]) => key.startsWith('HARD_')).length;
      const tenCount = entries.filter(([key]) => key.includes('_10_')).length;

      const nextAchievements = prev.achievements.map((a) => {
        let p = a.progress;
        if (a.id === 'lvl_10' || a.id === 'lvl_100') p = Math.max(p, totalDone);
        if (a.id === 'speed_15' && gridSize >= 4 && timeSeconds <= 15) p = 1;
        if (a.id === 'perfect_10') p = Math.max(p, threeStarCount);
        if (a.id === 'streak_7') p = Math.max(p, prev.currentStreak);
        if (a.id === 'nohint_25' && hintsUsed === 0 && mistakes === 0) p = p + 1;
        if (a.id === 'combo_8') p = Math.max(p, maxCombo);
        if (a.id === 'hard_20') p = Math.max(p, hardCount);
        if (a.id === 'grid_10') p = Math.max(p, tenCount);
        const clamped = Math.min(a.target, p);
        return { ...a, progress: clamped, unlocked: a.unlocked || clamped >= a.target };
      });

      const historyEntry: RewardHistoryItem = {
        id: String(Date.now()),
        title: `${difficulty} ${gridSize}×${gridSize} L${levelNumber}`,
        amount: coinsEarned,
        timestamp: Date.now(),
      };

      return {
        ...prev,
        coins: prev.coins + coinsEarned,
        totalPlaytimeSeconds: prev.totalPlaytimeSeconds + timeSeconds,
        lastDifficulty: difficulty,
        lastGridSize: gridSize,
        lastLevelNumber: Math.min(1000, levelNumber + 1),
        levelProgress: nextProgress,
        achievements: nextAchievements,
        rewardHistory: [historyEntry, ...prev.rewardHistory].slice(0, 50),
      };
    });
  };

  const recordDailyComplete = (stars: number, timeSeconds: number, score: number, coinsEarned: number) => {
    const iso = todayIso();
    setState((prev) => {
      const existing = prev.dailyCompletions[iso];
      return {
        ...prev,
        coins: prev.coins + coinsEarned,
        totalPlaytimeSeconds: prev.totalPlaytimeSeconds + timeSeconds,
        dailyCompletions: {
          ...prev.dailyCompletions,
          [iso]: {
            stars: Math.max(existing?.stars ?? 0, stars),
            bestTimeSeconds: !existing ? timeSeconds : Math.min(existing.bestTimeSeconds, timeSeconds),
            bestScore: Math.max(existing?.bestScore ?? 0, score),
          },
        },
        rewardHistory: [
          { id: String(Date.now()), title: `Daily Challenge (${iso})`, amount: coinsEarned, timestamp: Date.now() },
          ...prev.rewardHistory,
        ].slice(0, 50),
      };
    });
  };

  const consumeHint = () => {
    if (state.hintsRemaining <= 0) return false;
    setState((p) => ({ ...p, hintsRemaining: Math.max(0, p.hintsRemaining - 1) }));
    return true;
  };

  const consumeExtraTime = () => {
    if (state.extraTimeRemaining <= 0) return false;
    setState((p) => ({ ...p, extraTimeRemaining: Math.max(0, p.extraTimeRemaining - 1) }));
    return true;
  };

  const consumeUndo = () => {
    if (state.undoRemaining <= 0) return false;
    setState((p) => ({ ...p, undoRemaining: Math.max(0, p.undoRemaining - 1) }));
    return true;
  };

  const consumeMistakeRecovery = () => {
    if (state.mistakeRecoveryRemaining <= 0) return false;
    setState((p) => ({ ...p, mistakeRecoveryRemaining: Math.max(0, p.mistakeRecoveryRemaining - 1) }));
    return true;
  };

  const isStreakRestoreEligible = () => {
    const iso = todayIso();
    return state.streakBroken && state.lastRestoredStreakDate !== iso;
  };

  const grantAdReward = (tx: RewardTransaction): boolean => {
    if (tx.status !== 'granted') return false;
    if ((state.processedAdTxIds ?? []).includes(tx.transactionId)) return false;

    const iso = todayIso();
    let granted = true;

    setState((p) => {
      if ((p.processedAdTxIds ?? []).includes(tx.transactionId)) {
        granted = false;
        return p;
      }
      let nextCoins = p.coins;
      let nextHints = p.hintsRemaining;
      let nextUndo = p.undoRemaining;
      let nextRecovery = p.mistakeRecoveryRemaining;
      let nextStreak = p.currentStreak;
      let nextBroken = p.streakBroken;
      let nextRestoredDate = p.lastRestoredStreakDate;
      let title = `Ad Reward: ${tx.rewardType}`;
      let amount = 0;

      switch (tx.rewardType) {
        case 'HINT':
          nextHints += tx.rewardQuantity;
          title = `Watched Ad: +${tx.rewardQuantity} Hint`;
          break;
        case 'EXTRA_TIME':
          title = `Watched Ad: +${tx.rewardQuantity}s Extra Time`;
          break;
        case 'UNDO':
          nextUndo += tx.rewardQuantity;
          title = `Watched Ad: +${tx.rewardQuantity} Undo`;
          break;
        case 'MISTAKE_RECOVERY':
          nextRecovery += tx.rewardQuantity;
          title = `Watched Ad: +${tx.rewardQuantity} Mistake Recovery`;
          break;
        case 'BONUS_POINTS':
          nextCoins += tx.rewardQuantity;
          amount = tx.rewardQuantity;
          title = `Watched Ad: +${tx.rewardQuantity} Points`;
          break;
        case 'STREAK_RESTORE':
          if (!p.streakBroken || p.lastRestoredStreakDate === iso) {
            granted = false;
            return p;
          }
          nextStreak += 1;
          nextBroken = false;
          nextRestoredDate = iso;
          title = 'Watched Ad: Streak Restored';
          break;
      }

      return {
        ...p,
        coins: nextCoins,
        hintsRemaining: nextHints,
        undoRemaining: nextUndo,
        mistakeRecoveryRemaining: nextRecovery,
        currentStreak: nextStreak,
        streakBroken: nextBroken,
        lastRestoredStreakDate: nextRestoredDate,
        processedAdTxIds: [tx.transactionId, ...(p.processedAdTxIds ?? [])].slice(0, 100),
        rewardHistory: [
          { id: tx.transactionId, title, amount, timestamp: Date.now() },
          ...p.rewardHistory,
        ].slice(0, 50),
      };
    });

    if (granted && state.supabaseUserId && state.supabaseAccessToken) {
      void recordRewardTransaction(tx, state.supabaseUserId, state.supabaseAccessToken).catch(() => {});
    }
    return granted;
  };

  const claimDailyLogin = () => {
    const iso = todayIso();
    if (state.lastStreakClaimDate === iso) {
      showToast("Today's reward already claimed");
      return;
    }
    const rewards = [25, 35, 50, 65, 80, 100, 200];
    const amt = rewards[Math.max(0, Math.min(6, state.streakDayIndex - 1))];
    setState((p) => ({
      ...p,
      lastStreakClaimDate: iso,
      currentStreak: p.currentStreak + 1,
      streakDayIndex: p.streakDayIndex >= 7 ? 1 : p.streakDayIndex + 1,
      coins: p.coins + amt,
      rewardHistory: [
        { id: String(Date.now()), title: `Day ${p.streakDayIndex} Streak Reward`, amount: amt, timestamp: Date.now() },
        ...p.rewardHistory,
      ].slice(0, 50),
    }));
    showToast(`+${amt} coins claimed!`);
  };

  const buyPowerUp = (type: 'hint' | 'time', cost: number) => {
    if (state.coins < cost) {
      showToast('Not enough coins');
      return;
    }
    setState((p) => ({
      ...p,
      coins: p.coins - cost,
      hintsRemaining: type === 'hint' ? p.hintsRemaining + 3 : p.hintsRemaining,
      extraTimeRemaining: type === 'time' ? p.extraTimeRemaining + 2 : p.extraTimeRemaining,
      rewardHistory: [
        { id: String(Date.now()), title: `Purchased ${type} pack`, amount: -cost, timestamp: Date.now() },
        ...p.rewardHistory,
      ].slice(0, 50),
    }));
    showToast('Power-up added!');
  };

  const buyOrToggleMarketItem = (item: import('./marketplaceCatalog').MarketItem, quantity = 1) => {
    const qty = item.consumable ? Math.max(1, Math.floor(quantity)) : 1;
    const totalCost = item.price * qty;
    const owned = (state.ownedMarketItems ?? []).includes(item.id);
    const equipped = (state.equippedMarketItems ?? []).includes(item.id);
    if (!item.consumable && owned) {
      setState((p) => ({
        ...p,
        equippedMarketItems: equipped
          ? (p.equippedMarketItems ?? []).filter((id) => id !== item.id)
          : [...(p.equippedMarketItems ?? []), item.id],
      }));
      showToast(equipped ? `${item.name} unequipped` : `${item.name} equipped!`);
      return;
    }
    if (state.coins < totalCost) {
      showToast(`Need ${totalCost.toLocaleString()} points`);
      return;
    }
    setState((p) => {
      const nextInv = { ...(p.marketInventory ?? {}) };
      if (item.consumable) {
        nextInv[item.id] = (nextInv[item.id] ?? 0) + qty;
      }
      return {
        ...p,
        coins: p.coins - totalCost,
        hintsRemaining: item.id === 'hint_1' ? p.hintsRemaining + qty : p.hintsRemaining,
        extraTimeRemaining: item.id === 'time_5' || item.id === 'time_10' ? p.extraTimeRemaining + qty : p.extraTimeRemaining,
        undoRemaining: item.id === 'undo_move' ? p.undoRemaining + qty : p.undoRemaining,
        mistakeRecoveryRemaining: item.id === 'mistake_recovery' ? p.mistakeRecoveryRemaining + qty : p.mistakeRecoveryRemaining,
        ownedMarketItems: item.consumable ? (p.ownedMarketItems ?? []) : [...(p.ownedMarketItems ?? []), item.id],
        equippedMarketItems: item.consumable ? (p.equippedMarketItems ?? []) : [...(p.equippedMarketItems ?? []), item.id],
        marketInventory: nextInv,
        rewardHistory: [
          { id: String(Date.now()), title: `Bought: ${item.name}${qty > 1 ? ` ×${qty}` : ''}`, amount: -totalCost, timestamp: Date.now() },
          ...p.rewardHistory,
        ].slice(0, 50),
      };
    });
    showToast(`Purchased ${item.name}${qty > 1 ? ` ×${qty}` : ''}!`);
  };

  const selectOrUnlockTheme = (themeId: string, cost: number) => {
    if (state.unlockedThemes.includes(themeId) || cost === 0) {
      setState((p) => ({ ...p, selectedBoardTheme: themeId }));
      showToast('Theme applied!');
      return;
    }
    if (state.coins < cost) {
      showToast(`Need ${cost} coins to unlock`);
      return;
    }
    setState((p) => ({
      ...p,
      coins: p.coins - cost,
      unlockedThemes: [...p.unlockedThemes, themeId],
      selectedBoardTheme: themeId,
    }));
    showToast('Theme unlocked & applied!');
  };

  const claimAchievement = (id: string) => {
    const item = state.achievements.find((a) => a.id === id);
    if (!item || !item.unlocked || item.claimed) return;
    setState((p) => ({
      ...p,
      coins: p.coins + item.rewardCoins,
      achievements: p.achievements.map((a) => (a.id === id ? { ...a, claimed: true } : a)),
      rewardHistory: [
        { id: String(Date.now()), title: `Achievement: ${item.title}`, amount: item.rewardCoins, timestamp: Date.now() },
        ...p.rewardHistory,
      ].slice(0, 50),
    }));
    showToast(`+${item.rewardCoins} coins claimed!`);
  };

  const updateSettings = (patch: Partial<PersistedState>) => {
    setState((p) => ({ ...p, ...patch }));
  };

  const setAuthSession = (uid: string, email: string, token: string) => {
    setState((p) => ({
      ...p,
      supabaseUserId: uid,
      supabaseEmail: email,
      supabaseAccessToken: token,
      isGuest: !uid,
    }));
  };

  const signOut = () => {
    setState((p) => ({
      ...p,
      supabaseUserId: '',
      supabaseEmail: '',
      supabaseAccessToken: '',
      isGuest: true,
    }));
    showToast('Signed out — local progress is safe');
  };

  const buildLocalCloudPayload = (): CloudSavePayload => ({
    user_id: state.supabaseUserId,
    game_id: GAME_ID,
    player_name: state.playerName,
    coins: state.coins,
    total_stars: totalStars,
    levels_completed: completedCount,
    current_streak: state.currentStreak,
    best_score: bestScore,
    selected_theme: state.selectedBoardTheme,
    updated_at: Date.now(),
  });

  const uploadLocalToCloud = async (): Promise<CloudSavePayload> => {
    if (!state.supabaseUserId || !state.supabaseAccessToken) {
      throw new Error('Sign in first to sync');
    }
    const payload = buildLocalCloudPayload();
    await upsertCloudSave(payload, state.supabaseAccessToken);
    await submitLeaderboardScore(
      {
        user_id: state.supabaseUserId,
        player_name: state.playerName,
        score: payload.best_score,
        stars: payload.total_stars,
        updated_at: payload.updated_at,
      },
      state.supabaseAccessToken
    ).catch(() => {});
    setState((p) => ({ ...p, lastCloudSyncAt: payload.updated_at }));
    return payload;
  };

  const fetchRemoteCloudSave = async (): Promise<CloudSavePayload | null> => {
    if (!state.supabaseUserId || !state.supabaseAccessToken) return null;
    return fetchCloudSave(state.supabaseUserId, state.supabaseAccessToken);
  };

  const applyCloudSave = (cloud: CloudSavePayload) => {
    setState((p) => ({
      ...p,
      coins: cloud.coins,
      playerName: cloud.player_name || p.playerName,
      selectedBoardTheme: cloud.selected_theme || p.selectedBoardTheme,
      lastCloudSyncAt: cloud.updated_at,
    }));
    showToast('Cloud save applied!');
  };

  const loadLeaderboard = async (): Promise<LeaderboardEntry[]> => {
    try {
      return await fetchLeaderboard(25);
    } catch {
      return [];
    }
  };

  return (
    <AppContext.Provider
      value={{
        state,
        palette,
        toast,
        showToast,
        totalStars,
        completedCount,
        bestScore,
        fastestSolve,
        recordLevelComplete,
        recordDailyComplete,
        consumeHint,
        consumeExtraTime,
        consumeUndo,
        consumeMistakeRecovery,
        isStreakRestoreEligible,
        grantAdReward,
        claimDailyLogin,
        buyPowerUp,
        buyOrToggleMarketItem,
        selectOrUnlockTheme,
        claimAchievement,
        updateSettings,
        setAuthSession,
        signOut,
        buildLocalCloudPayload,
        uploadLocalToCloud,
        fetchRemoteCloudSave,
        applyCloudSave,
        loadLeaderboard,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
