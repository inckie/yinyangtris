// Game configuration
const CONFIG = {
    COLS: 10,
    TOTAL_ROWS: 40,
    INITIAL_BORDER_ROW: 20, // Top player has rows 0 to 19 initially
    BLOCK_SIZE: 25, // Pixels per block (made slightly bigger for better visibility)
};

// Colors
const COLOR_TOP_BG = '#ffffff';
const COLOR_BOTTOM_BG = '#000000';
const COLOR_TOP_BLOCK = '#000000';
const COLOR_BORDER = '#ff0000'; // Red border for visibility

// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.COLS * CONFIG.BLOCK_SIZE;
canvas.height = CONFIG.TOTAL_ROWS * CONFIG.BLOCK_SIZE;

// Board representation
// 0: empty, 1: top player block, -1: bottom player block (future)
let board = Array.from({ length: CONFIG.TOTAL_ROWS }, () => Array(CONFIG.COLS).fill(0));
let borderRow = CONFIG.INITIAL_BORDER_ROW; // The index of the first row of the bottom player's territory

// Tetrominoes definitions
const TETROMINOES = {
    'I': [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ],
    'J': [
        [1, 0, 0],
        [1, 1, 1],
        [0, 0, 0]
    ],
    'L': [
        [0, 0, 1],
        [1, 1, 1],
        [0, 0, 0]
    ],
    'O': [
        [1, 1],
        [1, 1]
    ],
    'S': [
        [0, 1, 1],
        [1, 1, 0],
        [0, 0, 0]
    ],
    'T': [
        [0, 1, 0],
        [1, 1, 1],
        [0, 0, 0]
    ],
    'Z': [
        [1, 1, 0],
        [0, 1, 1],
        [0, 0, 0]
    ]
};

const SHAPES = Object.keys(TETROMINOES);

// Current piece state
let currentPiece = null;
let dropCounter = 0;
let dropInterval = 1000; // Drop every 1 second initially
let lastTime = 0;

function createPiece() {
    const shapeType = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const shape = TETROMINOES[shapeType];
    return {
        shape: shape,
        x: Math.floor(CONFIG.COLS / 2) - Math.floor(shape[0].length / 2),
        y: 0
    };
}

function resetGame() {
    board = Array.from({ length: CONFIG.TOTAL_ROWS }, () => Array(CONFIG.COLS).fill(0));
    borderRow = CONFIG.INITIAL_BORDER_ROW;
    currentPiece = createPiece();
    lastTime = 0;
    dropCounter = 0;
}

// Check for collisions
function collide(piece, board, currentBorderRow) {
    for (let r = 0; r < piece.shape.length; r++) {
        for (let c = 0; c < piece.shape[r].length; c++) {
            if (piece.shape[r][c] !== 0) {
                let x = piece.x + c;
                let y = piece.y + r;
                
                // Check boundaries
                if (x < 0 || x >= CONFIG.COLS || y >= currentBorderRow) {
                    return true;
                }
                
                // Check other blocks
                if (y >= 0 && board[y][x] !== 0) {
                    return true;
                }
            }
        }
    }
    return false;
}

function rotatePiece(piece) {
    const rotated = piece.shape[0].map((_, index) =>
        piece.shape.map(row => row[index]).reverse()
    );
    return {
        ...piece,
        shape: rotated
    };
}

function mergePiece(piece) {
    for (let r = 0; r < piece.shape.length; r++) {
        for (let c = 0; c < piece.shape[r].length; c++) {
            if (piece.shape[r][c] !== 0) {
                let y = piece.y + r;
                if (y >= 0) {
                    board[y][piece.x + c] = 1; // 1 for top player
                }
            }
        }
    }
}

