package com.devfordevs.tileswala.data

import com.devfordevs.tileswala.data.local.AchievementEntity
import com.devfordevs.tileswala.data.local.DailyCompletionEntity
import com.devfordevs.tileswala.data.local.LevelProgressEntity
import com.devfordevs.tileswala.data.local.PreferencesRepository
import com.devfordevs.tileswala.data.local.RewardHistoryEntity
import com.devfordevs.tileswala.data.local.TilesWalaDatabase
import com.devfordevs.tileswala.data.local.UserPreferences
import com.devfordevs.tileswala.data.remote.CloudSavePayload
import com.devfordevs.tileswala.data.remote.LeaderboardEntry
import com.devfordevs.tileswala.data.remote.SupabaseService
import com.devfordevs.tileswala.engine.Difficulty
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import java.time.LocalDate

class TilesWalaRepository(
    private val db: TilesWalaDatabase,
    val prefs: PreferencesRepository,
    val supabase: SupabaseService
) {
    private val levelDao = db.levelProgressDao()
    private val dailyDao = db.dailyCompletionDao()
    private val achievementDao = db.achievementDao()
    private val rewardDao = db.rewardHistoryDao()

    val userPrefs: Flow<UserPreferences> = prefs.preferences
    val allProgress: Flow<List<LevelProgressEntity>> = levelDao.observeAllProgress()
    val dailyCompletions: Flow<List<DailyCompletionEntity>> = dailyDao.observeAll()
    val achievements: Flow<List<AchievementEntity>> = achievementDao.observeAll()
    val rewardHistory: Flow<List<RewardHistoryEntity>> = rewardDao.observeRecent()
    val totalStars: Flow<Int> = levelDao.observeTotalStars()
    val completedCount: Flow<Int> = levelDao.observeCompletedCount()
    val fastestSolve: Flow<Int> = levelDao.observeFastestSolve()
    val bestScore: Flow<Int> = levelDao.observeBestScore()

    suspend fun initialize() {
        prefs.ensurePlayerId()
        seedAchievementsIfNeeded()
    }

    private suspend fun seedAchievementsIfNeeded() {
        val existing = achievementDao.observeAll().first()
        if (existing.isNotEmpty()) return
        val defaults = listOf(
            AchievementEntity("lvl_10", "Level Milestones", "First Steps", "Complete 10 levels across any grid", 0, 10, 50, false, false),
            AchievementEntity("lvl_100", "Level Milestones", "Century Solver", "Complete 100 levels", 0, 100, 200, false, false),
            AchievementEntity("speed_15", "Speed Solver", "Flash Logic", "Solve any 4×4 or larger level under 15s", 0, 1, 75, false, false),
            AchievementEntity("perfect_10", "Perfect Solver", "Zero Flaws", "Earn 3★ on 10 different levels", 0, 10, 100, false, false),
            AchievementEntity("streak_7", "Daily Streak", "Weekly Ritual", "Reach a 7-day daily streak", 1, 7, 150, false, false),
            AchievementEntity("nohint_25", "No-Hint Master", "Pure Deduction", "Solve 25 levels without using hints", 0, 25, 120, false, false),
            AchievementEntity("combo_8", "Combo Master", "Flow State", "Reach an 8× rectangle combo in one game", 0, 8, 90, false, false),
            AchievementEntity("hard_20", "Hard Expert", "Iron Mind", "Complete 20 Hard difficulty levels", 0, 20, 180, false, false),
            AchievementEntity("grid_10", "Grid Master", "Grand Architect", "Complete 5 levels on the 10×10 grid", 0, 5, 160, false, false)
        )
        achievementDao.upsertAll(defaults)
    }

    suspend fun recordLevelComplete(
        difficulty: Difficulty,
        gridSize: Int,
        levelNumber: Int,
        stars: Int,
        timeSeconds: Int,
        score: Int,
        coinsEarned: Int,
        maxCombo: Int,
        hintsUsed: Int,
        mistakes: Int
    ) {
        val existing = levelDao.getLevel(difficulty.name, gridSize, levelNumber)
        val merged = LevelProgressEntity(
            difficulty = difficulty.name,
            gridSize = gridSize,
            levelNumber = levelNumber,
            stars = maxOf(existing?.stars ?: 0, stars),
            bestTimeSeconds = if (existing == null || existing.bestTimeSeconds == 0) timeSeconds else minOf(existing.bestTimeSeconds, timeSeconds),
            bestScore = maxOf(existing?.bestScore ?: 0, score),
            completedAt = System.currentTimeMillis()
        )
        levelDao.upsert(merged)
        prefs.updateCoins(coinsEarned)
        prefs.addPlaytime(timeSeconds.toLong())
        prefs.setLastPlayed(difficulty.name, gridSize, (levelNumber + 1).coerceAtMost(1000))
        rewardDao.insert(RewardHistoryEntity(title = "${difficulty.displayName} ${gridSize}×$gridSize L$levelNumber", amount = coinsEarned, timestamp = System.currentTimeMillis()))

        updateAchievementsAfterSolve(difficulty, gridSize, stars, timeSeconds, maxCombo, hintsUsed, mistakes)
    }

    suspend fun recordDailyComplete(date: LocalDate, stars: Int, timeSeconds: Int, score: Int, coinsEarned: Int) {
        val iso = date.toString()
        val existing = dailyDao.getByDate(iso)
        dailyDao.upsert(
            DailyCompletionEntity(
                dateIso = iso,
                stars = maxOf(existing?.stars ?: 0, stars),
                timeSeconds = if (existing == null || existing.timeSeconds == 0) timeSeconds else minOf(existing.timeSeconds, timeSeconds),
                score = maxOf(existing?.score ?: 0, score)
            )
        )
        prefs.updateCoins(coinsEarned)
        prefs.addPlaytime(timeSeconds.toLong())
        rewardDao.insert(RewardHistoryEntity(title = "Daily Challenge ($iso)", amount = coinsEarned, timestamp = System.currentTimeMillis()))
    }

    private suspend fun updateAchievementsAfterSolve(
        difficulty: Difficulty,
        gridSize: Int,
        stars: Int,
        timeSeconds: Int,
        maxCombo: Int,
        hintsUsed: Int,
        mistakes: Int
    ) {
        val allLevels = levelDao.observeAllProgress().first()
        val totalDone = allLevels.size
        val threeStarCount = allLevels.count { it.stars == 3 }
        val hardCount = allLevels.count { it.difficulty == Difficulty.HARD.name }
        val tenByTenCount = allLevels.count { it.gridSize == 10 }
        val currentPrefs = prefs.preferences.first()

        suspend fun bump(id: String, newProgress: Int) {
            val item = achievementDao.getById(id) ?: return
            val clamped = newProgress.coerceAtMost(item.target)
            achievementDao.upsert(
                item.copy(
                    progress = maxOf(item.progress, clamped),
                    unlocked = item.unlocked || clamped >= item.target
                )
            )
        }

        bump("lvl_10", totalDone)
        bump("lvl_100", totalDone)
        if (gridSize >= 4 && timeSeconds in 1..15) bump("speed_15", 1)
        bump("perfect_10", threeStarCount)
        bump("streak_7", currentPrefs.currentStreak)
        if (hintsUsed == 0 && mistakes == 0) {
            val item = achievementDao.getById("nohint_25")
            if (item != null) bump("nohint_25", item.progress + 1)
        }
        bump("combo_8", maxCombo)
        bump("hard_20", hardCount)
        bump("grid_10", tenByTenCount)
    }

    suspend fun claimAchievement(id: String): Int {
        val item = achievementDao.getById(id) ?: return 0
        if (!item.unlocked || item.claimed) return 0
        achievementDao.upsert(item.copy(claimed = true))
        prefs.updateCoins(item.rewardCoins)
        rewardDao.insert(RewardHistoryEntity(title = "Achievement: ${item.title}", amount = item.rewardCoins, timestamp = System.currentTimeMillis()))
        return item.rewardCoins
    }

    suspend fun claimDailyLoginReward(): Int {
        val p = prefs.preferences.first()
        val today = LocalDate.now().toString()
        if (p.lastStreakClaimDate == today) return 0
        val nextDay = if (p.streakDayIndex >= 7) 1 else p.streakDayIndex + 1
        val rewards = listOf(25, 35, 50, 65, 80, 100, 200)
        val amount = rewards[(p.streakDayIndex - 1).coerceIn(0, 6)]
        prefs.claimDailyStreak(today, p.currentStreak + 1, nextDay, amount)
        rewardDao.insert(RewardHistoryEntity(title = "Day ${p.streakDayIndex} Streak Reward", amount = amount, timestamp = System.currentTimeMillis()))
        return amount
    }

    suspend fun buyPowerUp(type: String, cost: Int): Boolean {
        val p = prefs.preferences.first()
        if (p.coins < cost) return false
        prefs.updateCoins(-cost)
        when (type) {
            "hint" -> prefs.updateHints(3)
            "time" -> prefs.updateExtraTime(2)
        }
        rewardDao.insert(RewardHistoryEntity(title = "Purchased $type pack", amount = -cost, timestamp = System.currentTimeMillis()))
        return true
    }

    suspend fun buildLocalCloudPayload(): CloudSavePayload {
        val p = prefs.preferences.first()
        val stars = levelDao.observeTotalStars().first()
        val completed = levelDao.observeCompletedCount().first()
        val best = levelDao.observeBestScore().first()
        return CloudSavePayload(
            userId = p.supabaseUserId,
            playerName = p.playerName,
            coins = p.coins,
            totalStars = stars,
            levelsCompleted = completed,
            currentStreak = p.currentStreak,
            bestScore = best,
            selectedTheme = p.selectedBoardTheme,
            updatedAt = System.currentTimeMillis()
        )
    }

    suspend fun uploadLocalToCloud(): Result<Unit> {
        val p = prefs.preferences.first()
        if (p.supabaseUserId.isBlank() || p.supabaseAccessToken.isBlank()) {
            return Result.failure(IllegalStateException("Sign in first to sync to cloud"))
        }
        val payload = buildLocalCloudPayload()
        return supabase.upsertCloudSave(payload, p.supabaseAccessToken).also { res ->
            if (res.isSuccess) {
                prefs.setLastCloudSyncAt(payload.updatedAt)
                supabase.submitLeaderboardScore(
                    LeaderboardEntry(
                        userId = p.supabaseUserId,
                        playerName = p.playerName,
                        score = payload.bestScore,
                        stars = payload.totalStars,
                        updatedAt = payload.updatedAt
                    ),
                    p.supabaseAccessToken
                )
            }
        }
    }

    suspend fun applyCloudSave(cloud: CloudSavePayload) {
        prefs.setCoins(cloud.coins)
        prefs.selectBoardTheme(cloud.selectedTheme)
        prefs.updateSetting(playerName = cloud.playerName)
        prefs.setLastCloudSyncAt(cloud.updatedAt)
    }
}
