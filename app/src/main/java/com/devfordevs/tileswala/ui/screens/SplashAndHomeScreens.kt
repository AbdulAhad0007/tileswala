package com.devfordevs.tileswala.ui.screens

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CalendarToday
import androidx.compose.material.icons.rounded.Extension
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.devfordevs.tileswala.data.local.UserPreferences
import com.devfordevs.tileswala.ui.components.BottomDock
import com.devfordevs.tileswala.ui.components.CoinPill
import com.devfordevs.tileswala.ui.components.ResponsiveScreenContainer
import com.devfordevs.tileswala.ui.theme.LocalTilesColors
import com.devfordevs.tileswala.ui.theme.MonoTabularStyle
import com.devfordevs.tileswala.ui.theme.TilesColors
import kotlinx.coroutines.delay

@Composable
fun SplashScreen(onFinished: () -> Unit) {
    val colors = LocalTilesColors.current
    val progress = remember { Animatable(0f) }
    val pulse by rememberInfiniteTransition(label = "emblem").animateFloat(
        initialValue = 0.96f,
        targetValue = 1.04f,
        animationSpec = infiniteRepeatable(tween(900, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "pulse"
    )

    LaunchedEffect(Unit) {
        progress.animateTo(1f, animationSpec = tween(1200, easing = FastOutSlowInEasing))
        delay(200)
        onFinished()
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.surface),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier.padding(32.dp)
        ) {
            // Geometric Tile Emblem
            Box(
                modifier = Modifier
                    .size(104.dp)
                    .scale(pulse)
                    .clip(RoundedCornerShape(24.dp))
                    .background(colors.surfaceContainer)
                    .border(1.5.dp, colors.outlineVariant, RoundedCornerShape(24.dp))
                    .padding(14.dp)
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(
                        modifier = Modifier.weight(1f),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .weight(1.4f)
                                .fillMaxSize()
                                .clip(RoundedCornerShape(8.dp))
                                .background(TilesColors.PastelTiles[0]),
                            contentAlignment = Alignment.Center
                        ) {
                            Text("6", fontWeight = FontWeight.Bold, color = TilesColors.TileInk)
                        }
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxSize()
                                .clip(RoundedCornerShape(8.dp))
                                .background(TilesColors.PastelTiles[1]),
                            contentAlignment = Alignment.Center
                        ) {
                            Text("2", fontWeight = FontWeight.Bold, color = TilesColors.TileInk)
                        }
                    }
                    Row(
                        modifier = Modifier.weight(1f),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxSize()
                                .clip(RoundedCornerShape(8.dp))
                                .background(TilesColors.PastelTiles[2]),
                            contentAlignment = Alignment.Center
                        ) {
                            Text("4", fontWeight = FontWeight.Bold, color = TilesColors.TileInk)
                        }
                        Box(
                            modifier = Modifier
                                .weight(1.4f)
                                .fillMaxSize()
                                .clip(RoundedCornerShape(8.dp))
                                .background(TilesColors.PastelTiles[3]),
                            contentAlignment = Alignment.Center
                        ) {
                            Text("3", fontWeight = FontWeight.Bold, color = TilesColors.TileInk)
                        }
                    }
                }
            }

            Spacer(Modifier.height(24.dp))

            Text(
                text = "TilesWala",
                style = MaterialTheme.typography.displayLarge,
                color = colors.onSurface
            )
            Spacer(Modifier.height(8.dp))
            Text(
                text = "Think Ahead. Draw Smart. Beat Every Level.",
                style = MaterialTheme.typography.bodyMedium,
                color = colors.onSurfaceVariant,
                textAlign = TextAlign.Center
            )

            Spacer(Modifier.height(36.dp))

            LinearProgressIndicator(
                progress = { progress.value },
                modifier = Modifier
                    .width(180.dp)
                    .height(6.dp)
                    .clip(CircleShape),
                color = TilesColors.Primary,
                trackColor = colors.surfaceContainerHigh
            )
        }
    }
}

