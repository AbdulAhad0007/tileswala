package com.devfordevs.tileswala.ui.navigation

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.devfordevs.tileswala.engine.Difficulty
import com.devfordevs.tileswala.engine.GameMode
import com.devfordevs.tileswala.ui.screens.AchievementsScreen
import com.devfordevs.tileswala.ui.screens.BossLevelScreen
import com.devfordevs.tileswala.ui.screens.CloudSyncScreen
import com.devfordevs.tileswala.ui.screens.DailyChallengeScreen
import com.devfordevs.tileswala.ui.screens.DifficultySelectionScreen
import com.devfordevs.tileswala.ui.screens.GameModesScreen
import com.devfordevs.tileswala.ui.screens.GameplayScreen
import com.devfordevs.tileswala.ui.screens.GridSizeSelectionScreen
import com.devfordevs.tileswala.ui.screens.HomeScreen
import com.devfordevs.tileswala.ui.screens.LeaderboardScreen
import com.devfordevs.tileswala.ui.screens.LevelSelectionScreen
import com.devfordevs.tileswala.ui.screens.ProfileScreen
import com.devfordevs.tileswala.ui.screens.RewardsCoinsScreen
import com.devfordevs.tileswala.ui.screens.SaveProgressLoginScreen
import com.devfordevs.tileswala.ui.screens.SettingsScreen
import com.devfordevs.tileswala.ui.screens.SplashScreen
import com.devfordevs.tileswala.ui.screens.ThemesScreen
import com.devfordevs.tileswala.ui.theme.LocalTilesColors
import com.devfordevs.tileswala.ui.theme.TilesColors
import com.devfordevs.tileswala.ui.viewmodel.AppViewModel
import com.devfordevs.tileswala.ui.viewmodel.GameViewModel
import kotlinx.coroutines.delay

