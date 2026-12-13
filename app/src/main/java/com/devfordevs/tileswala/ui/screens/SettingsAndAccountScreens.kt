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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.CloudDone
import androidx.compose.material.icons.rounded.CloudDownload
import androidx.compose.material.icons.rounded.CloudUpload
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.devfordevs.tileswala.BuildConfig
import com.devfordevs.tileswala.data.local.AppThemeMode
import com.devfordevs.tileswala.data.local.RewardHistoryEntity
import com.devfordevs.tileswala.data.local.UserPreferences
import com.devfordevs.tileswala.ui.components.CoinPill
import com.devfordevs.tileswala.ui.components.MiniBoardPreview
import com.devfordevs.tileswala.ui.components.ResponsiveScreenContainer
import com.devfordevs.tileswala.ui.components.TilesTopBar
import com.devfordevs.tileswala.ui.theme.BoardThemes
import com.devfordevs.tileswala.ui.theme.LocalTilesColors
import com.devfordevs.tileswala.ui.theme.MonoTabularStyle
import com.devfordevs.tileswala.ui.theme.TilesColors
import com.devfordevs.tileswala.ui.viewmodel.AuthUiState
import com.devfordevs.tileswala.ui.viewmodel.CloudSyncUiState
import java.time.LocalDate

@Composable
fun SettingsScreen(
    prefs: UserPreferences,
    onToggleAreaCounter: (Boolean) -> Unit,
    onToggleHaptics: (Boolean) -> Unit,
    onToggleConfirmRestart: (Boolean) -> Unit,
    onToggleMusic: (Boolean) -> Unit,
    onToggleSfx: (Boolean) -> Unit,
    onThemeModeChange: (AppThemeMode) -> Unit,
    onOpenThemes: () -> Unit,
    onOpenAccount: () -> Unit,
    onOpenCloudSync: () -> Unit,
    onSignOut: () -> Unit,
    onBack: () -> Unit
) {
    val colors = LocalTilesColors.current

    ResponsiveScreenContainer {
        TilesTopBar(title = "Settings", onBack = onBack)

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            SectionHeader("Gameplay")
            ToggleRow("Live Area Counter", "Show Area X / Target while dragging", prefs.showAreaCounter, onToggleAreaCounter)
            ToggleRow("Haptic Feedback", "Vibrate on cell entry, lock & error", prefs.hapticsEnabled, onToggleHaptics)
            ToggleRow("Confirm Restart", "Ask before clearing board", prefs.confirmRestart, onToggleConfirmRestart)

            SectionHeader("Audio")
            ToggleRow("Background Music", "Ambient synth pulse", prefs.musicEnabled, onToggleMusic)
            ToggleRow("Sound Effects", "Tile lock & victory chimes", prefs.sfxEnabled, onToggleSfx)

            SectionHeader("Appearance")
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                AppThemeMode.entries.forEach { mode ->
                    val selected = prefs.themeMode == mode
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (selected) TilesColors.Primary else colors.surfaceContainer)
                            .border(1.dp, if (selected) TilesColors.Primary else colors.outlineVariant, RoundedCornerShape(12.dp))
                            .clickable { onThemeModeChange(mode) }
                            .padding(vertical = 12.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = mode.label,
                            style = MaterialTheme.typography.labelLarge,
                            color = if (selected) TilesColors.OnPrimary else colors.onSurface
                        )
                    }
                }
            }

            OutlinedButton(
                onClick = onOpenThemes,
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text("Board Theme: ${BoardThemes.byId(prefs.selectedBoardTheme).name}")
            }

            SectionHeader("Account & Cloud Save")
            OutlinedButton(
                onClick = if (prefs.isGuest) onOpenAccount else onOpenCloudSync,
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text(if (prefs.isGuest) "Save My Progress (Optional Login)" else "Cloud Sync (${prefs.supabaseEmail})")
            }
            if (!prefs.isGuest) {
                TextButton(onClick = onSignOut, modifier = Modifier.fillMaxWidth()) {
                    Text("Sign Out", color = TilesColors.Error)
                }
            }

            SectionHeader("Other")
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(colors.surfaceContainer)
                    .border(1.dp, colors.outlineVariant, RoundedCornerShape(14.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text("Language: ${prefs.language}", style = MaterialTheme.typography.bodyMedium, color = colors.onSurface)
                Text("Package: ${BuildConfig.APPLICATION_ID} · Game ID: ${BuildConfig.GAME_ID}", style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
                Text("Version ${BuildConfig.VERSION_NAME}", style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
            }
            Spacer(Modifier.height(20.dp))
        }
    }
}

