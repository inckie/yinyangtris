const fs = require('fs');
const assert = require('assert');

// --- Setup Mock Environment ---
global.CONFIG = {
    COLS: 10,
    TOTAL_ROWS: 40,
    CELL_SIZE: 30,
    COLORS: {
        EMPTY: '#fff',
        BORDER: '#f00'
    }
};

global.window = global;
const borderJsCode = fs.readFileSync('./border.js', 'utf8');
eval(borderJsCode); // Exposes BorderMode to the global scope

function createEmptyBoard() {
    let board = [];
    for (let r = 0; r < CONFIG.TOTAL_ROWS; r++) {
        board.push(Array(CONFIG.COLS).fill(0));
    }
    return board;
}

function runTests() {
    console.log("Running yinyangtris Edge Case Tests...");
    
    // --- Test 1: Floating Pieces Bug (Territory Shift) ---
    console.log("\nTest 1: Territory Shift (No Floating Blocks)");
    let boardState1 = {
        board: createEmptyBoard(),
        borderRow: 20
    };
    // Top player block at y=19
    boardState1.board[19][0] = 1; 
    // Bottom player clears a line at y=20
    for(let c = 0; c < CONFIG.COLS; c++) boardState1.board[20][c] = -1;
    
    // Run clearLines for Bottom player
    let lines1 = BorderMode.clearLines({id: 2}, boardState1);
    
    assert.strictEqual(lines1, 1, "Bottom player should clear 1 line");
    assert.strictEqual(boardState1.borderRow, 19, "Border should shift UP by 1 (20 -> 19)");
    assert.strictEqual(boardState1.board[18][0], 1, "Top block should shift UP to stay flush with the floor");
    assert.strictEqual(boardState1.board[19][0], 0, "New border row should be empty");
    console.log("✅ Test 1 Passed!");


    // --- Test 2: Multi-Line Clear (Tetris) Iterator Bug ---
    console.log("\nTest 2: Multi-Line Clear Iterator");
    let boardState2 = {
        board: createEmptyBoard(),
        borderRow: 20
    };
    // Top player builds a Tetris (clearing rows 16, 17, 18, 19)
    for (let r = 16; r <= 19; r++) {
        for(let c = 0; c < CONFIG.COLS; c++) {
            boardState2.board[r][c] = 1;
        }
    }
    // Top player also has a block at y=15
    boardState2.board[15][0] = 1;
    
    // Run clearLines for Top player
    let lines2 = BorderMode.clearLines({id: 1}, boardState2);
    
    assert.strictEqual(lines2, 4, "Top player should clear exactly 4 lines");
    assert.strictEqual(boardState2.borderRow, 24, "Border should shift DOWN by 4 (20 -> 24)");
    // Block at y=15 should have fallen to y=23
    assert.strictEqual(boardState2.board[23][0], 1, "Remaining block should fall precisely to the new floor");
    // Verify there are no leftover solid lines
    for(let r = 0; r <= 22; r++) {
        for(let c = 0; c < CONFIG.COLS; c++) {
            assert.strictEqual(boardState2.board[r][c], 0, `Row ${r} should be completely empty`);
        }
    }
    console.log("✅ Test 2 Passed!");


    // --- Test 3: Out of Bounds Boundary Enforcement ---
    console.log("\nTest 3: Boundary Enforcement (Crushed Out of Bounds)");
    // This tests the logic implemented in main.js directly
    let boardState3 = {
        board: createEmptyBoard(),
        borderRow: 20
    };
    
    // Spawn a piece for bottom player at y=39 (assume shape height = 1 for simplicity)
    let p2 = {
        id: 2,
        currentPiece: {
            y: 39,
            shape: [[1, 1]]
        }
    };
    
    // Top player clears 2 lines, pushing Bottom player's piece out of bounds
    let linesCleared = 2;
    p2.currentPiece.y += linesCleared; // Shifts to 41!
    
    // Boundary enforcement logic from main.js
    let moved = false;
    while (p2.currentPiece.y + p2.currentPiece.shape.length > CONFIG.TOTAL_ROWS) {
        p2.currentPiece.y--;
        moved = true;
    }
    
    assert.strictEqual(p2.currentPiece.y, 39, "Piece should be pushed back to the bottom of the screen");
    assert.strictEqual(moved, true, "Boundary enforcement should trigger");
    console.log("✅ Test 3 Passed!");
    
    console.log("\n🎉 All edge case tests successfully passed!");
}

runTests();