@Composable
fun TilesWalaNavHost(
    appViewModel: AppViewModel = viewModel(),
    gameViewModel: GameViewModel = viewModel()
) {
    val navController = rememberNavController()
    val prefs by appViewModel.userPrefs.collectAsStateWithLifecycle()
    val allProgress by appViewModel.allProgress.collectAsStateWithLifecycle()
    val dailyCompletions by appViewModel.dailyCompletions.collectAsStateWithLifecycle()
    val achievements by appViewModel.achievements.collectAsStateWithLifecycle()
    val rewardHistory by appViewModel.rewardHistory.collectAsStateWithLifecycle()
    val totalStars by appViewModel.totalStars.collectAsStateWithLifecycle()
    val completedCount by appViewModel.completedCount.collectAsStateWithLifecycle()
    val fastestSolve by appViewModel.fastestSolve.collectAsStateWithLifecycle()
    val bestScore by appViewModel.bestScore.collectAsStateWithLifecycle()
    val leaderboard by appViewModel.leaderboard.collectAsStateWithLifecycle()
    val leaderboardLoading by appViewModel.leaderboardLoading.collectAsStateWithLifecycle()
    val authState by appViewModel.authState.collectAsStateWithLifecycle()
    val cloudSyncState by appViewModel.cloudSyncState.collectAsStateWithLifecycle()
    val toastMessage by appViewModel.toastMessage.collectAsStateWithLifecycle()
    val gameState by gameViewModel.state.collectAsStateWithLifecycle()

    LaunchedEffect(toastMessage) {
        if (toastMessage != null) {
            delay(2200L)
            appViewModel.clearToast()
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        NavHost(navController = navController, startDestination = "splash") {
            composable("splash") {
                SplashScreen(
                    onFinished = {
                        navController.navigate("home") {
                            popUpTo("splash") { inclusive = true }
                        }
                    }
                )
            }

            composable("home") {
                HomeScreen(
                    prefs = prefs,
                    completedCount = completedCount,
                    totalStars = totalStars,
                    onPlayClick = { navController.navigate("difficulty") },
                    onContinueClick = {
                        val diff = runCatching { Difficulty.valueOf(prefs.lastDifficulty) }.getOrDefault(Difficulty.MEDIUM)
                        val size = prefs.lastGridSize
                        val lvl = prefs.lastLevelNumber
                        if (lvl % 50 == 0) {
                            navController.navigate("boss/${diff.name}/$size/$lvl")
                        } else {
                            navController.navigate("gameplay/${diff.name}/$size/$lvl/${GameMode.CLASSIC.id}")
                        }
                    },
                    onDailyClick = { navController.navigate("daily_challenge") },
                    onModesClick = { navController.navigate("game_modes") },
                    onRewardsClick = { navController.navigate("rewards") },
                    onThemesClick = { navController.navigate("themes") },
                    onSettingsClick = { navController.navigate("settings") },
                    onNavigateTab = { route ->
                        navController.navigate(route) {
                            popUpTo("home") { saveState = true }
                            launchSingleTop = true
                            restoreState = true
                        }
                    }
                )
            }

            composable("difficulty") {
                DifficultySelectionScreen(
                    allProgress = allProgress,
                    onSelectDifficulty = { diff -> navController.navigate("grid_size/${diff.name}") },
                    onBack = { navController.popBackStack() }
                )
            }

            composable(
                route = "grid_size/{difficulty}",
                arguments = listOf(navArgument("difficulty") { type = NavType.StringType })
            ) { entry ->
                val diff = Difficulty.valueOf(entry.arguments?.getString("difficulty") ?: "MEDIUM")
                GridSizeSelectionScreen(
                    difficulty = diff,
                    allProgress = allProgress,
                    onSelectGridSize = { size -> navController.navigate("levels/${diff.name}/$size") },
                    onBack = { navController.popBackStack() }
                )
            }

            composable(
                route = "levels/{difficulty}/{gridSize}",
                arguments = listOf(
                    navArgument("difficulty") { type = NavType.StringType },
                    navArgument("gridSize") { type = NavType.IntType }
                )
            ) { entry ->
                val diff = Difficulty.valueOf(entry.arguments?.getString("difficulty") ?: "MEDIUM")
                val size = entry.arguments?.getInt("gridSize") ?: 6
                LevelSelectionScreen(
                    difficulty = diff,
                    gridSize = size,
                    allProgress = allProgress,
                    onSelectLevel = { lvl, isBoss ->
                        if (isBoss) {
                            navController.navigate("boss/${diff.name}/$size/$lvl")
                        } else {
                            navController.navigate("gameplay/${diff.name}/$size/$lvl/${GameMode.CLASSIC.id}")
                        }
                    },
                    onBack = { navController.popBackStack() }
                )
            }

            composable(
                route = "boss/{difficulty}/{gridSize}/{levelNumber}",
                arguments = listOf(
                    navArgument("difficulty") { type = NavType.StringType },
                    navArgument("gridSize") { type = NavType.IntType },
                    navArgument("levelNumber") { type = NavType.IntType }
                )
            ) { entry ->
                val diff = Difficulty.valueOf(entry.arguments?.getString("difficulty") ?: "MEDIUM")
                val size = entry.arguments?.getInt("gridSize") ?: 6
                val lvl = entry.arguments?.getInt("levelNumber") ?: 50
                BossLevelScreen(
                    difficulty = diff,
                    gridSize = size,
                    levelNumber = lvl,
                    onStartBoss = {
                        navController.navigate("gameplay/${diff.name}/$size/$lvl/${GameMode.BOSS.id}") {
                            popUpTo("boss/${diff.name}/$size/$lvl") { inclusive = true }
                        }
                    },
                    onBack = { navController.popBackStack() }
                )
            }

            composable(
                route = "gameplay/{difficulty}/{gridSize}/{levelNumber}/{mode}",
                arguments = listOf(
                    navArgument("difficulty") { type = NavType.StringType },
                    navArgument("gridSize") { type = NavType.IntType },
                    navArgument("levelNumber") { type = NavType.IntType },
                    navArgument("mode") { type = NavType.StringType }
                )
            ) { entry ->
                val diff = Difficulty.valueOf(entry.arguments?.getString("difficulty") ?: "MEDIUM")
                val size = entry.arguments?.getInt("gridSize") ?: 6
                val lvl = entry.arguments?.getInt("levelNumber") ?: 1
                val modeId = entry.arguments?.getString("mode") ?: GameMode.CLASSIC.id
                val mode = GameMode.entries.firstOrNull { it.id == modeId } ?: GameMode.CLASSIC

                LaunchedEffect(diff, size, lvl, mode) {
                    gameViewModel.startLevel(diff, size, lvl, mode)
                }

                GameplayScreen(
                    state = gameState,
                    prefs = prefs,
                    onDragStart = gameViewModel::onDragStart,
                    onDragMove = gameViewModel::onDragMove,
                    onDragEnd = gameViewModel::onDragEnd,
                    onUndo = gameViewModel::undo,
                    onHint = gameViewModel::useHint,
                    onAddTime = { gameViewModel.addExtraTime(30, consumeInventory = true) },
                    onPause = { gameViewModel.setPaused(true) },
                    onResume = { gameViewModel.setPaused(false) },
                    onRestart = gameViewModel::restart,
                    onSettings = { navController.navigate("settings") },
                    onExitHome = {
                        navController.navigate("home") {
                            popUpTo("home") { inclusive = true }
                        }
                    },
                    onNextLevel = {
                        val nextLvl = (lvl + 1).coerceAtMost(1000)
                        if (mode == GameMode.DAILY_CHALLENGE) {
                            navController.popBackStack()
                        } else if (nextLvl % 50 == 0) {
                            navController.navigate("boss/${diff.name}/$size/$nextLvl") {
                                popUpTo("gameplay/${diff.name}/$size/$lvl/$modeId") { inclusive = true }
                            }
                        } else {
                            navController.navigate("gameplay/${diff.name}/$size/$nextLvl/${mode.id}") {
                                popUpTo("gameplay/${diff.name}/$size/$lvl/$modeId") { inclusive = true }
                            }
                        }
                    },
                    onReturnToLevels = { navController.popBackStack() },
                    onWatchAdExtraTime = { gameViewModel.addExtraTime(30, consumeInventory = false) }
                )
            }

            composable("daily_challenge") {
                DailyChallengeScreen(
                    completions = dailyCompletions,
                    currentStreak = prefs.currentStreak,
                    onStartDaily = {
                        navController.navigate("gameplay/MEDIUM/6/1/${GameMode.DAILY_CHALLENGE.id}")
                    },
                    onBack = { navController.popBackStack() }
                )
            }

            composable("game_modes") {
                GameModesScreen(
                    onSelectMode = { mode ->
                        when (mode) {
                            GameMode.CLASSIC -> navController.navigate("difficulty")
                            GameMode.DAILY_CHALLENGE -> navController.navigate("daily_challenge")
                            GameMode.BOSS -> navController.navigate("boss/MEDIUM/6/50")
                            else -> navController.navigate("gameplay/${prefs.lastDifficulty}/${prefs.lastGridSize}/${prefs.lastLevelNumber}/${mode.id}")
                        }
                    },
                    onNavigateTab = { route ->
                        navController.navigate(route) {
                            popUpTo("home") { saveState = true }
                            launchSingleTop = true
                            restoreState = true
                        }
                    }
                )
            }

            composable("leaderboard") {
                LeaderboardScreen(
                    entries = leaderboard,
                    isLoading = leaderboardLoading,
                    prefs = prefs,
                    bestScore = bestScore,
                    totalStars = totalStars,
                    onRefresh = appViewModel::loadLeaderboard,
                    onNavigateTab = { route ->
                        navController.navigate(route) {
                            popUpTo("home") { saveState = true }
                            launchSingleTop = true
                            restoreState = true
                        }
                    }
                )
            }

            composable("achievements") {
                AchievementsScreen(
                    achievements = achievements,
                    onClaim = appViewModel::claimAchievement,
                    onBack = { navController.popBackStack() }
                )
            }

            composable("profile") {
                ProfileScreen(
                    prefs = prefs,
                    completedCount = completedCount,
                    totalStars = totalStars,
                    fastestSolve = fastestSolve,
                    onAchievementsClick = { navController.navigate("achievements") },
                    onBackupClick = {
                        if (prefs.isGuest) navController.navigate("save_progress")
                        else navController.navigate("cloud_sync")
                    },
                    onSettingsClick = { navController.navigate("settings") },
                    onNavigateTab = { route ->
                        navController.navigate(route) {
                            popUpTo("home") { saveState = true }
                            launchSingleTop = true
                            restoreState = true
                        }
                    }
                )
            }

            composable("settings") {
                SettingsScreen(
                    prefs = prefs,
                    onToggleAreaCounter = { appViewModel.updateSetting(showAreaCounter = it) },
                    onToggleHaptics = { appViewModel.updateSetting(hapticsEnabled = it) },
                    onToggleConfirmRestart = { appViewModel.updateSetting(confirmRestart = it) },
                    onToggleMusic = { appViewModel.updateSetting(musicEnabled = it) },
                    onToggleSfx = { appViewModel.updateSetting(sfxEnabled = it) },
                    onThemeModeChange = appViewModel::setThemeMode,
                    onOpenThemes = { navController.navigate("themes") },
                    onOpenAccount = { navController.navigate("save_progress") },
                    onOpenCloudSync = { navController.navigate("cloud_sync") },
                    onSignOut = appViewModel::signOut,
                    onBack = { navController.popBackStack() }
                )
            }

            composable("save_progress") {
                SaveProgressLoginScreen(
                    authState = authState,
                    onSignIn = { e, p ->
                        appViewModel.signIn(e, p) { navController.navigate("cloud_sync") { popUpTo("save_progress") { inclusive = true } } }
                    },
                    onSignUp = { e, p ->
                        appViewModel.signUp(e, p) { navController.navigate("cloud_sync") { popUpTo("save_progress") { inclusive = true } } }
                    },
                    onResetPassword = appViewModel::resetPassword,
                    onContinueGuest = { navController.popBackStack() },
                    onBack = { navController.popBackStack() }
                )
            }

            composable("cloud_sync") {
                CloudSyncScreen(
                    syncState = cloudSyncState,
                    onRefresh = appViewModel::refreshCloudComparison,
                    onUploadLocal = appViewModel::uploadLocalToCloud,
                    onUseCloud = appViewModel::applyCloudToLocal,
                    onBack = { navController.popBackStack() }
                )
            }

            composable("rewards") {
                RewardsCoinsScreen(
                    prefs = prefs,
                    history = rewardHistory,
                    onClaimDaily = appViewModel::claimDailyLogin,
                    onBuyPowerUp = appViewModel::buyPowerUp,
                    onOpenThemes = { navController.navigate("themes") },
                    onBack = { navController.popBackStack() }
                )
            }

            composable("themes") {
                ThemesScreen(
                    prefs = prefs,
                    onSelectTheme = appViewModel::selectOrUnlockTheme,
                    onBack = { navController.popBackStack() }
                )
            }
        }

        // Lightweight Streak / Reward Toast
        AnimatedVisibility(
            visible = toastMessage != null,
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier
                .align(Alignment.TopCenter)
                .statusBarsPadding()
                .padding(top = 16.dp)
        ) {
            val colors = LocalTilesColors.current
            Box(
                modifier = Modifier
                    .clip(CircleShape)
                    .background(colors.surfaceContainerHighest)
                    .border(1.dp, TilesColors.Primary, CircleShape)
                    .padding(horizontal = 18.dp, vertical = 10.dp)
            ) {
                Text(
                    text = toastMessage.orEmpty(),
                    style = MaterialTheme.typography.labelLarge,
                    color = colors.onSurface
                )
            }
        }
    }
}
