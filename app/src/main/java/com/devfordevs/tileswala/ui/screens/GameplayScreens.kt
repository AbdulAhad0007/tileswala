package com.devfordevs.tileswala.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Undo
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Lightbulb
import androidx.compose.material.icons.rounded.MoreTime
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material.icons.rounded.TouchApp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.devfordevs.tileswala.data.local.UserPreferences
import com.devfordevs.tileswala.engine.DragValidation
import com.devfordevs.tileswala.ui.components.ResponsiveScreenContainer
import com.devfordevs.tileswala.ui.components.ShikakuBoard
import com.devfordevs.tileswala.ui.components.StarRow
import com.devfordevs.tileswala.ui.components.formatSeconds
import com.devfordevs.tileswala.ui.theme.BoardThemes
import com.devfordevs.tileswala.ui.theme.LocalTilesColors
import com.devfordevs.tileswala.ui.theme.MonoTabularStyle
import com.devfordevs.tileswala.ui.theme.TilesColors
import com.devfordevs.tileswala.ui.viewmodel.GameUiState

@Composable
fun GameplayScreen(
    state: GameUiState,
    prefs: UserPreferences,
    onDragStart: (com.devfordevs.tileswala.engine.Cell) -> Unit,
    onDragMove: (com.devfordevs.tileswala.engine.Cell) -> Unit,
    onDragEnd: () -> Boolean?,
    onUndo: () -> Unit,
    onHint: () -> Unit,
    onAddTime: () -> Unit,
    onPause: () -> Unit,
    onResume: () -> Unit,
    onRestart: () -> Unit,
    onSettings: () -> Unit,
    onExitHome: () -> Unit,
    onNextLevel: () -> Unit,
    onReturnToLevels: () -> Unit,
    onWatchAdExtraTime: () -> Unit
) {
    val colors = LocalTilesColors.current
    val puzzle = state.puzzle ?: return
    val boardTheme = remember(prefs.selectedBoardTheme) { BoardThemes.byId(prefs.selectedBoardTheme) }
    var showRestartConfirm by remember { mutableStateOf(false) }

    Box(modifier = Modifier.fillMaxSize()) {
        ResponsiveScreenContainer(maxWidth = 600.dp) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .navigationBarsPadding()
                    .padding(vertical = 10.dp),
                verticalArrangement = Arrangement.SpaceBetween
            ) {
                // TOP HUD
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    IconButton(
                        onClick = onPause,
                        modifier = Modifier
                            .size(48.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(colors.surfaceContainer)
                            .border(1.dp, colors.outlineVariant, RoundedCornerShape(12.dp))
                    ) {
                        Icon(Icons.Rounded.Pause, contentDescription = "Pause", tint = colors.onSurface)
                    }

                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = "${puzzle.difficulty.displayName.uppercase()} · ${puzzle.gridSize}×${puzzle.gridSize}",
                            style = MaterialTheme.typography.labelSmall,
                            color = if (puzzle.isBoss) TilesColors.Warning else TilesColors.Secondary
                        )
                        Text(
                            text = if (state.mode.id == "daily") "Daily Challenge" else "Level ${puzzle.levelNumber}",
                            style = MaterialTheme.typography.titleLarge,
                            color = colors.onSurface
                        )
                    }

                    Row(
                        modifier = Modifier
                            .clip(RoundedCornerShape(12.dp))
                            .background(colors.surfaceContainer)
                            .border(1.dp, colors.outlineVariant, RoundedCornerShape(12.dp))
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Timer,
                            contentDescription = null,
                            tint = if (state.mode.hasTimer && state.remainingSeconds <= 15) TilesColors.Error else TilesColors.Warning,
                            modifier = Modifier.size(18.dp)
                        )
                        Text(
                            text = formatSeconds(if (state.mode.hasTimer) state.remainingSeconds else state.elapsedSeconds),
                            style = MonoTabularStyle.copy(fontSize = 14.sp),
                            color = colors.onSurface
                        )
                    }
                }

                // LIVE STATUS STRIP
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(colors.surfaceContainerLow)
                        .border(1.dp, colors.outlineVariant, RoundedCornerShape(12.dp))
                        .padding(horizontal = 14.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text("SCORE", style = MaterialTheme.typography.labelSmall, color = colors.onSurfaceVariant)
                        Text(state.score.toString(), style = MonoTabularStyle.copy(fontSize = 14.sp), color = colors.onSurface)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text("MISTAKES", style = MaterialTheme.typography.labelSmall, color = colors.onSurfaceVariant)
                        val mistakeText = if (state.maxMistakes >= 99) "${state.mistakes}" else "${state.mistakes} / ${state.maxMistakes}"
                        Text(
                            text = mistakeText,
                            style = MonoTabularStyle.copy(fontSize = 14.sp),
                            color = if (state.mistakes == 0) TilesColors.Success else TilesColors.Error
                        )
                    }
                    Box(
                        modifier = Modifier
                            .clip(CircleShape)
                            .background(TilesColors.Secondary)
                            .padding(horizontal = 10.dp, vertical = 3.dp)
                    ) {
                        Text(
                            text = "×${state.combo.coerceAtLeast(1)} COMBO",
                            style = MonoTabularStyle.copy(fontSize = 11.sp),
                            color = TilesColors.OnSecondary
                        )
                    }
                }

                // LIVE DRAG FEEDBACK PILL + BOARD
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    if (prefs.showAreaCounter) {
                        val statusText = when (val v = state.dragValidation) {
                            is DragValidation.Valid -> "Area ${v.area} / ${v.clue.targetArea} · Valid!"
                            is DragValidation.Incomplete -> if (v.targetArea != null) "Area ${v.currentArea} / ${v.targetArea}" else "Area: ${v.currentArea}"
                            is DragValidation.Invalid -> v.reason
                            null -> "Drag from any number to draw its rectangle"
                        }
                        val pillBorder = when (state.dragValidation) {
                            is DragValidation.Valid -> TilesColors.Success
                            is DragValidation.Invalid -> TilesColors.Error
                            is DragValidation.Incomplete -> TilesColors.Primary
                            null -> colors.outlineVariant
                        }
                        Row(
                            modifier = Modifier
                                .clip(CircleShape)
                                .background(colors.surfaceContainerHigh)
                                .border(1.dp, pillBorder, CircleShape)
                                .padding(horizontal = 14.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(Icons.Rounded.TouchApp, contentDescription = null, tint = TilesColors.Primary, modifier = Modifier.size(16.dp))
                            Text(
                                text = statusText,
                                style = MonoTabularStyle.copy(fontSize = 12.sp),
                                color = colors.onSurface
                            )
                        }
                    }

                    ShikakuBoard(
                        puzzle = puzzle,
                        placedRects = state.placedRects,
                        dragStart = state.dragStart,
                        dragEnd = state.dragEnd,
                        dragValidation = state.dragValidation,
                        invalidFlashBounds = state.invalidFlashBounds,
                        boardTheme = boardTheme,
                        hapticsEnabled = prefs.hapticsEnabled,
                        onDragStart = onDragStart,
                        onDragMove = onDragMove,
                        onDragEnd = onDragEnd
                    )

                    Text(
                        text = "Tap a locked rectangle to clear it",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.onSurfaceVariant
                    )
                }

                // BOTTOM POWER-UPS BAR
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    OutlinedButton(
                        onClick = onUndo,
                        enabled = state.placedRects.isNotEmpty(),
                        modifier = Modifier
                            .weight(1f)
                            .height(50.dp),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.AutoMirrored.Rounded.Undo, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Undo")
                    }

                    Button(
                        onClick = onHint,
                        enabled = state.mode.allowHints && prefs.hintsRemaining > 0,
                        modifier = Modifier
                            .weight(1f)
                            .height(50.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = TilesColors.Secondary,
                            contentColor = TilesColors.OnSecondary
                        )
                    ) {
                        Icon(Icons.Rounded.Lightbulb, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Hint (${prefs.hintsRemaining})")
                    }

                    OutlinedButton(
                        onClick = onAddTime,
                        enabled = state.mode.hasTimer && prefs.extraTimeRemaining > 0,
                        modifier = Modifier
                            .weight(1f)
                            .height(50.dp),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Rounded.MoreTime, contentDescription = null, tint = TilesColors.Warning, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("+30s")
                    }
                }
            }
        }

        // SCREEN 7: PAUSE MENU OVERLAY
        if (state.isPaused && !state.isCompleted && !state.isFailed) {
            PauseMenuOverlay(
                state = state,
                onResume = onResume,
                onRestart = {
                    if (prefs.confirmRestart) showRestartConfirm = true else onRestart()
                },
                onSettings = onSettings,
                onExitHome = onExitHome
            )
        }

        // SCREEN 8: LEVEL COMPLETED OVERLAY
        if (state.isCompleted) {
            LevelCompletedOverlay(
                state = state,
                onNextLevel = onNextLevel,
                onReplay = onRestart,
                onHome = onExitHome
            )
        }

        // SCREEN 9: TIME UP / LEVEL FAILED OVERLAY
        if (state.isFailed && !state.isCompleted) {
            TimeUpOverlay(
                state = state,
                onWatchAdPlus30 = onWatchAdExtraTime,
                onRetry = onRestart,
                onReturnToLevels = onReturnToLevels
            )
        }

        if (showRestartConfirm) {
            AlertDialog(
                onDismissRequest = { showRestartConfirm = false },
                title = { Text("Restart Level?") },
                text = { Text("Your current rectangles and combo will be cleared.") },
                confirmButton = {
                    TextButton(onClick = {
                        showRestartConfirm = false
                        onRestart()
                    }) { Text("Restart") }
                },
                dismissButton = {
                    TextButton(onClick = { showRestartConfirm = false }) { Text("Cancel") }
                }
            )
        }
    }
}