@Composable
private fun SectionHeader(title: String) {
    Text(
        text = title.uppercase(),
        style = MaterialTheme.typography.labelSmall,
        color = TilesColors.Secondary,
        modifier = Modifier.padding(top = 6.dp)
    )
}

@Composable
private fun ToggleRow(title: String, subtitle: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    val colors = LocalTilesColors.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(colors.surfaceContainer)
            .border(1.dp, colors.outlineVariant, RoundedCornerShape(14.dp))
            .padding(horizontal = 14.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
        }
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}

@Composable
fun SaveProgressLoginScreen(
    authState: AuthUiState,
    onSignIn: (String, String) -> Unit,
    onSignUp: (String, String) -> Unit,
    onResetPassword: (String) -> Unit,
    onContinueGuest: () -> Unit,
    onBack: () -> Unit
) {
    val colors = LocalTilesColors.current
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var isRegisterMode by remember { mutableStateOf(false) }

    ResponsiveScreenContainer {
        TilesTopBar(title = "Save My Progress", onBack = onBack)

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Text(
                text = "Your progress is currently saved on this device. Link an optional account to back up your stars, coins, and streaks.",
                style = MaterialTheme.typography.bodyMedium,
                color = colors.onSurfaceVariant
            )

            OutlinedTextField(
                value = email,
                onValueChange = { email = it },
                label = { Text("Email") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = password,
                onValueChange = { password = it },
                label = { Text("Password") },
                singleLine = true,
                visualTransformation = PasswordVisualTransformation(),
                modifier = Modifier.fillMaxWidth()
            )

            if (!authState.errorMessage.isNullOrBlank()) {
                Text(authState.errorMessage, style = MaterialTheme.typography.bodySmall, color = TilesColors.Error)
            }
            if (!authState.infoMessage.isNullOrBlank()) {
                Text(authState.infoMessage, style = MaterialTheme.typography.bodySmall, color = TilesColors.Success)
            }

            Button(
                onClick = { if (isRegisterMode) onSignUp(email, password) else onSignIn(email, password) },
                enabled = !authState.isLoading && email.isNotBlank() && password.length >= 6,
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = TilesColors.Primary, contentColor = TilesColors.OnPrimary)
            ) {
                if (authState.isLoading) {
                    CircularProgressIndicator(modifier = Modifier.size(20.dp), color = TilesColors.OnPrimary)
                } else {
                    Text(if (isRegisterMode) "Create Account" else "Sign In", fontWeight = FontWeight.Bold)
                }
            }

            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                TextButton(onClick = { isRegisterMode = !isRegisterMode }) {
                    Text(if (isRegisterMode) "Already have an account? Sign In" else "New here? Register")
                }
                TextButton(onClick = { if (email.isNotBlank()) onResetPassword(email) }) {
                    Text("Forgot Password?")
                }
            }

            OutlinedButton(
                onClick = onContinueGuest,
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text("Continue as Guest")
            }
        }
    }
}

