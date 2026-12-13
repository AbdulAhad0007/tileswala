package com.devfordevs.tileswala.data.local

import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(
    tableName = "level_progress",
    primaryKeys = ["difficulty", "gridSize", "levelNumber"]
)
data class LevelProgressEntity(
    val difficulty: String,
    val gridSize: Int,
    val levelNumber: Int,
    val stars: Int,
    val bestTimeSeconds: Int,
    val bestScore: Int,
    val completedAt: Long
)

@Entity(tableName = "daily_completions")
data class DailyCompletionEntity(
    @PrimaryKey val dateIso: String,
    val stars: Int,
    val timeSeconds: Int,
    val score: Int
)

@Entity(tableName = "achievements")
data class AchievementEntity(
    @PrimaryKey val id: String,
    val category: String,
    val title: String,
    val description: String,
    val progress: Int,
    val target: Int,
    val rewardCoins: Int,
    val unlocked: Boolean,
    val claimed: Boolean
)

@Entity(tableName = "reward_history")
data class RewardHistoryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val amount: Int,
    val timestamp: Long
)

@Dao
interface LevelProgressDao {
    @Query("SELECT * FROM level_progress")
    fun observeAllProgress(): Flow<List<LevelProgressEntity>>

    @Query("SELECT * FROM level_progress WHERE difficulty = :difficulty AND gridSize = :gridSize ORDER BY levelNumber ASC")
    fun observeComboProgress(difficulty: String, gridSize: Int): Flow<List<LevelProgressEntity>>

    @Query("SELECT * FROM level_progress WHERE difficulty = :difficulty AND gridSize = :gridSize AND levelNumber = :levelNumber LIMIT 1")
    suspend fun getLevel(difficulty: String, gridSize: Int, levelNumber: Int): LevelProgressEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: LevelProgressEntity)

    @Query("SELECT COALESCE(SUM(stars), 0) FROM level_progress")
    fun observeTotalStars(): Flow<Int>

    @Query("SELECT COUNT(*) FROM level_progress")
    fun observeCompletedCount(): Flow<Int>

    @Query("SELECT COALESCE(MIN(bestTimeSeconds), 0) FROM level_progress WHERE bestTimeSeconds > 0")
    fun observeFastestSolve(): Flow<Int>

    @Query("SELECT COALESCE(MAX(bestScore), 0) FROM level_progress")
    fun observeBestScore(): Flow<Int>
}

@Dao
interface DailyCompletionDao {
    @Query("SELECT * FROM daily_completions ORDER BY dateIso DESC")
    fun observeAll(): Flow<List<DailyCompletionEntity>>

    @Query("SELECT * FROM daily_completions WHERE dateIso = :dateIso LIMIT 1")
    suspend fun getByDate(dateIso: String): DailyCompletionEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: DailyCompletionEntity)
}

@Dao
interface AchievementDao {
    @Query("SELECT * FROM achievements")
    fun observeAll(): Flow<List<AchievementEntity>>

    @Query("SELECT * FROM achievements WHERE id = :id LIMIT 1")
    suspend fun getById(id: String): AchievementEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(items: List<AchievementEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(item: AchievementEntity)
}

@Dao
interface RewardHistoryDao {
    @Query("SELECT * FROM reward_history ORDER BY timestamp DESC LIMIT 50")
    fun observeRecent(): Flow<List<RewardHistoryEntity>>

    @Insert
    suspend fun insert(item: RewardHistoryEntity)
}

@Database(
    entities = [
        LevelProgressEntity::class,
        DailyCompletionEntity::class,
        AchievementEntity::class,
        RewardHistoryEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class TilesWalaDatabase : RoomDatabase() {
    abstract fun levelProgressDao(): LevelProgressDao
    abstract fun dailyCompletionDao(): DailyCompletionDao
    abstract fun achievementDao(): AchievementDao
    abstract fun rewardHistoryDao(): RewardHistoryDao
}
