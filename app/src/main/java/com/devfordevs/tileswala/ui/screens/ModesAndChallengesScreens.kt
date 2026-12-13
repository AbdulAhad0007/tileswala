package com.devfordevs.tileswala.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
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
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.CalendarToday
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.devfordevs.tileswala.data.local.DailyCompletionEntity
import com.devfordevs.tileswala.engine.Difficulty
import com.devfordevs.tileswala.engine.GameMode
import com.devfordevs.tileswala.engine.ShikakuEngine
import com.devfordevs.tileswala.ui.components.BottomDock
import com.devfordevs.tileswala.ui.components.ResponsiveScreenContainer
import com.devfordevs.tileswala.ui.components.TilesTopBar
import com.devfordevs.tileswala.ui.theme.LocalTilesColors
import com.devfordevs.tileswala.ui.theme.MonoTabularStyle
import com.devfordevs.tileswala.ui.theme.TilesColors
import kotlinx.coroutines.delay
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.YearMonth

@Composable
fun DailyChallengeScreen(
    completions: List<DailyCompletionEntity>,
    currentStreak: Int,
    onStartDaily: () -> Unit,
    onBack: () -> Unit
) {
    val colors = LocalTilesColors.current
    val today = remember { LocalDate.now() }
    val dailyPuzzle = remember(today) { ShikakuEngine.generateDailyPuzzle(today) }
    val completedDates = remember(completions) { completions.map { it.dateIso }.toSet() }
    val todayDone = today.toString() in completedDates

    var countdown by remember { mutableStateOf("00:00:00") }
    LaunchedEffect(Unit) {
        while (true) {
            val now = LocalDateTime.now()
            val midnight = now.toLocalDate().plusDays(1).atStartOfDay()
            val dur = Duration.between(now, midnight)
            val h = dur.toHours()
            val m = dur.toMinutes() % 60
            val s = dur.seconds % 60
            countdown = "%02d:%02d:%02d".format(h, m, s)
            delay(1000L)
        }
    }

    ResponsiveScreenContainer {
        TilesTopBar(
            title = "Daily Challenge",
            subtitle = "Next puzzle in $countdown",
            onBack = onBack
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Today's Puzzle Card
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(20.dp))
                    .background(colors.surfaceContainer)
                    .border(1.dp, colors.outlineVariant, RoundedCornerShape(20.dp))
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Rounded.CalendarToday, contentDescription = null, tint = TilesColors.Warning)
                        Text(today.toString(), style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
                    }
                    if (todayDone) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = TilesColors.Success, modifier = Modifier.size(18.dp))
                            Text("Solved", style = MaterialTheme.typography.labelMedium, color = TilesColors.Success)
                        }
                    }
                }
                Text(
                    text = "${dailyPuzzle.difficulty.displayName} · ${dailyPuzzle.gridSize}×${dailyPuzzle.gridSize} Grid",
                    style = MaterialTheme.typography.headlineMedium,
                    color = colors.onSurface
                )
                Button(
                    onClick = onStartDaily,
                    modifier = Modifier.fillMaxWidth().height(50.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = TilesColors.Primary, contentColor = TilesColors.OnPrimary)
                ) {
                    Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                    Spacer(Modifier.width(8.dp))
                    Text(if (todayDone) "Replay Today's Puzzle" else "Play Today's Puzzle", fontWeight = FontWeight.Bold)
                }
            }

            // Monthly Calendar
            val ym = YearMonth.from(today)
            val daysInMonth = ym.lengthOfMonth()
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(colors.surfaceContainer)
                    .border(1.dp, colors.outlineVariant, RoundedCornerShape(18.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("${ym.month.name.lowercase().replaceFirstChar { it.uppercase() }} ${ym.year}", style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
                val rows = (1..daysInMonth).chunked(7)
                rows.forEach { week ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        week.forEach { day ->
                            val dateStr = ym.atDay(day).toString()
                            val solved = dateStr in completedDates
                            val isToday = day == today.dayOfMonth
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .aspectRatio(1f)
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(
                                        when {
                                            solved -> TilesColors.Success
                                            isToday -> TilesColors.Primary.copy(alpha = 0.25f)
                                            else -> colors.surfaceContainerLow
                                        }
                                    )
                                    .border(
                                        1.dp,
                                        if (isToday) TilesColors.Primary else colors.outlineVariant,
                                        RoundedCornerShape(8.dp)
                                    ),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = day.toString(),
                                    style = MonoTabularStyle.copy(fontSize = 12.sp),
                                    color = if (solved) TilesColors.OnPrimary else colors.onSurface
                                )
                            }
                        }
                        repeat(7 - week.size) { Spacer(Modifier.weight(1f)) }
                    }
                }
            }

            // Streak Chest Milestone
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(colors.surfaceContainerLow)
                    .border(1.dp, colors.outlineVariant, RoundedCornerShape(18.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Streak Chest Milestone", style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
                    Text("$currentStreak / 7 days", style = MonoTabularStyle.copy(fontSize = 13.sp), color = TilesColors.Warning)
                }
                LinearProgressIndicator(
                    progress = { (currentStreak / 7f).coerceIn(0f, 1f) },
                    modifier = Modifier.fillMaxWidth().height(8.dp).clip(CircleShape),
                    color = TilesColors.Warning,
                    trackColor = colors.surfaceContainerHigh
                )
            }
        }
    }
}

