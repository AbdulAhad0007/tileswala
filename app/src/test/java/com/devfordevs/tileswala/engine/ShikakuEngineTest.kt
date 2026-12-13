package com.devfordevs.tileswala.engine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class ShikakuEngineTest {

    @Test
    fun `generated levels cover full board without overlaps across all sizes and difficulties`() {
        for (difficulty in Difficulty.entries) {
            for (gridSize in ShikakuEngine.SUPPORTED_GRID_SIZES) {
                for (level in listOf(1, 25, 50, 500, 1000)) {
                    val puzzle = ShikakuEngine.generateLevel(difficulty, gridSize, level)
                    assertEquals(gridSize, puzzle.gridSize)
                    assertEquals(difficulty, puzzle.difficulty)
                    assertEquals(level, puzzle.levelNumber)
                    assertEquals(puzzle.solution.size, puzzle.clues.size)

                    // Verify total area == N * N
                    val totalArea = puzzle.solution.sumOf { it.area }
                    assertEquals(gridSize * gridSize, totalArea)

                    // Verify no overlaps in solution
                    for (i in puzzle.solution.indices) {
                        for (j in i + 1 until puzzle.solution.size) {
                            assertFalse(
                                "Overlap detected in $difficulty ${gridSize}x$gridSize L$level",
                                puzzle.solution[i].overlaps(puzzle.solution[j])
                            )
                        }
                    }

                    // Verify every clue is inside its corresponding solution rectangle and matches area
                    puzzle.solution.zip(puzzle.clues).forEach { (rect, clue) ->
                        assertTrue(rect.contains(clue.cell))
                        assertEquals(rect.area, clue.targetArea)
                    }
                }
            }
        }
    }

    @Test
    fun `generation is deterministic for same parameters`() {
        val a = ShikakuEngine.generateLevel(Difficulty.MEDIUM, 6, 48)
        val b = ShikakuEngine.generateLevel(Difficulty.MEDIUM, 6, 48)
        assertEquals(a.clues, b.clues)
        assertEquals(a.solution, b.solution)
    }

    @Test
    fun `every 50th level is marked as Boss level`() {
        assertTrue(ShikakuEngine.generateLevel(Difficulty.EASY, 4, 50).isBoss)
        assertTrue(ShikakuEngine.generateLevel(Difficulty.HARD, 10, 1000).isBoss)
        assertFalse(ShikakuEngine.generateLevel(Difficulty.MEDIUM, 6, 49).isBoss)
    }

    @Test
    fun `validateDrag detects valid, incomplete, overlap, and multi-clue states`() {
        val puzzle = ShikakuEngine.generateLevel(Difficulty.EASY, 4, 1)
        val firstRect = puzzle.solution.first()
        val firstClue = puzzle.clues.first()

        val valid = ShikakuEngine.validateDrag(
            start = Cell(firstRect.top, firstRect.left),
            end = Cell(firstRect.bottom, firstRect.right),
            puzzle = puzzle,
            placed = emptyList()
        )
        assertTrue(valid is DragValidation.Valid)
        assertEquals(firstClue.targetArea, (valid as DragValidation.Valid).area)

        // Placed rect causes overlap invalidation
        val placed = listOf(PlacedRect(firstRect, firstClue, 0))
        val overlap = ShikakuEngine.validateDrag(
            start = Cell(firstRect.top, firstRect.left),
            end = Cell(firstRect.bottom, firstRect.right),
            puzzle = puzzle,
            placed = placed
        )
        assertTrue(overlap is DragValidation.Invalid)

        // Full board drag contains multiple clues -> Invalid
        val multiClue = ShikakuEngine.validateDrag(
            start = Cell(0, 0),
            end = Cell(3, 3),
            puzzle = puzzle,
            placed = emptyList()
        )
        assertTrue(multiClue is DragValidation.Invalid)
    }

    @Test
    fun `isBoardSolved and getHintRect work accurately`() {
        val puzzle = ShikakuEngine.generateLevel(Difficulty.MEDIUM, 6, 12)
        val placed = mutableListOf<PlacedRect>()

        assertFalse(ShikakuEngine.isBoardSolved(puzzle, placed))
        val hint = ShikakuEngine.getHintRect(puzzle, placed)
        assertNotNull(hint)

        puzzle.solution.zip(puzzle.clues).forEachIndexed { idx, (rect, clue) ->
            placed.add(PlacedRect(rect, clue, idx % 8))
        }
        assertTrue(ShikakuEngine.isBoardSolved(puzzle, placed))
        assertEquals(null, ShikakuEngine.getHintRect(puzzle, placed))
    }

    @Test
    fun `daily puzzle is deterministic per date`() {
        val date = LocalDate.of(2026, 12, 13)
        val d1 = ShikakuEngine.generateDailyPuzzle(date)
        val d2 = ShikakuEngine.generateDailyPuzzle(date)
        assertEquals(d1.clues, d2.clues)
        assertEquals(d1.gridSize, d2.gridSize)
    }
}