function clearLines() {
    let linesCleared = 0;
    
    // We only check rows above the border
    for (let r = borderRow - 1; r >= 0; r--) {
        let isFull = true;
        for (let c = 0; c < CONFIG.COLS; c++) {
            if (board[r][c] === 0) {
                isFull = false;
                break;
            }
        }
        
        if (isFull) {
            linesCleared++;
            // Remove the full row
            board.splice(r, 1);
            
            // Remove the very bottom row of the board to make room for the push
            board.pop();
            
            // Add TWO empty rows at the top
            // 1 for the normal line clear (blocks above fall down)
            // 1 for the border shift (whole top area shifts down into enemy territory)
            board.unshift(Array(CONFIG.COLS).fill(0));
            board.unshift(Array(CONFIG.COLS).fill(0));
            
            // Because we unshifted two rows, everything above `r` (and the next row we need to check)
            // got pushed down by 2 indices. We adjust `r` so the loop checks the correct next row.
            r += 2; 
        }
    }
    
    if (linesCleared > 0) {
        // Shift border down
        borderRow += linesCleared;
        // Limit border to max height just in case
        if (borderRow > CONFIG.TOTAL_ROWS) {
            borderRow = CONFIG.TOTAL_ROWS;
        }
        // Speed up slightly
        dropInterval = Math.max(100, dropInterval * 0.95);
    }
}

function pieceDrop() {
    currentPiece.y++;
    if (collide(currentPiece, board, borderRow)) {
        currentPiece.y--;
        mergePiece(currentPiece);
        clearLines();
        currentPiece = createPiece();
        // Check game over
        if (collide(currentPiece, board, borderRow)) {
            // Game Over (Top player area filled)
            resetGame();
        }
    }
    dropCounter = 0;
}

function movePiece(dir) {
    currentPiece.x += dir;
    if (collide(currentPiece, board, borderRow)) {
        currentPiece.x -= dir;
    }
}

// Input handling
document.addEventListener('keydown', event => {
    // Prevent default scrolling for arrow keys
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].indexOf(event.key) > -1) {
        event.preventDefault();
    }
    
    switch(event.key) {
        case 'ArrowLeft':
            movePiece(-1);
            break;
        case 'ArrowRight':
            movePiece(1);
            break;
        case 'ArrowDown':
            pieceDrop();
            break;
        case 'ArrowUp':
            const rotated = rotatePiece(currentPiece);
            if (!collide(rotated, board, borderRow)) {
                currentPiece = rotated;
            }
            break;
    }
});

// Rendering
function drawBoard() {
    // Fill top player area
    ctx.fillStyle = COLOR_TOP_BG;
    ctx.fillRect(0, 0, canvas.width, borderRow * CONFIG.BLOCK_SIZE);
    
    // Fill bottom player area
    ctx.fillStyle = COLOR_BOTTOM_BG;
    ctx.fillRect(0, borderRow * CONFIG.BLOCK_SIZE, canvas.width, (CONFIG.TOTAL_ROWS - borderRow) * CONFIG.BLOCK_SIZE);
    
    // Draw Border
    ctx.fillStyle = COLOR_BORDER;
    ctx.fillRect(0, borderRow * CONFIG.BLOCK_SIZE - 2, canvas.width, 4);

    // Draw blocks
    for (let r = 0; r < CONFIG.TOTAL_ROWS; r++) {
        for (let c = 0; c < CONFIG.COLS; c++) {
            if (board[r][c] === 1) {
                ctx.fillStyle = COLOR_TOP_BLOCK;
                ctx.fillRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
                // Draw white grid lines over black blocks
                ctx.strokeStyle = COLOR_TOP_BG; 
                ctx.strokeRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
            }
        }
    }
}

function drawPiece() {
    if (!currentPiece) return;
    ctx.fillStyle = COLOR_TOP_BLOCK;
    ctx.strokeStyle = COLOR_TOP_BG;
    for (let r = 0; r < currentPiece.shape.length; r++) {
        for (let c = 0; c < currentPiece.shape[r].length; c++) {
            if (currentPiece.shape[r][c] !== 0) {
                let px = (currentPiece.x + c) * CONFIG.BLOCK_SIZE;
                let py = (currentPiece.y + r) * CONFIG.BLOCK_SIZE;
                ctx.fillRect(px, py, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
                ctx.strokeRect(px, py, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
            }
        }
    }
}

function update(time = 0) {
    const deltaTime = time - lastTime;
    lastTime = time;
    
    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
        pieceDrop();
    }
    
    drawBoard();
    drawPiece();
    
    requestAnimationFrame(update);
}

// Start game
resetGame();
update();