@Composable
fun PauseMenuOverlay(
    state: GameUiState,
    onResume: () -> Unit,
    onRestart: () -> Unit,
    onSettings: () -> Unit,
    onExitHome: () -> Unit
) {
    val colors = LocalTilesColors.current
    val totalCells = (state.puzzle?.gridSize ?: 1).let { it * it }
    val solvedCells = state.placedRects.sumOf { it.bounds.area }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.surface.copy(alpha = 0.92f))
            .clickable(enabled = false) {},
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 360.dp)
                .fillMaxWidth(0.88f)
                .clip(RoundedCornerShape(24.dp))
                .background(colors.surfaceContainer)
                .border(1.dp, colors.outlineVariant, RoundedCornerShape(24.dp))
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Text("Game Paused", style = MaterialTheme.typography.headlineMedium, color = colors.onSurface)
            Text(
                text = "Solved $solvedCells / $totalCells cells · Time ${formatSeconds(state.elapsedSeconds)}",
                style = MonoTabularStyle.copy(fontSize = 13.sp),
                color = colors.onSurfaceVariant
            )

            Button(
                onClick = onResume,
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = TilesColors.Primary, contentColor = TilesColors.OnPrimary)
            ) {
                Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Resume", fontWeight = FontWeight.Bold)
            }

            OutlinedButton(
                onClick = onRestart,
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(14.dp)
            ) {
                Icon(Icons.Rounded.Refresh, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Restart")
            }

            OutlinedButton(
                onClick = onSettings,
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(14.dp)
            ) {
                Icon(Icons.Rounded.Settings, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Settings")
            }

            TextButton(onClick = onExitHome, modifier = Modifier.fillMaxWidth().height(48.dp)) {
                Icon(Icons.Rounded.Home, contentDescription = null, tint = TilesColors.Error)
                Spacer(Modifier.width(8.dp))
                Text("Exit to Home", color = TilesColors.Error)
            }
        }
    }
}

