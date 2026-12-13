package com.devfordevs.tileswala.engine

import java.time.LocalDate
import kotlin.math.max
import kotlin.math.min
import kotlin.random.Random

enum class Difficulty(val displayName: String, val subtitle: String) {
    EASY("Easy", "Smaller rectangles, centered clues"),
    MEDIUM("Medium", "Balanced layouts, mixed clue positions"),
    HARD("Hard", "Larger regions, edge-placed clues")
}

enum class GameMode(
    val id: String,
    val title: String,
    val description: String,
    val hasTimer: Boolean,
    val maxMistakes: Int,
    val allowHints: Boolean
) {
    CLASSIC("classic", "Classic", "12,000 handcrafted-feel levels across 4 grid sizes", true, 3, true),
    TIME_ATTACK("time_attack", "Time Attack", "Beat the clock before time runs out", true, 3, true),
    SURVIVAL("survival", "Survival", "One mistake ends the run — stay sharp", true, 1, false),
    PERFECT_SOLVE("perfect_solve", "Perfect Solve", "Zero mistakes, zero hints for 3★ mastery", true, 1, false),
    RELAX("relax", "Relax (No Timer)", "No countdown, no pressure — pure logic", false, 99, true),
    DAILY_CHALLENGE("daily", "Daily Challenge", "One global seeded puzzle every 24 hours", true, 3, true),
    BOSS("boss", "Boss Levels", "Every 50th level: strict timer, 1 mistake, no hints", true, 1, false)
}

data class Cell(val row: Int, val col: Int)

data class RectBounds(
    val top: Int,
    val left: Int,
    val bottom: Int,
    val right: Int
) {
    val width: Int get() = right - left + 1
    val height: Int get() = bottom - top + 1
    val area: Int get() = width * height

    fun contains(cell: Cell): Boolean =
        cell.row in top..bottom && cell.col in left..right

    fun overlaps(other: RectBounds): Boolean =
        left <= other.right && right >= other.left &&
            top <= other.bottom && bottom >= other.top
}

data class Clue(val cell: Cell, val targetArea: Int)

data class PlacedRect(
    val bounds: RectBounds,
    val clue: Clue,
    val colorIndex: Int
)

data class PuzzleLevel(
    val gridSize: Int,
    val difficulty: Difficulty,
    val levelNumber: Int,
    val clues: List<Clue>,
    val solution: List<RectBounds>,
    val isBoss: Boolean = levelNumber > 0 && levelNumber % 50 == 0
)

sealed interface DragValidation {
    data class Valid(val clue: Clue, val area: Int) : DragValidation
    data class Incomplete(val currentArea: Int, val targetArea: Int?) : DragValidation
    data class Invalid(val reason: String) : DragValidation
}

object ShikakuEngine {

    val SUPPORTED_GRID_SIZES = listOf(3, 4, 6, 10)
    const val LEVELS_PER_COMBO = 1000
    const val BOSS_INTERVAL = 50

    /**
     * Generates a deterministic, guaranteed-solvable puzzle for any of the 12,000 levels.
     */
    fun generateLevel(
        difficulty: Difficulty,
        gridSize: Int, // 3, 4, 6, or 10
        levelNumber: Int // 1..1000
    ): PuzzleLevel {
        val seed = (difficulty.ordinal * 1_000_000L) + (gridSize * 10_000L) + levelNumber
        return generateFromSeed(
            seed = seed,
            difficulty = difficulty,
            gridSize = gridSize,
            levelNumber = levelNumber
        )
    }

    /**
     * Generates a deterministic Daily Challenge puzzle for a given date.
     */
    fun generateDailyPuzzle(date: LocalDate = LocalDate.now()): PuzzleLevel {
        val seed = date.year * 10_000L + date.monthValue * 100L + date.dayOfMonth
        val rng = Random(seed)
        val gridSize = when (date.dayOfWeek.value) {
            1, 2 -> 4
            3, 4, 5 -> 6
            else -> 10
        }
        val difficulty = when (date.dayOfMonth % 3) {
            0 -> Difficulty.HARD
            1 -> Difficulty.EASY
            else -> Difficulty.MEDIUM
        }
        return generateFromSeed(
            seed = seed xor rng.nextLong(),
            difficulty = difficulty,
            gridSize = gridSize,
            levelNumber = date.dayOfYear
        ).copy(isBoss = false)
    }

