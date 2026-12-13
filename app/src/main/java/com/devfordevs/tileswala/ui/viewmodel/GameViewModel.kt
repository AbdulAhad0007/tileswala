package com.devfordevs.tileswala.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.devfordevs.tileswala.TilesWalaApp
import com.devfordevs.tileswala.engine.Cell
import com.devfordevs.tileswala.engine.Difficulty
import com.devfordevs.tileswala.engine.DragValidation
import com.devfordevs.tileswala.engine.GameMode
import com.devfordevs.tileswala.engine.PlacedRect
import com.devfordevs.tileswala.engine.PuzzleLevel
import com.devfordevs.tileswala.engine.RectBounds
import com.devfordevs.tileswala.engine.ShikakuEngine
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.time.LocalDate
import kotlin.math.max
import kotlin.math.min

data class GameUiState(
    val puzzle: PuzzleLevel? = null,
    val mode: GameMode = GameMode.CLASSIC,
    val placedRects: List<PlacedRect> = emptyList(),
    val dragStart: Cell? = null,
    val dragEnd: Cell? = null,
    val dragValidation: DragValidation? = null,
    val invalidFlashBounds: RectBounds? = null,
    val elapsedSeconds: Int = 0,
    val remainingSeconds: Int = 120,
    val parSeconds: Int = 120,
    val score: Int = 0,
    val mistakes: Int = 0,
    val maxMistakes: Int = 3,
    val combo: Int = 0,
    val maxCombo: Int = 0,
    val hintsUsed: Int = 0,
    val isPaused: Boolean = false,
    val isCompleted: Boolean = false,
    val isFailed: Boolean = false,
    val failReason: String = "",
    val earnedStars: Int = 0,
    val earnedCoins: Int = 0,
    val isNewBestTime: Boolean = false,
    val previousBestTime: Int = 0,
    val previousBestScore: Int = 0
)

class GameViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = (application as TilesWalaApp).repository

    private val _state = MutableStateFlow(GameUiState())
    val state: StateFlow<GameUiState> = _state.asStateFlow()

    private var timerJob: Job? = null
    private var colorCounter = 0

    fun startLevel(
        difficulty: Difficulty,
        gridSize: Int,
        levelNumber: Int,
        mode: GameMode = GameMode.CLASSIC
    ) {
        val puzzle = if (mode == GameMode.DAILY_CHALLENGE) {
            ShikakuEngine.generateDailyPuzzle(LocalDate.now())
        } else {
            ShikakuEngine.generateLevel(difficulty, gridSize, levelNumber)
        }
        val effectiveMode = if (puzzle.isBoss && mode == GameMode.CLASSIC) GameMode.BOSS else mode
        val par = ShikakuEngine.getParTimeSeconds(puzzle.gridSize, puzzle.difficulty, puzzle.isBoss, effectiveMode)

        colorCounter = 0
        _state.value = GameUiState(
            puzzle = puzzle,
            mode = effectiveMode,
            parSeconds = par,
            remainingSeconds = par,
            maxMistakes = effectiveMode.maxMistakes
        )

        viewModelScope.launch {
            val existing = repository.databaseLevel(puzzle)
            _state.update {
                it.copy(
                    previousBestTime = existing?.bestTimeSeconds ?: 0,
                    previousBestScore = existing?.bestScore ?: 0
                )
            }
        }
        startTimer()
    }

    private suspend fun com.devfordevs.tileswala.data.TilesWalaRepository.databaseLevel(puzzle: PuzzleLevel) =
        dbLevelLookup(puzzle.difficulty.name, puzzle.gridSize, puzzle.levelNumber)

    private suspend fun dbLevelLookup(diff: String, size: Int, num: Int) =
        (getApplication<TilesWalaApp>().database.levelProgressDao()).getLevel(diff, size, num)

    private fun startTimer() {
        timerJob?.cancel()
        timerJob = viewModelScope.launch {
            while (true) {
                delay(1000L)
                val current = _state.value
                if (current.isPaused || current.isCompleted || current.isFailed || current.puzzle == null) continue

                val nextElapsed = current.elapsedSeconds + 1
                if (current.mode.hasTimer) {
                    val nextRem = current.remainingSeconds - 1
                    if (nextRem <= 0) {
                        _state.update {
                            it.copy(
                                elapsedSeconds = nextElapsed,
                                remainingSeconds = 0,
                                isFailed = true,
                                failReason = "Time's up!"
                            )
                        }
                        break
                    } else {
                        _state.update { it.copy(elapsedSeconds = nextElapsed, remainingSeconds = nextRem) }
                    }
                } else {
                    _state.update { it.copy(elapsedSeconds = nextElapsed) }
                }
            }
        }
    }

    fun onDragStart(cell: Cell) {
        val s = _state.value
        val puzzle = s.puzzle ?: return
        if (s.isPaused || s.isCompleted || s.isFailed) return

        val validation = ShikakuEngine.validateDrag(cell, cell, puzzle, s.placedRects)
        _state.update {
            it.copy(
                dragStart = cell,
                dragEnd = cell,
                dragValidation = validation
            )
        }
    }

    fun onDragMove(cell: Cell) {
        val s = _state.value
        val puzzle = s.puzzle ?: return
        val start = s.dragStart ?: return
        if (s.dragEnd == cell) return

        val validation = ShikakuEngine.validateDrag(start, cell, puzzle, s.placedRects)
        _state.update {
            it.copy(
                dragEnd = cell,
                dragValidation = validation
            )
        }
    }

    /**
     * Returns true if valid lock occurred, false if invalid/incomplete.
     */
    fun onDragEnd(): Boolean? {
        val s = _state.value
        val puzzle = s.puzzle ?: return null
        val start = s.dragStart ?: return null
        val end = s.dragEnd ?: start

        // Single tap on an already placed rectangle clears it
        if (start == end) {
            val existing = s.placedRects.firstOrNull { it.bounds.contains(start) }
            if (existing != null) {
                _state.update {
                    it.copy(
                        placedRects = it.placedRects - existing,
                        dragStart = null,
                        dragEnd = null,
                        dragValidation = null
                    )
                }
                return null
            }
        }

        val validation = ShikakuEngine.validateDrag(start, end, puzzle, s.placedRects)
        val bounds = RectBounds(
            top = min(start.row, end.row),
            left = min(start.col, end.col),
            bottom = max(start.row, end.row),
            right = max(start.col, end.col)
        )

        return when (validation) {
            is DragValidation.Valid -> {
                val nextPlaced = s.placedRects + PlacedRect(
                    bounds = bounds,
                    clue = validation.clue,
                    colorIndex = colorCounter++ % 8
                )
                val nextCombo = s.combo + 1
                val nextMaxCombo = maxOf(s.maxCombo, nextCombo)
                val nextScore = s.score + (bounds.area * 25 * nextCombo)
                val solved = ShikakuEngine.isBoardSolved(puzzle, nextPlaced)

                _state.update {
                    it.copy(
                        placedRects = nextPlaced,
                        dragStart = null,
                        dragEnd = null,
                        dragValidation = null,
                        combo = nextCombo,
                        maxCombo = nextMaxCombo,
                        score = nextScore
                    )
                }
                if (solved) {
                    completeLevel()
                }
                true
            }
            is DragValidation.Invalid -> {
                val nextMistakes = s.mistakes + 1
                val failed = nextMistakes >= s.maxMistakes
                _state.update {
                    it.copy(
                        dragStart = null,
                        dragEnd = null,
                        dragValidation = null,
                        invalidFlashBounds = bounds,
                        mistakes = nextMistakes,
                        combo = 0,
                        isFailed = failed,
                        failReason = if (failed) "Too many mistakes (${nextMistakes}/${s.maxMistakes})" else ""
                    )
                }
                viewModelScope.launch {
                    delay(320L)
                    _state.update { it.copy(invalidFlashBounds = null) }
                }
                false
            }
            is DragValidation.Incomplete -> {
                _state.update {
                    it.copy(
                        dragStart = null,
                        dragEnd = null,
                        dragValidation = null
                    )
                }
                null
            }
        }
    }

    fun undo() {
        val s = _state.value
        if (s.placedRects.isEmpty() || s.isPaused || s.isCompleted || s.isFailed) return
        _state.update {
            it.copy(placedRects = it.placedRects.dropLast(1))
        }
    }

    fun useHint() {
        val s = _state.value
        val puzzle = s.puzzle ?: return
        if (!s.mode.allowHints || s.isPaused || s.isCompleted || s.isFailed) return

        viewModelScope.launch {
            val prefs = repository.userPrefs.first()
            if (prefs.hintsRemaining <= 0) return@launch
            val hintRect = ShikakuEngine.getHintRect(puzzle, s.placedRects) ?: return@launch
            val clue = puzzle.clues.firstOrNull { hintRect.contains(it.cell) } ?: return@launch
            repository.prefs.updateHints(-1)

            val nextPlaced = s.placedRects + PlacedRect(hintRect, clue, colorCounter++ % 8)
            val solved = ShikakuEngine.isBoardSolved(puzzle, nextPlaced)
            _state.update {
                it.copy(
                    placedRects = nextPlaced,
                    hintsUsed = it.hintsUsed + 1,
                    combo = 0
                )
            }
            if (solved) completeLevel()
        }
    }

    fun addExtraTime(seconds: Int = 30, consumeInventory: Boolean = true) {
        val s = _state.value
        if (!s.mode.hasTimer) return
        viewModelScope.launch {
            if (consumeInventory) {
                val prefs = repository.userPrefs.first()
                if (prefs.extraTimeRemaining <= 0) return@launch
                repository.prefs.updateExtraTime(-1)
            }
            _state.update {
                it.copy(
                    remainingSeconds = it.remainingSeconds + seconds,
                    isFailed = false,
                    failReason = ""
                )
            }
            if (timerJob?.isActive != true) {
                startTimer()
            }
        }
    }

    fun setPaused(paused: Boolean) {
        _state.update { it.copy(isPaused = paused) }
    }

    fun restart() {
        val puzzle = _state.value.puzzle ?: return
        startLevel(puzzle.difficulty, puzzle.gridSize, puzzle.levelNumber, _state.value.mode)
    }

    private fun completeLevel() {
        val s = _state.value
        val puzzle = s.puzzle ?: return
        val stars = ShikakuEngine.calculateStars(s.elapsedSeconds, s.parSeconds, s.mistakes, s.hintsUsed)
        val finalScore = max(
            s.score,
            ShikakuEngine.calculateScore(
                gridSize = puzzle.gridSize,
                difficulty = puzzle.difficulty,
                elapsedSeconds = s.elapsedSeconds,
                parSeconds = s.parSeconds,
                mistakes = s.mistakes,
                maxCombo = s.maxCombo,
                hintsUsed = s.hintsUsed
            )
        )
        val isDaily = s.mode == GameMode.DAILY_CHALLENGE
        val coins = ShikakuEngine.calculateCoinsEarned(stars, puzzle.isBoss, isDaily)
        val isNewBest = s.previousBestTime == 0 || s.elapsedSeconds < s.previousBestTime

        _state.update {
            it.copy(
                isCompleted = true,
                score = finalScore,
                earnedStars = stars,
                earnedCoins = coins,
                isNewBestTime = isNewBest
            )
        }

        viewModelScope.launch {
            if (isDaily) {
                repository.recordDailyComplete(LocalDate.now(), stars, s.elapsedSeconds, finalScore, coins)
            } else {
                repository.recordLevelComplete(
                    difficulty = puzzle.difficulty,
                    gridSize = puzzle.gridSize,
                    levelNumber = puzzle.levelNumber,
                    stars = stars,
                    timeSeconds = s.elapsedSeconds,
                    score = finalScore,
                    coinsEarned = coins,
                    maxCombo = s.maxCombo,
                    hintsUsed = s.hintsUsed,
                    mistakes = s.mistakes
                )
            }
        }
    }

    override fun onCleared() {
        timerJob?.cancel()
        super.onCleared()
    }
}
