// Game configuration
const CONFIG = {
    COLS: 10,
    TOTAL_ROWS: 40,
    INITIAL_BORDER_ROW: 20, // Top player has rows 0 to 19 initially
    BLOCK_SIZE: 25, // Pixels per block
};

// Colors
const COLOR_TOP_BG = '#ffffff';
const COLOR_BOTTOM_BG = '#000000';
const COLOR_TOP_BLOCK = '#000000';
const COLOR_BORDER = '#ff0000';

// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.COLS * CONFIG.BLOCK_SIZE;
canvas.height = CONFIG.TOTAL_ROWS * CONFIG.BLOCK_SIZE;

// UI Elements
const startMenu = document.getElementById('start-menu');
const gameOverScreen = document.getElementById('game-over-screen');
const btnStart = document.getElementById('btn-start');
const btnMenu = document.getElementById('btn-menu');
const playerTypeSelect = document.getElementById('player-type');

// Game State
const STATE_MENU = 'MENU';
const STATE_PLAYING = 'PLAYING';
const STATE_GAMEOVER = 'GAMEOVER';
let gameState = STATE_MENU;
let isAI = false;

// Board representation
let board = Array.from({ length: CONFIG.TOTAL_ROWS }, () => Array(CONFIG.COLS).fill(0));
let borderRow = CONFIG.INITIAL_BORDER_ROW;