@Composable
fun CloudSyncScreen(
    syncState: CloudSyncUiState,
    onRefresh: () -> Unit,
    onUploadLocal: () -> Unit,
    onUseCloud: () -> Unit,
    onBack: () -> Unit
) {
    val colors = LocalTilesColors.current

    LaunchedEffect(Unit) { onRefresh() }

    ResponsiveScreenContainer {
        TilesTopBar(title = "Cloud Sync", subtitle = "Scoped to game_id: ${BuildConfig.GAME_ID}", onBack = onBack)

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            if (syncState.isLoading) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CircularProgressIndicator(modifier = Modifier.size(20.dp), color = TilesColors.Primary)
                    Text("Checking Supabase...", style = MaterialTheme.typography.bodyMedium, color = colors.onSurfaceVariant)
                }
            }

            syncState.localSnapshot?.let { local ->
                SyncSnapshotCard(
                    title = "This Device (Local)",
                    levels = local.levelsCompleted,
                    stars = local.totalStars,
                    coins = local.coins,
                    streak = local.currentStreak
                )
            }

            val cloud = syncState.cloudSnapshot
            if (cloud != null) {
                SyncSnapshotCard(
                    title = "Cloud Backup (Supabase)",
                    levels = cloud.levelsCompleted,
                    stars = cloud.totalStars,
                    coins = cloud.coins,
                    streak = cloud.currentStreak
                )
            } else {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(colors.surfaceContainer)
                        .border(1.dp, colors.outlineVariant, RoundedCornerShape(16.dp))
                        .padding(16.dp)
                ) {
                    Text(
                        text = syncState.errorMessage ?: syncState.statusMessage ?: "No cloud save found yet.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = colors.onSurfaceVariant
                    )
                }
            }

            if (!syncState.statusMessage.isNullOrBlank()) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Rounded.CloudDone, contentDescription = null, tint = TilesColors.Success)
                    Text(syncState.statusMessage, style = MaterialTheme.typography.bodySmall, color = TilesColors.Success)
                }
            }

            Button(
                onClick = onUploadLocal,
                enabled = !syncState.isLoading,
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = TilesColors.Primary, contentColor = TilesColors.OnPrimary)
            ) {
                Icon(Icons.Rounded.CloudUpload, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Keep Local & Upload", fontWeight = FontWeight.Bold)
            }

            if (cloud != null) {
                OutlinedButton(
                    onClick = onUseCloud,
                    enabled = !syncState.isLoading,
                    modifier = Modifier.fillMaxWidth().height(50.dp),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Icon(Icons.Rounded.CloudDownload, contentDescription = null)
                    Spacer(Modifier.width(8.dp))
                    Text("Use Cloud Save")
                }
            }
        }
    }
}

@Composable
private fun SyncSnapshotCard(title: String, levels: Int, stars: Int, coins: Int, streak: Int) {
    val colors = LocalTilesColors.current
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(colors.surfaceContainer)
            .border(1.dp, colors.outlineVariant, RoundedCornerShape(16.dp))
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        Text(title, style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
        Text(
            text = "$levels levels · $stars ★ · $coins coins · ${streak}d streak",
            style = MonoTabularStyle.copy(fontSize = 13.sp),
            color = colors.onSurfaceVariant
        )
    }
}

@Composable
fun RewardsCoinsScreen(
    prefs: UserPreferences,
    history: List<RewardHistoryEntity>,
    onClaimDaily: () -> Unit,
    onBuyPowerUp: (String, Int) -> Unit,
    onOpenThemes: () -> Unit,
    onBack: () -> Unit
) {
    val colors = LocalTilesColors.current
    val claimedToday = prefs.lastStreakClaimDate == LocalDate.now().toString()
    val rewards = listOf(25, 35, 50, 65, 80, 100, 200)

    ResponsiveScreenContainer {
        TilesTopBar(
            title = "Rewards & Coins",
            onBack = onBack,
            trailing = { CoinPill(coins = prefs.coins) }
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // 7-Day Login Track
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(colors.surfaceContainer)
                    .border(1.dp, colors.outlineVariant, RoundedCornerShape(18.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("7-Day Daily Streak Track", style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    rewards.forEachIndexed { idx, amt ->
                        val day = idx + 1
                        val passed = day < prefs.streakDayIndex || (day == prefs.streakDayIndex && claimedToday)
                        val isCurrent = day == prefs.streakDayIndex && !claimedToday
                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(10.dp))
                                .background(
                                    when {
                                        passed -> TilesColors.Success.copy(alpha = 0.2f)
                                        isCurrent -> TilesColors.Primary.copy(alpha = 0.25f)
                                        else -> colors.surfaceContainerLow
                                    }
                                )
                                .border(
                                    1.dp,
                                    if (isCurrent) TilesColors.Primary else colors.outlineVariant,
                                    RoundedCornerShape(10.dp)
                                )
                                .padding(vertical = 8.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text("D$day", style = MaterialTheme.typography.labelSmall, color = colors.onSurfaceVariant)
                            Text("+$amt", style = MonoTabularStyle.copy(fontSize = 11.sp), color = TilesColors.Warning)
                        }
                    }
                }
                Button(
                    onClick = onClaimDaily,
                    enabled = !claimedToday,
                    modifier = Modifier.fillMaxWidth().height(48.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = TilesColors.Primary, contentColor = TilesColors.OnPrimary)
                ) {
                    Text(if (claimedToday) "Claimed Today" else "Claim Day ${prefs.streakDayIndex} Reward", fontWeight = FontWeight.Bold)
                }
            }

            // Non-pay-to-win Power-Up & Theme Shop
            Text("POWER-UP SHOP", style = MaterialTheme.typography.labelSmall, color = TilesColors.Secondary)
            ShopItemRow("3× Hint Pack", "Currently owned: ${prefs.hintsRemaining}", 60) { onBuyPowerUp("hint", 60) }
            ShopItemRow("2× +30s Time Boost", "Currently owned: ${prefs.extraTimeRemaining}", 50) { onBuyPowerUp("time", 50) }

            OutlinedButton(
                onClick = onOpenThemes,
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text("Browse Board Themes Shop")
            }

            if (history.isNotEmpty()) {
                Text("RECENT ACTIVITY", style = MaterialTheme.typography.labelSmall, color = TilesColors.Secondary)
                history.take(10).forEach { entry ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(colors.surfaceContainerLow)
                            .padding(horizontal = 14.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(entry.title, style = MaterialTheme.typography.bodySmall, color = colors.onSurface)
                        Text(
                            text = if (entry.amount >= 0) "+${entry.amount}" else "${entry.amount}",
                            style = MonoTabularStyle.copy(fontSize = 12.sp),
                            color = if (entry.amount >= 0) TilesColors.Success else TilesColors.Error
                        )
                    }
                }
            }
            Spacer(Modifier.height(16.dp))
        }
    }
}