    fun generateFromSeed(
        seed: Long,
        difficulty: Difficulty,
        gridSize: Int,
        levelNumber: Int
    ): PuzzleLevel {
        val rng = Random(seed)

        val maxArea = when (difficulty) {
            Difficulty.EASY -> min(gridSize, 4)
            Difficulty.MEDIUM -> min(gridSize * 2, 8)
            Difficulty.HARD -> min(gridSize * 2, 12)
        }
        val minArea = when (difficulty) {
            Difficulty.EASY -> 2
            Difficulty.MEDIUM -> 2
            Difficulty.HARD -> 3
        }

        // 1. Recursively partition the N x N board into non-overlapping rectangles
        val fullBoard = RectBounds(0, 0, gridSize - 1, gridSize - 1)
        val solutionRects = mutableListOf<RectBounds>()
        partitionRect(fullBoard, minArea, maxArea, difficulty, rng, solutionRects)

        // 2. Pick one clue cell inside each rectangle
        val clues = solutionRects.map { rect ->
            val r = when (difficulty) {
                Difficulty.EASY -> (rect.top + rect.bottom) / 2
                Difficulty.MEDIUM -> rng.nextInt(rect.top, rect.bottom + 1)
                Difficulty.HARD -> if (rng.nextBoolean()) rect.top else rect.bottom
            }
            val c = when (difficulty) {
                Difficulty.EASY -> (rect.left + rect.right) / 2
                Difficulty.MEDIUM -> rng.nextInt(rect.left, rect.right + 1)
                Difficulty.HARD -> if (rng.nextBoolean()) rect.left else rect.right
            }
            Clue(Cell(r, c), rect.area)
        }

        return PuzzleLevel(
            gridSize = gridSize,
            difficulty = difficulty,
            levelNumber = levelNumber,
            clues = clues,
            solution = solutionRects,
            isBoss = levelNumber > 0 && levelNumber % BOSS_INTERVAL == 0
        )
    }

    private fun partitionRect(
        rect: RectBounds,
        minArea: Int,
        maxArea: Int,
        difficulty: Difficulty,
        rng: Random,
        out: MutableList<RectBounds>
    ) {
        val canSplitH = rect.height >= 2
        val canSplitV = rect.width >= 2
        val mustSplit = rect.area > maxArea
        val stopChance = when (difficulty) {
            Difficulty.EASY -> 0.35f
            Difficulty.MEDIUM -> 0.25f
            Difficulty.HARD -> 0.15f
        }

        if ((!canSplitH && !canSplitV) || (!mustSplit && rect.area <= maxArea && rng.nextFloat() < stopChance)) {
            out.add(rect)
            return
        }

        val splitHorizontal = when {
            canSplitH && canSplitV -> if (rect.height > rect.width) true else if (rect.width > rect.height) false else rng.nextBoolean()
            canSplitH -> true
            else -> false
        }

        if (splitHorizontal) {
            val validCuts = (rect.top until rect.bottom).filter { cut ->
                val topArea = (cut - rect.top + 1) * rect.width
                val botArea = (rect.bottom - cut) * rect.width
                topArea >= minArea && botArea >= minArea
            }
            if (validCuts.isEmpty()) {
                out.add(rect)
                return
            }
            val cut = validCuts[rng.nextInt(validCuts.size)]
            partitionRect(rect.copy(bottom = cut), minArea, maxArea, difficulty, rng, out)
            partitionRect(rect.copy(top = cut + 1), minArea, maxArea, difficulty, rng, out)
        } else {
            val validCuts = (rect.left until rect.right).filter { cut ->
                val leftArea = rect.height * (cut - rect.left + 1)
                val rightArea = rect.height * (rect.right - cut)
                leftArea >= minArea && rightArea >= minArea
            }
            if (validCuts.isEmpty()) {
                out.add(rect)
                return
            }
            val cut = validCuts[rng.nextInt(validCuts.size)]
            partitionRect(rect.copy(right = cut), minArea, maxArea, difficulty, rng, out)
            partitionRect(rect.copy(left = cut + 1), minArea, maxArea, difficulty, rng, out)
        }
    }