@Composable
fun LevelCompletedOverlay(
    state: GameUiState,
    onNextLevel: () -> Unit,
    onReplay: () -> Unit,
    onHome: () -> Unit
) {
    val colors = LocalTilesColors.current
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.surface.copy(alpha = 0.94f)),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 380.dp)
                .fillMaxWidth(0.9f)
                .clip(RoundedCornerShape(24.dp))
                .background(colors.surfaceContainer)
                .border(1.dp, TilesColors.Success.copy(alpha = 0.6f), RoundedCornerShape(24.dp))
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Text(
                text = if (state.puzzle?.isBoss == true) "BOSS DEFEATED!" else "LEVEL COMPLETED!",
                style = MaterialTheme.typography.labelLarge,
                color = TilesColors.Success
            )
            StarRow(stars = state.earnedStars, starSize = 36.dp)

            if (state.isNewBestTime) {
                Box(
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(TilesColors.Warning.copy(alpha = 0.2f))
                        .padding(horizontal = 12.dp, vertical = 4.dp)
                ) {
                    Text("NEW BEST TIME!", style = MaterialTheme.typography.labelSmall, color = TilesColors.Warning)
                }
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(colors.surfaceContainerLow)
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                StatRow("Score", state.score.toString())
                StatRow("Time", formatSeconds(state.elapsedSeconds))
                StatRow("Mistakes", state.mistakes.toString())
                StatRow("Hints Used", state.hintsUsed.toString())
                StatRow("Coins Earned", "+${state.earnedCoins}")
            }

            Button(
                onClick = onNextLevel,
                modifier = Modifier.fillMaxWidth().height(52.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = TilesColors.Primary, contentColor = TilesColors.OnPrimary)
            ) {
                Text("Next Level", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            }

            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedButton(
                    onClick = onReplay,
                    modifier = Modifier.weight(1f).height(48.dp),
                    shape = RoundedCornerShape(12.dp)
                ) { Text("Replay") }
                OutlinedButton(
                    onClick = onHome,
                    modifier = Modifier.weight(1f).height(48.dp),
                    shape = RoundedCornerShape(12.dp)
                ) { Text("Home") }
            }
        }
    }
}