// Tetrominoes definitions
const TETROMINOES = {
    'I': [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    'J': [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    'L': [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
    'O': [[1, 1], [1, 1]],
    'S': [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    'T': [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    'Z': [[1, 1, 0], [0, 1, 1], [0, 0, 0]]
};

const SHAPES = Object.keys(TETROMINOES);

// Current piece state
let currentPiece = null;
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;

// AI State
let aiTargetX = 0;
let aiTargetRotation = 0;
let aiCurrentRotation = 0;
let aiMoveTimer = 0;
const AI_ACTION_INTERVAL = 100; // ms per AI action

function createPiece() {
    const shapeType = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const shape = TETROMINOES[shapeType];
    const piece = {
        shape: shape,
        x: Math.floor(CONFIG.COLS / 2) - Math.floor(shape[0].length / 2),
        y: 0
    };
    
    aiCurrentRotation = 0;
    if (isAI) {
        calculateBestMove(piece);
    }
    return piece;
}

function resetGame() {
    board = Array.from({ length: CONFIG.TOTAL_ROWS }, () => Array(CONFIG.COLS).fill(0));
    borderRow = CONFIG.INITIAL_BORDER_ROW;
    dropInterval = 1000;
    isAI = playerTypeSelect.value === 'ai';
    currentPiece = createPiece();
    lastTime = performance.now();
    dropCounter = 0;
}

function setGameOver() {
    gameState = STATE_GAMEOVER;
    gameOverScreen.classList.remove('hidden');
}

btnStart.addEventListener('click', () => {
    startMenu.classList.add('hidden');
    gameState = STATE_PLAYING;
    resetGame();
    update(performance.now());
});

btnMenu.addEventListener('click', () => {
    gameOverScreen.classList.add('hidden');
    startMenu.classList.remove('hidden');
    gameState = STATE_MENU;
    // Clear canvas
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
});

// Check for collisions
function collide(piece, board, currentBorderRow) {
    for (let r = 0; r < piece.shape.length; r++) {
        for (let c = 0; c < piece.shape[r].length; c++) {
            if (piece.shape[r][c] !== 0) {
                let x = piece.x + c;
                let y = piece.y + r;
                if (x < 0 || x >= CONFIG.COLS || y >= currentBorderRow) {
                    return true;
                }
                if (y >= 0 && board[y][x] !== 0) {
                    return true;
                }
            }
        }
    }
    return false;
}

function rotateShape(shape) {
    return shape[0].map((_, index) =>
        shape.map(row => row[index]).reverse()
    );
}

function rotatePiece(piece) {
    return {
        ...piece,
        shape: rotateShape(piece.shape)
    };
}

function mergePiece(piece, targetBoard = board) {
    for (let r = 0; r < piece.shape.length; r++) {
        for (let c = 0; c < piece.shape[r].length; c++) {
            if (piece.shape[r][c] !== 0) {
                let y = piece.y + r;
                if (y >= 0) {
                    targetBoard[y][piece.x + c] = 1;
                }
            }
        }
    }
}

function clearLines() {
    let linesCleared = 0;
    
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
            board.splice(r, 1);
            board.pop();
            board.unshift(Array(CONFIG.COLS).fill(0));
            board.unshift(Array(CONFIG.COLS).fill(0));
            r += 2; 
        }
    }
    
    if (linesCleared > 0) {
        borderRow += linesCleared;
        if (borderRow > CONFIG.TOTAL_ROWS) {
            borderRow = CONFIG.TOTAL_ROWS;
        }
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
        if (collide(currentPiece, board, borderRow)) {
            setGameOver();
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
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].indexOf(event.key) > -1) {
        event.preventDefault();
    }
    
    if (gameState !== STATE_PLAYING || isAI) return;
    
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

// --- AI LOGIC ---

function getBoardScore(testBoard, testBorderRow) {
    let aggregateHeight = 0;
    let completeLines = 0;
    let holes = 0;
    let bumpiness = 0;
    
    let heights = new Array(CONFIG.COLS).fill(0);
    
    for (let c = 0; c < CONFIG.COLS; c++) {
        let foundBlock = false;
        for (let r = 0; r < testBorderRow; r++) {
            if (testBoard[r][c] !== 0) {
                if (!foundBlock) {
                    heights[c] = testBorderRow - r;
                    foundBlock = true;
                }
            } else if (foundBlock) {
                holes++;
            }
        }
    }
    
    aggregateHeight = heights.reduce((a, b) => a + b, 0);
    
    for (let c = 0; c < CONFIG.COLS - 1; c++) {
        bumpiness += Math.abs(heights[c] - heights[c+1]);
    }
    
    for (let r = 0; r < testBorderRow; r++) {
        let isFull = true;
        for (let c = 0; c < CONFIG.COLS; c++) {
            if (testBoard[r][c] === 0) {
                isFull = false;
                break;
            }
        }
        if (isFull) completeLines++;
    }
    
    return (completeLines * 76.0666) - (aggregateHeight * 5.10066) - (holes * 35.663) - (bumpiness * 1.84483);
}

function calculateBestMove(piece) {
    let bestScore = -Infinity;
    let bestX = piece.x;
    let bestRot = 0;
    
    for (let rot = 0; rot < 4; rot++) {
        let testPiece = { ...piece };
        for (let i = 0; i < rot; i++) {
            testPiece.shape = rotateShape(testPiece.shape);
        }
        
        for (let x = -2; x < CONFIG.COLS + 2; x++) {
            testPiece.x = x;
            testPiece.y = 0;
            
            if (collide(testPiece, board, borderRow)) {
                continue;
            }
            
            // Drop it down
            while (!collide(testPiece, board, borderRow)) {
                testPiece.y++;
            }
            testPiece.y--;
            
            // Copy board and evaluate
            let testBoard = board.map(row => [...row]);
            mergePiece(testPiece, testBoard);
            
            let score = getBoardScore(testBoard, borderRow);
            if (score > bestScore) {
                bestScore = score;
                bestX = testPiece.x;
                bestRot = rot;
            }
        }
    }
    
    aiTargetX = bestX;
    aiTargetRotation = bestRot;
}

function processAI(deltaTime) {
    aiMoveTimer += deltaTime;
    if (aiMoveTimer >= AI_ACTION_INTERVAL) {
        aiMoveTimer = 0;
        
        if (aiCurrentRotation < aiTargetRotation) {
            const rotated = rotatePiece(currentPiece);
            if (!collide(rotated, board, borderRow)) {
                currentPiece = rotated;
                aiCurrentRotation++;
            } else {
                // If we can't rotate, try to move to make space or just give up rotation
                aiCurrentRotation = aiTargetRotation; 
            }
            return;
        }
        
        if (currentPiece.x < aiTargetX) {
            movePiece(1);
        } else if (currentPiece.x > aiTargetX) {
            movePiece(-1);
        } else {
            // Drop down if correctly positioned
            pieceDrop();
        }
    }
}

// --- RENDERING ---

function drawBoard() {
    ctx.fillStyle = COLOR_TOP_BG;
    ctx.fillRect(0, 0, canvas.width, borderRow * CONFIG.BLOCK_SIZE);
    
    ctx.fillStyle = COLOR_BOTTOM_BG;
    ctx.fillRect(0, borderRow * CONFIG.BLOCK_SIZE, canvas.width, (CONFIG.TOTAL_ROWS - borderRow) * CONFIG.BLOCK_SIZE);
    
    ctx.fillStyle = COLOR_BORDER;
    ctx.fillRect(0, borderRow * CONFIG.BLOCK_SIZE - 2, canvas.width, 4);

    for (let r = 0; r < CONFIG.TOTAL_ROWS; r++) {
        for (let c = 0; c < CONFIG.COLS; c++) {
            if (board[r][c] === 1) {
                ctx.fillStyle = COLOR_TOP_BLOCK;
                ctx.fillRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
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
    if (gameState !== STATE_PLAYING) {
        requestAnimationFrame(update);
        return;
    }
    
    const deltaTime = time - lastTime;
    lastTime = time;
    
    if (isAI) {
        processAI(deltaTime);
        // Standard gravity for AI just in case, but usually AI hard drops or fast drops
        dropCounter += deltaTime;
        if (dropCounter > dropInterval * 2) { // slower passive gravity when AI controls
            pieceDrop();
        }
    } else {
        dropCounter += deltaTime;
        if (dropCounter > dropInterval) {
            pieceDrop();
        }
    }
    
    drawBoard();
    drawPiece();
    
    requestAnimationFrame(update);
}

// Clear canvas initially for menu
ctx.fillStyle = '#000';
ctx.fillRect(0, 0, canvas.width, canvas.height);
update();