@Composable
fun HomeScreen(
    prefs: UserPreferences,
    completedCount: Int,
    totalStars: Int,
    onPlayClick: () -> Unit,
    onContinueClick: () -> Unit,
    onDailyClick: () -> Unit,
    onModesClick: () -> Unit,
    onRewardsClick: () -> Unit,
    onThemesClick: () -> Unit,
    onSettingsClick: () -> Unit,
    onNavigateTab: (String) -> Unit
) {
    val colors = LocalTilesColors.current
    val masteryFraction = (completedCount / 12000f).coerceIn(0f, 1f)

    Scaffold(
        containerColor = colors.surface,
        bottomBar = { BottomDock(currentRoute = "home", onNavigate = onNavigateTab) }
    ) { padding ->
        ResponsiveScreenContainer(modifier = Modifier.padding(padding)) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                // Top Player & Economy Bar
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        modifier = Modifier
                            .clip(CircleShape)
                            .background(colors.surfaceContainer)
                            .border(1.dp, colors.outlineVariant, CircleShape)
                            .clickable { onNavigateTab("profile") }
                            .padding(start = 6.dp, end = 14.dp, top = 6.dp, bottom = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(32.dp)
                                .clip(CircleShape)
                                .background(TilesColors.Primary),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = prefs.playerName.take(1).uppercase(),
                                color = TilesColors.OnPrimary,
                                fontWeight = FontWeight.Bold
                            )
                        }
                        Column {
                            Text(
                                text = prefs.playerName,
                                style = MaterialTheme.typography.labelLarge,
                                color = colors.onSurface
                            )
                            Text(
                                text = if (prefs.isGuest) "Guest · Local" else "Synced",
                                style = MaterialTheme.typography.labelSmall,
                                color = colors.onSurfaceVariant
                            )
                        }
                    }

                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        // Streak Pill
                        Row(
                            modifier = Modifier
                                .clip(CircleShape)
                                .background(colors.surfaceContainer)
                                .border(1.dp, colors.outlineVariant, CircleShape)
                                .clickable(onClick = onRewardsClick)
                                .padding(horizontal = 10.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.LocalFireDepartment,
                                contentDescription = "Streak",
                                tint = TilesColors.Error,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = "${prefs.currentStreak}d",
                                style = MonoTabularStyle.copy(fontSize = 13.sp),
                                color = colors.onSurface
                            )
                        }

                        CoinPill(coins = prefs.coins, onClick = onRewardsClick)

                        IconButton(
                            onClick = onSettingsClick,
                            modifier = Modifier
                                .size(48.dp)
                                .clip(CircleShape)
                                .background(colors.surfaceContainer)
                                .border(1.dp, colors.outlineVariant, CircleShape)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Settings,
                                contentDescription = "Settings",
                                tint = colors.onSurface
                            )
                        }
                    }
                }

                // Hero PLAY CTA Card
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(20.dp))
                        .background(colors.surfaceContainer)
                        .border(1.dp, colors.outlineVariant, RoundedCornerShape(20.dp))
                        .padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(
                        text = "SHIKAKU LOGIC ARCADE",
                        style = MaterialTheme.typography.labelSmall,
                        color = TilesColors.Secondary
                    )
                    Text(
                        text = "Draw Rectangles.\nMaster Every Grid.",
                        style = MaterialTheme.typography.headlineLarge,
                        color = colors.onSurface
                    )
                    Button(
                        onClick = onPlayClick,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(54.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = TilesColors.Primary,
                            contentColor = TilesColors.OnPrimary
                        )
                    ) {
                        Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                        Text("PLAY", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    }
                }

                // Continue Playing Card
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(colors.surfaceContainerHigh)
                        .border(1.dp, colors.outlineVariant, RoundedCornerShape(16.dp))
                        .clickable(onClick = onContinueClick)
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = "CONTINUE PLAYING",
                            style = MaterialTheme.typography.labelSmall,
                            color = TilesColors.Primary
                        )
                        Text(
                            text = "${prefs.lastDifficulty.lowercase().replaceFirstChar { it.uppercase() }} · ${prefs.lastGridSize}×${prefs.lastGridSize}",
                            style = MaterialTheme.typography.titleMedium,
                            color = colors.onSurface
                        )
                        Text(
                            text = "Level ${prefs.lastLevelNumber}",
                            style = MonoTabularStyle.copy(fontSize = 13.sp),
                            color = colors.onSurfaceVariant
                        )
                    }
                    Box(
                        modifier = Modifier
                            .size(48.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(TilesColors.Primary),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.PlayArrow,
                            contentDescription = "Resume",
                            tint = TilesColors.OnPrimary
                        )
                    }
                }

                // Daily Challenge + Game Modes Grid
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(16.dp))
                            .background(colors.surfaceContainer)
                            .border(1.dp, colors.outlineVariant, RoundedCornerShape(16.dp))
                            .clickable(onClick = onDailyClick)
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.CalendarToday,
                            contentDescription = null,
                            tint = TilesColors.Warning
                        )
                        Text("Daily Challenge", style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
                        Text("Today's seeded puzzle", style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
                    }

                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(16.dp))
                            .background(colors.surfaceContainer)
                            .border(1.dp, colors.outlineVariant, RoundedCornerShape(16.dp))
                            .clickable(onClick = onModesClick)
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Extension,
                            contentDescription = null,
                            tint = TilesColors.Secondary
                        )
                        Text("Game Modes", style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
                        Text("7 arcade modes", style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
                    }
                }

                // Total Mastery Progress Bar + Themes Shortcut
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(colors.surfaceContainer)
                        .border(1.dp, colors.outlineVariant, RoundedCornerShape(16.dp))
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Total Mastery", style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Icon(Icons.Rounded.Star, contentDescription = null, tint = TilesColors.Warning, modifier = Modifier.size(16.dp))
                            Text(
                                text = "$totalStars ★ · $completedCount / 12,000",
                                style = MonoTabularStyle.copy(fontSize = 12.sp),
                                color = colors.onSurfaceVariant
                            )
                        }
                    }
                    LinearProgressIndicator(
                        progress = { masteryFraction.coerceAtLeast(0.01f) },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(8.dp)
                            .clip(CircleShape),
                        color = TilesColors.Success,
                        trackColor = colors.surfaceContainerHigh
                    )
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(colors.surfaceContainerLow)
                        .border(1.dp, colors.outlineVariant, RoundedCornerShape(16.dp))
                        .clickable(onClick = onThemesClick)
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Icon(Icons.Rounded.Palette, contentDescription = null, tint = TilesColors.Primary)
                        Column {
                            Text("Board Themes", style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
                            Text("7 pastel & dark themes", style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
                        }
                    }
                    Text("Customize", style = MaterialTheme.typography.labelLarge, color = TilesColors.Primary)
                }
            }
        }
    }
}
