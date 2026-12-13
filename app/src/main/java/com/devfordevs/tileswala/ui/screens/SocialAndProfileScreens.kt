package com.devfordevs.tileswala.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CloudUpload
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.MonetizationOn
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import com.devfordevs.tileswala.data.local.AchievementEntity
import com.devfordevs.tileswala.data.local.UserPreferences
import com.devfordevs.tileswala.data.remote.LeaderboardEntry
import com.devfordevs.tileswala.ui.components.BottomDock
import com.devfordevs.tileswala.ui.components.ResponsiveScreenContainer
import com.devfordevs.tileswala.ui.components.TilesTopBar
import com.devfordevs.tileswala.ui.components.formatSeconds
import com.devfordevs.tileswala.ui.theme.LocalTilesColors
import com.devfordevs.tileswala.ui.theme.MonoTabularStyle
import com.devfordevs.tileswala.ui.theme.TilesColors

@Composable
fun LeaderboardScreen(
    entries: List<LeaderboardEntry>,
    isLoading: Boolean,
    prefs: UserPreferences,
    bestScore: Int,
    totalStars: Int,
    onRefresh: () -> Unit,
    onNavigateTab: (String) -> Unit
) {
    val colors = LocalTilesColors.current
    var scopeFilter by remember { mutableStateOf("Global") }
    var periodFilter by remember { mutableStateOf("Weekly") }

    LaunchedEffect(Unit) { onRefresh() }

    val displayList = remember(entries, prefs.playerName, bestScore, totalStars) {
        if (entries.isNotEmpty()) entries
        else listOf(
            LeaderboardEntry(playerName = "AaravLogic", score = 18420, stars = 342),
            LeaderboardEntry(playerName = "NehaGrid", score = 15890, stars = 290),
            LeaderboardEntry(playerName = "ShikakuPro", score = 14200, stars = 255),
            LeaderboardEntry(playerName = prefs.playerName, score = bestScore, stars = totalStars)
        ).sortedByDescending { it.score }
    }

    Scaffold(
        containerColor = colors.surface,
        bottomBar = { BottomDock(currentRoute = "leaderboard", onNavigate = onNavigateTab) }
    ) { padding ->
        ResponsiveScreenContainer(modifier = Modifier.padding(padding)) {
            TilesTopBar(title = "Leaderboard", subtitle = "TilesWala rankings")

            Row(
                modifier = Modifier.fillMaxWidth().padding(bottom = 10.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf("Global", "Friends").forEach { f ->
                    FilterChipBox(f, scopeFilter == f, Modifier.weight(1f)) { scopeFilter = f }
                }
                listOf("Weekly", "Monthly").forEach { f ->
                    FilterChipBox(f, periodFilter == f, Modifier.weight(1f)) { periodFilter = f }
                }
            }

            if (isLoading) {
                Box(modifier = Modifier.fillMaxWidth().padding(16.dp), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = TilesColors.Primary, modifier = Modifier.size(28.dp))
                }
            }

            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                contentPadding = PaddingValues(bottom = 12.dp)
            ) {
                itemsIndexed(displayList) { index, item ->
                    val rank = index + 1
                    val isMe = item.playerName == prefs.playerName
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(if (isMe) TilesColors.Primary.copy(alpha = 0.16f) else colors.surfaceContainer)
                            .border(1.dp, if (isMe) TilesColors.Primary else colors.outlineVariant, RoundedCornerShape(14.dp))
                            .padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text(
                                text = "#$rank",
                                style = MonoTabularStyle.copy(fontSize = 15.sp),
                                color = if (rank <= 3) TilesColors.Warning else colors.onSurfaceVariant
                            )
                            Column {
                                Text(item.playerName, style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
                                Text("${item.stars} ★", style = MonoTabularStyle.copy(fontSize = 12.sp), color = TilesColors.Warning)
                            }
                        }
                        Text(
                            text = item.score.toString(),
                            style = MonoTabularStyle.copy(fontSize = 16.sp),
                            color = TilesColors.Secondary
                        )
                    }
                }
            }

            // Pinned Player Rank Bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 8.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(colors.surfaceContainerHigh)
                    .border(1.dp, TilesColors.Primary, RoundedCornerShape(14.dp))
                    .padding(14.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Your Best: ${prefs.playerName}", style = MaterialTheme.typography.labelLarge, color = colors.onSurface)
                Text("$bestScore pts · $totalStars ★", style = MonoTabularStyle.copy(fontSize = 13.sp), color = TilesColors.Primary)
            }
        }
    }
}

