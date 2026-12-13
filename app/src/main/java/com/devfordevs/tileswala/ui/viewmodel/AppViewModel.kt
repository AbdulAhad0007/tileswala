package com.devfordevs.tileswala.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.devfordevs.tileswala.TilesWalaApp
import com.devfordevs.tileswala.data.local.AchievementEntity
import com.devfordevs.tileswala.data.local.AppThemeMode
import com.devfordevs.tileswala.data.local.DailyCompletionEntity
import com.devfordevs.tileswala.data.local.LevelProgressEntity
import com.devfordevs.tileswala.data.local.RewardHistoryEntity
import com.devfordevs.tileswala.data.local.UserPreferences
import com.devfordevs.tileswala.data.remote.CloudSavePayload
import com.devfordevs.tileswala.data.remote.LeaderboardEntry
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class CloudSyncUiState(
    val isLoading: Boolean = false,
    val localSnapshot: CloudSavePayload? = null,
    val cloudSnapshot: CloudSavePayload? = null,
    val statusMessage: String? = null,
    val errorMessage: String? = null
)

data class AuthUiState(
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
    val infoMessage: String? = null
)

class AppViewModel(application: Application) : AndroidViewModel(application) {
    val repository = (application as TilesWalaApp).repository

    val userPrefs: StateFlow<UserPreferences> = repository.userPrefs
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), UserPreferences())

    val allProgress: StateFlow<List<LevelProgressEntity>> = repository.allProgress
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val dailyCompletions: StateFlow<List<DailyCompletionEntity>> = repository.dailyCompletions
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val achievements: StateFlow<List<AchievementEntity>> = repository.achievements
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val rewardHistory: StateFlow<List<RewardHistoryEntity>> = repository.rewardHistory
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val totalStars: StateFlow<Int> = repository.totalStars
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    val completedCount: StateFlow<Int> = repository.completedCount
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    val fastestSolve: StateFlow<Int> = repository.fastestSolve
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    val bestScore: StateFlow<Int> = repository.bestScore
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    private val _toastMessage = MutableStateFlow<String?>(null)
    val toastMessage: StateFlow<String?> = _toastMessage.asStateFlow()

    private val _leaderboard = MutableStateFlow<List<LeaderboardEntry>>(emptyList())
    val leaderboard: StateFlow<List<LeaderboardEntry>> = _leaderboard.asStateFlow()

    private val _leaderboardLoading = MutableStateFlow(false)
    val leaderboardLoading: StateFlow<Boolean> = _leaderboardLoading.asStateFlow()

    private val _authState = MutableStateFlow(AuthUiState())
    val authState: StateFlow<AuthUiState> = _authState.asStateFlow()

    private val _cloudSyncState = MutableStateFlow(CloudSyncUiState())
    val cloudSyncState: StateFlow<CloudSyncUiState> = _cloudSyncState.asStateFlow()

    fun showToast(message: String) {
        _toastMessage.value = message
    }

    fun clearToast() {
        _toastMessage.value = null
    }

    fun setThemeMode(mode: AppThemeMode) {
        viewModelScope.launch { repository.prefs.setThemeMode(mode) }
    }

    fun updateSetting(
        showAreaCounter: Boolean? = null,
        hapticsEnabled: Boolean? = null,
        confirmRestart: Boolean? = null,
        musicEnabled: Boolean? = null,
        sfxEnabled: Boolean? = null,
        language: String? = null,
        playerName: String? = null
    ) {
        viewModelScope.launch {
            repository.prefs.updateSetting(
                showAreaCounter = showAreaCounter,
                hapticsEnabled = hapticsEnabled,
                confirmRestart = confirmRestart,
                musicEnabled = musicEnabled,
                sfxEnabled = sfxEnabled,
                language = language,
                playerName = playerName
            )
        }
    }

    fun selectOrUnlockTheme(themeId: String, cost: Int) {
        viewModelScope.launch {
            val ok = repository.prefs.unlockBoardTheme(themeId, cost)
            if (ok) {
                showToast("Theme applied!")
            } else {
                showToast("Not enough coins ($cost needed)")
            }
        }
    }

    fun claimDailyLogin() {
        viewModelScope.launch {
            val earned = repository.claimDailyLoginReward()
            if (earned > 0) {
                showToast("+$earned coins claimed!")
            } else {
                showToast("Today's reward already claimed")
            }
        }
    }

    fun buyPowerUp(type: String, cost: Int) {
        viewModelScope.launch {
            val ok = repository.buyPowerUp(type, cost)
            showToast(if (ok) "Power-up added to inventory!" else "Not enough coins")
        }
    }

    fun claimAchievement(id: String) {
        viewModelScope.launch {
            val coins = repository.claimAchievement(id)
            if (coins > 0) showToast("+$coins coins claimed!")
        }
    }

    fun loadLeaderboard() {
        viewModelScope.launch {
            _leaderboardLoading.value = true
            val result = repository.supabase.fetchLeaderboard()
            _leaderboardLoading.value = false
            result.onSuccess { list ->
                _leaderboard.value = list
            }.onFailure {
                // Keep empty or fallback entries handled in UI
            }
        }
    }

    fun signIn(email: String, password: String, onSuccess: () -> Unit) {
        viewModelScope.launch {
            _authState.value = AuthUiState(isLoading = true)
            val res = repository.supabase.signIn(email.trim(), password)
            res.onSuccess { auth ->
                val uid = auth.user?.id.orEmpty()
                val mail = auth.user?.email ?: email.trim()
                if (uid.isNotBlank() && auth.accessToken.isNotBlank()) {
                    repository.prefs.setAuthSession(uid, mail, auth.accessToken)
                    _authState.value = AuthUiState(infoMessage = "Signed in as $mail")
                    onSuccess()
                } else {
                    _authState.value = AuthUiState(errorMessage = "Login succeeded but session token was missing.")
                }
            }.onFailure { err ->
                _authState.value = AuthUiState(errorMessage = err.message ?: "Sign in failed")
            }
        }
    }

    fun signUp(email: String, password: String, onSuccess: () -> Unit) {
        viewModelScope.launch {
            _authState.value = AuthUiState(isLoading = true)
            val res = repository.supabase.signUp(email.trim(), password)
            res.onSuccess { auth ->
                val uid = auth.user?.id.orEmpty()
                val mail = auth.user?.email ?: email.trim()
                if (uid.isNotBlank() && auth.accessToken.isNotBlank()) {
                    repository.prefs.setAuthSession(uid, mail, auth.accessToken)
                    _authState.value = AuthUiState(infoMessage = "Account created!")
                    onSuccess()
                } else {
                    _authState.value = AuthUiState(infoMessage = "Check your email to confirm your account, then sign in.")
                }
            }.onFailure { err ->
                _authState.value = AuthUiState(errorMessage = err.message ?: "Sign up failed")
            }
        }
    }

    fun resetPassword(email: String) {
        viewModelScope.launch {
            _authState.value = AuthUiState(isLoading = true)
            val res = repository.supabase.sendPasswordReset(email.trim())
            res.onSuccess {
                _authState.value = AuthUiState(infoMessage = "Password reset link sent to $email")
            }.onFailure { err ->
                _authState.value = AuthUiState(errorMessage = err.message ?: "Could not send reset email")
            }
        }
    }

    fun signOut() {
        viewModelScope.launch {
            repository.prefs.signOut()
            showToast("Signed out — guest progress remains safe locally")
        }
    }

    fun refreshCloudComparison() {
        viewModelScope.launch {
            val p = userPrefs.value
            val local = repository.buildLocalCloudPayload()
            if (p.supabaseUserId.isBlank() || p.supabaseAccessToken.isBlank()) {
                _cloudSyncState.value = CloudSyncUiState(
                    localSnapshot = local,
                    cloudSnapshot = null,
                    errorMessage = "Sign in to compare and sync with Supabase cloud."
                )
                return@launch
            }
            _cloudSyncState.value = CloudSyncUiState(isLoading = true, localSnapshot = local)
            val res = repository.supabase.fetchCloudSave(p.supabaseUserId, p.supabaseAccessToken)
            res.onSuccess { cloud ->
                _cloudSyncState.value = CloudSyncUiState(
                    isLoading = false,
                    localSnapshot = local,
                    cloudSnapshot = cloud,
                    statusMessage = if (cloud == null) "No cloud backup found for TilesWala yet." else "Ready to resolve"
                )
            }.onFailure { err ->
                _cloudSyncState.value = CloudSyncUiState(
                    isLoading = false,
                    localSnapshot = local,
                    errorMessage = err.message ?: "Failed to fetch cloud save"
                )
            }
        }
    }

    fun uploadLocalToCloud() {
        viewModelScope.launch {
            _cloudSyncState.value = _cloudSyncState.value.copy(isLoading = true, errorMessage = null)
            val res = repository.uploadLocalToCloud()
            res.onSuccess {
                val local = repository.buildLocalCloudPayload()
                _cloudSyncState.value = CloudSyncUiState(
                    isLoading = false,
                    localSnapshot = local,
                    cloudSnapshot = local,
                    statusMessage = "Local progress uploaded to cloud (game_id = tileswala)."
                )
            }.onFailure { err ->
                _cloudSyncState.value = _cloudSyncState.value.copy(
                    isLoading = false,
                    errorMessage = err.message ?: "Upload failed"
                )
            }
        }
    }

    fun applyCloudToLocal() {
        val cloud = _cloudSyncState.value.cloudSnapshot ?: return
        viewModelScope.launch {
            repository.applyCloudSave(cloud)
            val local = repository.buildLocalCloudPayload()
            _cloudSyncState.value = _cloudSyncState.value.copy(
                localSnapshot = local,
                statusMessage = "Cloud save applied to this device."
            )
        }
    }
}
