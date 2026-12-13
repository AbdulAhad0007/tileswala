package com.devfordevs.tileswala.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import java.util.UUID

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "tileswala_prefs")

enum class AppThemeMode(val id: String, val label: String) {
    DARK("dark", "Dark"),
    LIGHT("light", "Light"),
    SYSTEM("system", "System")
}

data class UserPreferences(
    val playerId: String = "",
    val playerName: String = "Guest Solver",
    val isGuest: Boolean = true,
    val coins: Int = 250,
    val hintsRemaining: Int = 5,
    val extraTimeRemaining: Int = 3,
    val currentStreak: Int = 1,
    val lastStreakClaimDate: String = "",
    val streakDayIndex: Int = 1,
    val totalPlaytimeSeconds: Long = 0L,
    val lastDifficulty: String = "MEDIUM",
    val lastGridSize: Int = 6,
    val lastLevelNumber: Int = 1,
    val selectedBoardTheme: String = "classic",
    val unlockedThemes: Set<String> = setOf("classic"),
    val themeMode: AppThemeMode = AppThemeMode.DARK,
    val showAreaCounter: Boolean = true,
    val hapticsEnabled: Boolean = true,
    val confirmRestart: Boolean = true,
    val musicEnabled: Boolean = false,
    val sfxEnabled: Boolean = true,
    val language: String = "English",
    val supabaseUserId: String = "",
    val supabaseEmail: String = "",
    val supabaseAccessToken: String = "",
    val lastCloudSyncAt: Long = 0L
)

class PreferencesRepository(private val context: Context) {

    private object Keys {
        val PLAYER_ID = stringPreferencesKey("player_id")
        val PLAYER_NAME = stringPreferencesKey("player_name")
        val IS_GUEST = booleanPreferencesKey("is_guest")
        val COINS = intPreferencesKey("coins")
        val HINTS = intPreferencesKey("hints_remaining")
        val EXTRA_TIME = intPreferencesKey("extra_time_remaining")
        val CURRENT_STREAK = intPreferencesKey("current_streak")
        val LAST_STREAK_DATE = stringPreferencesKey("last_streak_claim_date")
        val STREAK_DAY_INDEX = intPreferencesKey("streak_day_index")
        val PLAYTIME_SEC = longPreferencesKey("total_playtime_sec")
        val LAST_DIFF = stringPreferencesKey("last_difficulty")
        val LAST_GRID = intPreferencesKey("last_grid_size")
        val LAST_LEVEL = intPreferencesKey("last_level_number")
        val BOARD_THEME = stringPreferencesKey("selected_board_theme")
        val UNLOCKED_THEMES = stringSetPreferencesKey("unlocked_themes")
        val THEME_MODE = stringPreferencesKey("theme_mode")
        val SHOW_AREA_COUNTER = booleanPreferencesKey("show_area_counter")
        val HAPTICS = booleanPreferencesKey("haptics_enabled")
        val CONFIRM_RESTART = booleanPreferencesKey("confirm_restart")
        val MUSIC = booleanPreferencesKey("music_enabled")
        val SFX = booleanPreferencesKey("sfx_enabled")
        val LANGUAGE = stringPreferencesKey("language")
        val SUPABASE_UID = stringPreferencesKey("supabase_uid")
        val SUPABASE_EMAIL = stringPreferencesKey("supabase_email")
        val SUPABASE_TOKEN = stringPreferencesKey("supabase_token")
        val LAST_SYNC_AT = longPreferencesKey("last_cloud_sync_at")
    }

    val preferences: Flow<UserPreferences> = context.dataStore.data.map { prefs ->
        val modeId = prefs[Keys.THEME_MODE] ?: AppThemeMode.DARK.id
        UserPreferences(
            playerId = prefs[Keys.PLAYER_ID] ?: "",
            playerName = prefs[Keys.PLAYER_NAME] ?: "Guest Solver",
            isGuest = prefs[Keys.IS_GUEST] ?: true,
            coins = prefs[Keys.COINS] ?: 250,
            hintsRemaining = prefs[Keys.HINTS] ?: 5,
            extraTimeRemaining = prefs[Keys.EXTRA_TIME] ?: 3,
            currentStreak = prefs[Keys.CURRENT_STREAK] ?: 1,
            lastStreakClaimDate = prefs[Keys.LAST_STREAK_DATE] ?: "",
            streakDayIndex = prefs[Keys.STREAK_DAY_INDEX] ?: 1,
            totalPlaytimeSeconds = prefs[Keys.PLAYTIME_SEC] ?: 0L,
            lastDifficulty = prefs[Keys.LAST_DIFF] ?: "MEDIUM",
            lastGridSize = prefs[Keys.LAST_GRID] ?: 6,
            lastLevelNumber = prefs[Keys.LAST_LEVEL] ?: 1,
            selectedBoardTheme = prefs[Keys.BOARD_THEME] ?: "classic",
            unlockedThemes = prefs[Keys.UNLOCKED_THEMES] ?: setOf("classic"),
            themeMode = AppThemeMode.entries.firstOrNull { it.id == modeId } ?: AppThemeMode.DARK,
            showAreaCounter = prefs[Keys.SHOW_AREA_COUNTER] ?: true,
            hapticsEnabled = prefs[Keys.HAPTICS] ?: true,
            confirmRestart = prefs[Keys.CONFIRM_RESTART] ?: true,
            musicEnabled = prefs[Keys.MUSIC] ?: false,
            sfxEnabled = prefs[Keys.SFX] ?: true,
            language = prefs[Keys.LANGUAGE] ?: "English",
            supabaseUserId = prefs[Keys.SUPABASE_UID] ?: "",
            supabaseEmail = prefs[Keys.SUPABASE_EMAIL] ?: "",
            supabaseAccessToken = prefs[Keys.SUPABASE_TOKEN] ?: "",
            lastCloudSyncAt = prefs[Keys.LAST_SYNC_AT] ?: 0L
        )
    }