@Composable
private fun FilterChipBox(label: String, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val colors = LocalTilesColors.current
    Box(
        modifier = modifier
            .clip(RoundedCornerShape(10.dp))
            .background(if (selected) TilesColors.Primary else colors.surfaceContainer)
            .border(1.dp, if (selected) TilesColors.Primary else colors.outlineVariant, RoundedCornerShape(10.dp))
            .clickable(onClick = onClick)
            .padding(vertical = 8.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(label, style = MaterialTheme.typography.labelMedium, color = if (selected) TilesColors.OnPrimary else colors.onSurface)
    }
}

@Composable
fun AchievementsScreen(
    achievements: List<AchievementEntity>,
    onClaim: (String) -> Unit,
    onBack: () -> Unit
) {
    val colors = LocalTilesColors.current

    ResponsiveScreenContainer {
        TilesTopBar(
            title = "Achievements",
            subtitle = "${achievements.count { it.unlocked }} / ${achievements.size} unlocked",
            onBack = onBack
        )

        LazyColumn(
            verticalArrangement = Arrangement.spacedBy(12.dp),
            contentPadding = PaddingValues(bottom = 24.dp)
        ) {
            itemsIndexed(achievements) { _, item ->
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(colors.surfaceContainer)
                        .border(1.dp, if (item.unlocked) TilesColors.Success else colors.outlineVariant, RoundedCornerShape(16.dp))
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.category.uppercase(), style = MaterialTheme.typography.labelSmall, color = TilesColors.Secondary)
                            Text(item.title, style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
                            Text(item.description, style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
                        }
                        if (item.unlocked && !item.claimed) {
                            Button(
                                onClick = { onClaim(item.id) },
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = TilesColors.Success, contentColor = TilesColors.OnPrimary)
                            ) {
                                Text("+${item.rewardCoins}")
                            }
                        } else {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                Icon(Icons.Rounded.MonetizationOn, contentDescription = null, tint = TilesColors.Warning, modifier = Modifier.size(16.dp))
                                Text(
                                    text = if (item.claimed) "Claimed" else "${item.rewardCoins}",
                                    style = MonoTabularStyle.copy(fontSize = 12.sp),
                                    color = if (item.claimed) TilesColors.Success else colors.onSurfaceVariant
                                )
                            }
                        }
                    }

                    LinearProgressIndicator(
                        progress = { (item.progress.toFloat() / item.target.coerceAtLeast(1)).coerceIn(0f, 1f) },
                        modifier = Modifier.fillMaxWidth().height(6.dp).clip(CircleShape),
                        color = if (item.unlocked) TilesColors.Success else TilesColors.Primary,
                        trackColor = colors.surfaceContainerHigh
                    )
                    Text(
                        text = "${item.progress} / ${item.target}",
                        style = MonoTabularStyle.copy(fontSize = 11.sp),
                        color = colors.onSurfaceVariant
                    )
                }
            }
        }
    }
}

@Composable
fun ProfileScreen(
    prefs: UserPreferences,
    completedCount: Int,
    totalStars: Int,
    fastestSolve: Int,
    onAchievementsClick: () -> Unit,
    onBackupClick: () -> Unit,
    onSettingsClick: () -> Unit,
    onNavigateTab: (String) -> Unit
) {
    val colors = LocalTilesColors.current

    Scaffold(
        containerColor = colors.surface,
        bottomBar = { BottomDock(currentRoute = "profile", onNavigate = onNavigateTab) }
    ) { padding ->
        ResponsiveScreenContainer(modifier = Modifier.padding(padding)) {
            TilesTopBar(
                title = "Profile",
                trailing = {
                    IconButton(onClick = onSettingsClick) {
                        Icon(Icons.Rounded.Settings, contentDescription = "Settings", tint = colors.onSurface)
                    }
                }
            )

            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                // Identity Card
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(20.dp))
                        .background(colors.surfaceContainer)
                        .border(1.dp, colors.outlineVariant, RoundedCornerShape(20.dp))
                        .padding(18.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(64.dp)
                            .clip(CircleShape)
                            .background(TilesColors.Primary),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = prefs.playerName.take(1).uppercase(),
                            style = MaterialTheme.typography.headlineLarge,
                            color = TilesColors.OnPrimary
                        )
                    }
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(prefs.playerName, style = MaterialTheme.typography.titleLarge, color = colors.onSurface)
                        Text(
                            text = "ID: ${prefs.playerId.ifBlank { "TW-LOCAL" }}",
                            style = MonoTabularStyle.copy(fontSize = 12.sp),
                            color = colors.onSurfaceVariant
                        )
                        Box(
                            modifier = Modifier
                                .clip(CircleShape)
                                .background(if (prefs.isGuest) TilesColors.Warning.copy(alpha = 0.2f) else TilesColors.Success.copy(alpha = 0.2f))
                                .padding(horizontal = 10.dp, vertical = 2.dp)
                        ) {
                            Text(
                                text = if (prefs.isGuest) "Guest Account (Local)" else prefs.supabaseEmail.ifBlank { "Cloud Linked" },
                                style = MaterialTheme.typography.labelSmall,
                                color = if (prefs.isGuest) TilesColors.Warning else TilesColors.Success
                            )
                        }
                    }
                }

                // Stats Grid
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    ProfileStatCard("Levels", completedCount.toString(), Modifier.weight(1f))
                    ProfileStatCard("Stars", "$totalStars ★", Modifier.weight(1f))
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    ProfileStatCard("Playtime", formatSeconds(prefs.totalPlaytimeSeconds.toInt()), Modifier.weight(1f))
                    ProfileStatCard("Best Solve", if (fastestSolve > 0) formatSeconds(fastestSolve) else "--:--", Modifier.weight(1f))
                }

                OutlinedButton(
                    onClick = onAchievementsClick,
                    modifier = Modifier.fillMaxWidth().height(52.dp),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Icon(Icons.Rounded.EmojiEvents, contentDescription = null, tint = TilesColors.Warning)
                    Spacer(Modifier.width(8.dp))
                    Text("View Achievements")
                }

                Button(
                    onClick = onBackupClick,
                    modifier = Modifier.fillMaxWidth().height(52.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = TilesColors.Primary, contentColor = TilesColors.OnPrimary)
                ) {
                    Icon(Icons.Rounded.CloudUpload, contentDescription = null)
                    Spacer(Modifier.width(8.dp))
                    Text(if (prefs.isGuest) "Save & Backup Progress" else "Cloud Sync Status", fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
private fun ProfileStatCard(label: String, value: String, modifier: Modifier) {
    val colors = LocalTilesColors.current
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(colors.surfaceContainer)
            .border(1.dp, colors.outlineVariant, RoundedCornerShape(16.dp))
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        Text(label, style = MaterialTheme.typography.labelSmall, color = colors.onSurfaceVariant)
        Text(value, style = MonoTabularStyle.copy(fontSize = 20.sp), color = colors.onSurface)
    }
}
