import React, { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as NativeSplashScreen from 'expo-splash-screen';
import { BackHandler, StyleSheet, Text, View } from 'react-native';

void NativeSplashScreen.preventAutoHideAsync().catch(() => {});
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { adManager } from './src/ads/AdManager';
import { AppProvider, useApp } from './src/data/AppContext';
import { Difficulty, GameModeId } from './src/engine/shikakuEngine';
import { ACCENT_COLORS } from './src/theme/themes';
import { DockTabKey } from './src/components/CommonUI';
import { HomeScreen, SplashScreen } from './src/screens/SplashAndHomeScreens';
import { DifficultySelectionScreen, GridSizeSelectionScreen, LevelSelectionScreen } from './src/screens/SelectionScreens';
import { GameplayScreen } from './src/screens/GameplayScreens';
import { BossLevelScreen, DailyChallengeScreen, GameModesScreen } from './src/screens/ModesAndChallengesScreens';
import { AchievementsScreen, LeaderboardScreen, ProfileScreen } from './src/screens/SocialAndProfileScreens';
import { MarketplaceScreen } from './src/screens/MarketplaceScreen';
import {
  CloudSyncScreen,
  RewardsCoinsScreen,
  SaveProgressLoginScreen,
  SettingsScreen,
  ThemesScreen,
} from './src/screens/SettingsAndAccountScreens';

type Route =
  | { name: 'splash' }
  | { name: 'home' }
  | { name: 'puzzles' }
  | { name: 'marketplace' }
  | { name: 'difficulty' }
  | { name: 'grid_size'; difficulty: Difficulty }
  | { name: 'levels'; difficulty: Difficulty; gridSize: number }
  | { name: 'boss'; difficulty: Difficulty; gridSize: number; levelNumber: number }
  | { name: 'gameplay'; difficulty: Difficulty; gridSize: number; levelNumber: number; modeId: GameModeId }
  | { name: 'daily_challenge' }
  | { name: 'game_modes' }
  | { name: 'leaderboard' }
  | { name: 'achievements' }
  | { name: 'profile' }
  | { name: 'settings' }
  | { name: 'save_progress' }
  | { name: 'cloud_sync' }
  | { name: 'rewards' }
  | { name: 'themes' };

const MainRouter: React.FC = () => {
  const { state, palette, toast } = useApp();
  const [stack, setStack] = useState<Route[]>([{ name: 'splash' }]);

  useEffect(() => {
    void adManager.initializeAds();
    return () => adManager.disposeAds();
  }, []);

  const current = stack[stack.length - 1];
  const push = (r: Route) => setStack((s) => [...s, r]);
  const replace = (r: Route) => setStack((s) => [...s.slice(0, -1), r]);
  const pop = () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  const resetTo = (r: Route) => setStack([r]);
  const navigateTab = (tab: DockTabKey) => resetTo({ name: tab });

  // Handle Android hardware back button & back gesture
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) {
        pop();
        return true;
      }
      if (current.name === 'puzzles' || current.name === 'marketplace' || current.name === 'profile') {
        resetTo({ name: 'home' });
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack, current.name]);

  // Instant, blink-free screen rendering (no opacity reset flicker)

  const renderScreen = () => {
    switch (current.name) {
      case 'splash':
        return <SplashScreen onFinished={() => resetTo({ name: 'home' })} />;
      case 'home':
        return (
          <HomeScreen
            onPlay={() => push({ name: 'difficulty' })}
            onContinue={() => {
              const lvl = state.lastLevelNumber;
              if (lvl % 50 === 0) {
                push({ name: 'boss', difficulty: state.lastDifficulty, gridSize: state.lastGridSize, levelNumber: lvl });
              } else {
                push({
                  name: 'gameplay',
                  difficulty: state.lastDifficulty,
                  gridSize: state.lastGridSize,
                  levelNumber: lvl,
                  modeId: 'classic',
                });
              }
            }}
            onDaily={() => push({ name: 'daily_challenge' })}
            onModes={() => push({ name: 'game_modes' })}
            onRewards={() => push({ name: 'rewards' })}
            onThemes={() => push({ name: 'themes' })}
            onSettings={() => push({ name: 'settings' })}
            onNavigateTab={navigateTab}
          />
        );
      case 'puzzles':
        return (
          <DifficultySelectionScreen
            onSelect={(difficulty) => push({ name: 'grid_size', difficulty })}
            onNavigateTab={navigateTab}
          />
        );
      case 'marketplace':
        return <MarketplaceScreen onNavigateTab={navigateTab} />;
      case 'difficulty':
        return (
          <DifficultySelectionScreen
            onSelect={(difficulty) => push({ name: 'grid_size', difficulty })}
            onBack={pop}
          />
        );
      case 'grid_size':
        return (
          <GridSizeSelectionScreen
            difficulty={current.difficulty}
            onSelect={(gridSize) => push({ name: 'levels', difficulty: current.difficulty, gridSize })}
            onBack={pop}
          />
        );
      case 'levels':
        return (
          <LevelSelectionScreen
            difficulty={current.difficulty}
            gridSize={current.gridSize}
            onSelectLevel={(levelNumber, isBoss) => {
              if (isBoss) {
                push({ name: 'boss', difficulty: current.difficulty, gridSize: current.gridSize, levelNumber });
              } else {
                push({
                  name: 'gameplay',
                  difficulty: current.difficulty,
                  gridSize: current.gridSize,
                  levelNumber,
                  modeId: 'classic',
                });
              }
            }}
            onBack={pop}
          />
        );
      case 'boss':
        return (
          <BossLevelScreen
            difficulty={current.difficulty}
            gridSize={current.gridSize}
            levelNumber={current.levelNumber}
            onStartBoss={() =>
              replace({
                name: 'gameplay',
                difficulty: current.difficulty,
                gridSize: current.gridSize,
                levelNumber: current.levelNumber,
                modeId: 'boss',
              })
            }
            onBack={pop}
          />
        );
      case 'gameplay':
        return (
          <GameplayScreen
            difficulty={current.difficulty}
            gridSize={current.gridSize}
            levelNumber={current.levelNumber}
            modeId={current.modeId}
            onExitHome={() => resetTo({ name: 'home' })}
            onNextLevel={(nextLevel, isBoss) => {
              if (isBoss) {
                replace({
                  name: 'boss',
                  difficulty: current.difficulty,
                  gridSize: current.gridSize,
                  levelNumber: nextLevel,
                });
              } else {
                replace({
                  name: 'gameplay',
                  difficulty: current.difficulty,
                  gridSize: current.gridSize,
                  levelNumber: nextLevel,
                  modeId: current.modeId,
                });
              }
            }}
            onReturnToLevels={pop}
            onOpenSettings={() => push({ name: 'settings' })}
          />
        );
      case 'daily_challenge':
        return (
          <DailyChallengeScreen
            onStartDaily={() =>
              push({ name: 'gameplay', difficulty: 'MEDIUM', gridSize: 6, levelNumber: 1, modeId: 'daily' })
            }
            onBack={pop}
          />
        );
      case 'game_modes':
        return (
          <GameModesScreen
            onSelectMode={(modeId) => {
              if (modeId === 'classic') push({ name: 'difficulty' });
              else if (modeId === 'daily') push({ name: 'daily_challenge' });
              else if (modeId === 'boss') push({ name: 'boss', difficulty: 'MEDIUM', gridSize: 6, levelNumber: 50 });
              else {
                push({
                  name: 'gameplay',
                  difficulty: state.lastDifficulty,
                  gridSize: state.lastGridSize,
                  levelNumber: state.lastLevelNumber,
                  modeId,
                });
              }
            }}
            onBack={pop}
          />
        );
      case 'leaderboard':
        return <LeaderboardScreen onBack={pop} />;
      case 'achievements':
        return <AchievementsScreen onBack={pop} />;
      case 'profile':
        return (
          <ProfileScreen
            onAchievements={() => push({ name: 'achievements' })}
            onLeaderboard={() => push({ name: 'leaderboard' })}
            onBackup={() => push({ name: state.isGuest ? 'save_progress' : 'cloud_sync' })}
            onSettings={() => push({ name: 'settings' })}
            onNavigateTab={navigateTab}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            onOpenThemes={() => push({ name: 'themes' })}
            onOpenAccount={() => push({ name: 'save_progress' })}
            onOpenCloudSync={() => push({ name: 'cloud_sync' })}
            onBack={pop}
          />
        );
      case 'save_progress':
        return (
          <SaveProgressLoginScreen
            onSignedIn={() => replace({ name: 'cloud_sync' })}
            onContinueGuest={pop}
            onBack={pop}
          />
        );
      case 'cloud_sync':
        return <CloudSyncScreen onBack={pop} />;
      case 'rewards':
        return <RewardsCoinsScreen onOpenThemes={() => push({ name: 'themes' })} onBack={pop} />;
      case 'themes':
        return <ThemesScreen onBack={pop} />;
    }
  };

  const onRootLayout = useCallback(() => {
    void NativeSplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <View onLayout={onRootLayout} style={{ flex: 1, backgroundColor: palette.surface }}>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        {renderScreen()}
      </View>
      {toast && (
        <View style={[styles.toast, { backgroundColor: palette.surfaceContainerHighest, borderColor: ACCENT_COLORS.primary }]}>
          <Text style={{ color: palette.onSurface, fontWeight: '700', fontSize: 13 }}>{toast}</Text>
        </View>
      )}
    </View>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <MainRouter />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    top: 52,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
});