@Composable
fun GameModesScreen(
    onSelectMode: (GameMode) -> Unit,
    onNavigateTab: (String) -> Unit
) {
    val colors = LocalTilesColors.current

    Scaffold(
        containerColor = colors.surface,
        bottomBar = { BottomDock(currentRoute = "game_modes", onNavigate = onNavigateTab) }
    ) { padding ->
        ResponsiveScreenContainer(modifier = Modifier.padding(padding)) {
            TilesTopBar(title = "Game Modes", subtitle = "Choose your challenge style")

            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                GameMode.entries.forEach { mode ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(colors.surfaceContainer)
                            .border(1.dp, colors.outlineVariant, RoundedCornerShape(16.dp))
                            .clickable { onSelectMode(mode) }
                            .padding(16.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(mode.title, style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
                            Text(mode.description, style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
                        }
                        Spacer(Modifier.width(12.dp))
                        Box(
                            modifier = Modifier
                                .size(44.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(TilesColors.Primary.copy(alpha = 0.16f)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Rounded.PlayArrow, contentDescription = "Play", tint = TilesColors.Primary)
                        }
                    }
                }
                Spacer(Modifier.height(12.dp))
            }
        }
    }
}

@Composable
fun BossLevelScreen(
    difficulty: Difficulty,
    gridSize: Int,
    levelNumber: Int,
    onStartBoss: () -> Unit,
    onBack: () -> Unit
) {
    val colors = LocalTilesColors.current
    val parTime = remember(difficulty, gridSize) {
        ShikakuEngine.getParTimeSeconds(gridSize, difficulty, isBoss = true, mode = GameMode.BOSS)
    }

    ResponsiveScreenContainer {
        TilesTopBar(
            title = "Boss Milestone",
            subtitle = "${difficulty.displayName} · ${gridSize}×${gridSize} · Level $levelNumber",
            onBack = onBack
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(20.dp))
                    .background(colors.surfaceContainer)
                    .border(1.5.dp, TilesColors.Warning, RoundedCornerShape(20.dp))
                    .padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Icon(Icons.Rounded.Bolt, contentDescription = null, tint = TilesColors.Warning, modifier = Modifier.size(28.dp))
                    Text("Strict Boss Rules", style = MaterialTheme.typography.headlineMedium, color = colors.onSurface)
                }

                BossRuleRow(Icons.Rounded.Timer, "Time Limit", "${parTime}s strict countdown")
                BossRuleRow(Icons.Rounded.Shield, "Max Mistakes", "1 mistake ends the challenge")
                BossRuleRow(Icons.Rounded.Bolt, "No Hints", "Pure deduction — hints disabled")

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(TilesColors.Warning.copy(alpha = 0.15f))
                        .padding(14.dp)
                ) {
                    Text("Victory Rewards", style = MaterialTheme.typography.labelLarge, color = TilesColors.Warning)
                    Text("+120 Coins · Boss Milestone Badge · 3★ Mastery", style = MaterialTheme.typography.bodySmall, color = colors.onSurface)
                }

                Button(
                    onClick = onStartBoss,
                    modifier = Modifier.fillMaxWidth().height(54.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = TilesColors.Warning, contentColor = TilesColors.OnPrimary)
                ) {
                    Text("Start Boss Challenge", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
private fun BossRuleRow(icon: androidx.compose.ui.graphics.vector.ImageVector, title: String, desc: String) {
    val colors = LocalTilesColors.current
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Icon(icon, contentDescription = null, tint = TilesColors.Secondary, modifier = Modifier.size(20.dp))
        Column {
            Text(title, style = MaterialTheme.typography.labelLarge, color = colors.onSurface)
            Text(desc, style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
        }
    }
}