    suspend fun ensurePlayerId(): String {
        var generated = ""
        context.dataStore.edit { prefs ->
            val existing = prefs[Keys.PLAYER_ID]
            if (existing.isNullOrBlank()) {
                generated = "TW-" + UUID.randomUUID().toString().take(8).uppercase()
                prefs[Keys.PLAYER_ID] = generated
            } else {
                generated = existing
            }
        }
        return generated
    }

    suspend fun updateCoins(delta: Int) {
        context.dataStore.edit { prefs ->
            val current = prefs[Keys.COINS] ?: 250
            prefs[Keys.COINS] = (current + delta).coerceAtLeast(0)
        }
    }

    suspend fun setCoins(value: Int) {
        context.dataStore.edit { prefs -> prefs[Keys.COINS] = value.coerceAtLeast(0) }
    }

    suspend fun updateHints(delta: Int) {
        context.dataStore.edit { prefs ->
            val current = prefs[Keys.HINTS] ?: 5
            prefs[Keys.HINTS] = (current + delta).coerceAtLeast(0)
        }
    }

    suspend fun updateExtraTime(delta: Int) {
        context.dataStore.edit { prefs ->
            val current = prefs[Keys.EXTRA_TIME] ?: 3
            prefs[Keys.EXTRA_TIME] = (current + delta).coerceAtLeast(0)
        }
    }

    suspend fun addPlaytime(seconds: Long) {
        context.dataStore.edit { prefs ->
            val current = prefs[Keys.PLAYTIME_SEC] ?: 0L
            prefs[Keys.PLAYTIME_SEC] = current + seconds.coerceAtLeast(0L)
        }
    }

    suspend fun setLastPlayed(difficulty: String, gridSize: Int, levelNumber: Int) {
        context.dataStore.edit { prefs ->
            prefs[Keys.LAST_DIFF] = difficulty
            prefs[Keys.LAST_GRID] = gridSize
            prefs[Keys.LAST_LEVEL] = levelNumber
        }
    }

    suspend fun claimDailyStreak(todayIso: String, nextStreak: Int, nextDayIndex: Int, rewardCoins: Int) {
        context.dataStore.edit { prefs ->
            prefs[Keys.LAST_STREAK_DATE] = todayIso
            prefs[Keys.CURRENT_STREAK] = nextStreak
            prefs[Keys.STREAK_DAY_INDEX] = nextDayIndex
            val current = prefs[Keys.COINS] ?: 250
            prefs[Keys.COINS] = current + rewardCoins
        }
    }

    suspend fun selectBoardTheme(themeId: String) {
        context.dataStore.edit { prefs -> prefs[Keys.BOARD_THEME] = themeId }
    }

    suspend fun unlockBoardTheme(themeId: String, cost: Int): Boolean {
        var success = false
        context.dataStore.edit { prefs ->
            val coins = prefs[Keys.COINS] ?: 250
            val unlocked = prefs[Keys.UNLOCKED_THEMES] ?: setOf("classic")
            if (themeId in unlocked) {
                prefs[Keys.BOARD_THEME] = themeId
                success = true
            } else if (coins >= cost) {
                prefs[Keys.COINS] = coins - cost
                prefs[Keys.UNLOCKED_THEMES] = unlocked + themeId
                prefs[Keys.BOARD_THEME] = themeId
                success = true
            }
        }
        return success
    }

    suspend fun setThemeMode(mode: AppThemeMode) {
        context.dataStore.edit { prefs -> prefs[Keys.THEME_MODE] = mode.id }
    }

    suspend fun updateSetting(
        showAreaCounter: Boolean? = null,
        hapticsEnabled: Boolean? = null,
        confirmRestart: Boolean? = null,
        musicEnabled: Boolean? = null,
        sfxEnabled: Boolean? = null,
        language: String? = null,
        playerName: String? = null
    ) {
        context.dataStore.edit { prefs ->
            showAreaCounter?.let { prefs[Keys.SHOW_AREA_COUNTER] = it }
            hapticsEnabled?.let { prefs[Keys.HAPTICS] = it }
            confirmRestart?.let { prefs[Keys.CONFIRM_RESTART] = it }
            musicEnabled?.let { prefs[Keys.MUSIC] = it }
            sfxEnabled?.let { prefs[Keys.SFX] = it }
            language?.let { prefs[Keys.LANGUAGE] = it }
            playerName?.let { prefs[Keys.PLAYER_NAME] = it }
        }
    }

    suspend fun setAuthSession(userId: String, email: String, accessToken: String) {
        context.dataStore.edit { prefs ->
            prefs[Keys.SUPABASE_UID] = userId
            prefs[Keys.SUPABASE_EMAIL] = email
            prefs[Keys.SUPABASE_TOKEN] = accessToken
            prefs[Keys.IS_GUEST] = userId.isBlank()
        }
    }

    suspend fun signOut() {
        context.dataStore.edit { prefs ->
            prefs[Keys.SUPABASE_UID] = ""
            prefs[Keys.SUPABASE_EMAIL] = ""
            prefs[Keys.SUPABASE_TOKEN] = ""
            prefs[Keys.IS_GUEST] = true
        }
    }

    suspend fun setLastCloudSyncAt(timestamp: Long) {
        context.dataStore.edit { prefs -> prefs[Keys.LAST_SYNC_AT] = timestamp }
    }
}