@Composable
fun TimeUpOverlay(
    state: GameUiState,
    onWatchAdPlus30: () -> Unit,
    onRetry: () -> Unit,
    onReturnToLevels: () -> Unit
) {
    val colors = LocalTilesColors.current
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.surface.copy(alpha = 0.94f)),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 380.dp)
                .fillMaxWidth(0.9f)
                .clip(RoundedCornerShape(24.dp))
                .background(colors.surfaceContainer)
                .border(1.dp, TilesColors.Error.copy(alpha = 0.6f), RoundedCornerShape(24.dp))
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Text(
                text = state.failReason.ifBlank { "Time Up!" },
                style = MaterialTheme.typography.headlineMedium,
                color = TilesColors.Error
            )
            Text(
                text = "Almost there! Every attempt sharpens your spatial intuition.",
                style = MaterialTheme.typography.bodyMedium,
                color = colors.onSurfaceVariant,
                textAlign = TextAlign.Center
            )

            if (state.previousBestScore > 0 || state.previousBestTime > 0) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(colors.surfaceContainerLow)
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    StatRow("Best Score", state.previousBestScore.toString())
                    if (state.previousBestTime > 0) {
                        StatRow("Best Time", formatSeconds(state.previousBestTime))
                    }
                }
            }

            if (state.mode.hasTimer && state.mistakes < state.maxMistakes) {
                Button(
                    onClick = onWatchAdPlus30,
                    modifier = Modifier.fillMaxWidth().height(50.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = TilesColors.Warning, contentColor = TilesColors.OnPrimary)
                ) {
                    Icon(Icons.Rounded.MoreTime, contentDescription = null)
                    Spacer(Modifier.width(8.dp))
                    Text("Watch Ad for +30s", fontWeight = FontWeight.Bold)
                }
            }

            Button(
                onClick = onRetry,
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = TilesColors.Primary, contentColor = TilesColors.OnPrimary)
            ) {
                Text("Retry", fontWeight = FontWeight.Bold)
            }

            TextButton(onClick = onReturnToLevels, modifier = Modifier.fillMaxWidth().height(48.dp)) {
                Text("Return to Levels", color = colors.onSurfaceVariant)
            }
        }
    }
}

@Composable
private fun StatRow(label: String, value: String) {
    val colors = LocalTilesColors.current
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = colors.onSurfaceVariant)
        Text(value, style = MonoTabularStyle.copy(fontSize = 14.sp), color = colors.onSurface)
    }
}