@Composable
private fun ShopItemRow(title: String, subtitle: String, cost: Int, onBuy: () -> Unit) {
    val colors = LocalTilesColors.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(colors.surfaceContainer)
            .border(1.dp, colors.outlineVariant, RoundedCornerShape(14.dp))
            .padding(14.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column {
            Text(title, style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
        }
        Button(
            onClick = onBuy,
            shape = RoundedCornerShape(10.dp),
            colors = ButtonDefaults.buttonColors(containerColor = TilesColors.Secondary, contentColor = TilesColors.OnSecondary)
        ) {
            Text("$cost")
        }
    }
}

@Composable
fun ThemesScreen(
    prefs: UserPreferences,
    onSelectTheme: (String, Int) -> Unit,
    onBack: () -> Unit
) {
    val colors = LocalTilesColors.current

    ResponsiveScreenContainer {
        TilesTopBar(
            title = "Board Themes",
            subtitle = "7 tactile palettes",
            onBack = onBack,
            trailing = { CoinPill(coins = prefs.coins) }
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            BoardThemes.all.forEach { theme ->
                val isUnlocked = theme.id in prefs.unlockedThemes || theme.costCoins == 0
                val isSelected = prefs.selectedBoardTheme == theme.id
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(colors.surfaceContainer)
                        .border(
                            width = if (isSelected) 2.dp else 1.dp,
                            color = if (isSelected) TilesColors.Primary else colors.outlineVariant,
                            shape = RoundedCornerShape(16.dp)
                        )
                        .clickable { onSelectTheme(theme.id, theme.costCoins) }
                        .padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    MiniBoardPreview(gridCount = 3, tileColors = theme.tileColors, modifier = Modifier.size(60.dp))
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(theme.name, style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
                        Text(theme.subtitle, style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
                    }
                    when {
                        isSelected -> Icon(Icons.Rounded.CheckCircle, contentDescription = "Active", tint = TilesColors.Primary)
                        isUnlocked -> Text("Equip", style = MaterialTheme.typography.labelLarge, color = TilesColors.Secondary)
                        else -> Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Icon(Icons.Rounded.Lock, contentDescription = null, tint = TilesColors.Warning, modifier = Modifier.size(16.dp))
                            Text("${theme.costCoins}", style = MonoTabularStyle.copy(fontSize = 13.sp), color = TilesColors.Warning)
                        }
                    }
                }
            }
            Spacer(Modifier.height(16.dp))
        }
    }
}