    /**
     * Validates a live finger-drag selection on the grid.
     */
    fun validateDrag(
        start: Cell,
        end: Cell,
        puzzle: PuzzleLevel,
        placed: List<PlacedRect>
    ): DragValidation {
        val bounds = RectBounds(
            top = min(start.row, end.row),
            left = min(start.col, end.col),
            bottom = max(start.row, end.row),
            right = max(start.col, end.col)
        )

        if (placed.any { it.bounds.overlaps(bounds) }) {
            return DragValidation.Invalid("Overlaps existing rectangle")
        }

        val enclosedClues = puzzle.clues.filter { bounds.contains(it.cell) }
        return when {
            enclosedClues.isEmpty() -> DragValidation.Incomplete(bounds.area, null)
            enclosedClues.size > 1 -> DragValidation.Invalid("Contains multiple numbers")
            else -> {
                val clue = enclosedClues.first()
                when {
                    bounds.area == clue.targetArea -> DragValidation.Valid(clue, bounds.area)
                    bounds.area < clue.targetArea -> DragValidation.Incomplete(bounds.area, clue.targetArea)
                    else -> DragValidation.Invalid("Area ${bounds.area} exceeds ${clue.targetArea}")
                }
            }
        }
    }

    /**
     * Returns true when all N*N cells are covered by valid non-overlapping rectangles.
     */
    fun isBoardSolved(puzzle: PuzzleLevel, placed: List<PlacedRect>): Boolean =
        placed.sumOf { it.bounds.area } == puzzle.gridSize * puzzle.gridSize

    /**
     * Hint power-up: finds one solution rectangle that isn't placed yet.
     */
    fun getHintRect(puzzle: PuzzleLevel, placed: List<PlacedRect>): RectBounds? {
        val placedSet = placed.map { it.bounds }.toSet()
        return puzzle.solution.firstOrNull { it !in placedSet }
    }

    /**
     * Recommended par time in seconds for a puzzle.
     */
    fun getParTimeSeconds(gridSize: Int, difficulty: Difficulty, isBoss: Boolean, mode: GameMode): Int {
        val base = when (gridSize) {
            3 -> 30
            4 -> 60
            6 -> 150
            10 -> 360
            else -> 120
        }
        val diffMult = when (difficulty) {
            Difficulty.EASY -> 1.0f
            Difficulty.MEDIUM -> 1.15f
            Difficulty.HARD -> 1.3f
        }
        val modeMult = when {
            isBoss -> 0.75f
            mode == GameMode.TIME_ATTACK -> 0.8f
            else -> 1.0f
        }
        return (base * diffMult * modeMult).toInt().coerceAtLeast(20)
    }

    fun calculateStars(
        elapsedSeconds: Int,
        parSeconds: Int,
        mistakes: Int,
        hintsUsed: Int
    ): Int {
        if (mistakes == 0 && hintsUsed == 0 && elapsedSeconds <= parSeconds) return 3
        if (mistakes <= 1 && elapsedSeconds <= (parSeconds * 1.4f).toInt()) return 2
        return 1
    }

    fun calculateScore(
        gridSize: Int,
        difficulty: Difficulty,
        elapsedSeconds: Int,
        parSeconds: Int,
        mistakes: Int,
        maxCombo: Int,
        hintsUsed: Int
    ): Int {
        val base = gridSize * gridSize * 50 * (difficulty.ordinal + 1)
        val timeBonus = max(0, (parSeconds - elapsedSeconds) * 12)
        val comboBonus = maxCombo * 100
        val penalty = mistakes * 150 + hintsUsed * 100
        return max(100, base + timeBonus + comboBonus - penalty)
    }

    fun calculateCoinsEarned(stars: Int, isBoss: Boolean, isDaily: Boolean): Int {
        val base = stars * 15
        val bossBonus = if (isBoss) 75 else 0
        val dailyBonus = if (isDaily) 40 else 0
        return base + bossBonus + dailyBonus
    }
}
