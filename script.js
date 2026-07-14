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

// Board representation
let board = Array.from({ length: CONFIG.TOTAL_ROWS }, () => Array(CONFIG.COLS).fill(0));
let borderRow = CONFIG.INITIAL_BORDER_ROW;
let players = [];
let lastTime = 0;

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
const AI_ACTION_INTERVAL = 100; // ms per AI action

function createPiece(player) {
    const shapeType = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const shape = TETROMINOES[shapeType];
    const piece = {
        shape: shape,
        x: Math.floor(CONFIG.COLS / 2) - Math.floor(shape[0].length / 2),
        y: player.id === 1 ? 0 : CONFIG.TOTAL_ROWS - shape.length
    };
    
    player.ai.currentRotation = 0;
    if (player.isAI) {
        calculateBestMove(piece, player);
    }
    return piece;
}

function resetGame() {
    board = Array.from({ length: CONFIG.TOTAL_ROWS }, () => Array(CONFIG.COLS).fill(0));
    borderRow = CONFIG.INITIAL_BORDER_ROW;
    
    players = [
        {
            id: 1, // Top player
            isAI: playerTypeSelect.value === 'ai',
            dropCounter: 0,
            dropInterval: 1000,
            currentPiece: null,
            ai: { targetX: 0, targetRotation: 0, currentRotation: 0, moveTimer: 0 },
            gravity: 1,
            boardValue: 1
        },
        {
            id: 2, // Bottom player
            isAI: true,
            dropCounter: 0,
            dropInterval: 1000,
            currentPiece: null,
            ai: { targetX: 0, targetRotation: 0, currentRotation: 0, moveTimer: 0 },
            gravity: -1,
            boardValue: -1
        }
    ];
    
    players[0].currentPiece = createPiece(players[0]);
    players[1].currentPiece = createPiece(players[1]);
    
    lastTime = performance.now();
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
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
});

// Check for collisions
function collide(piece, targetBoard, player) {
    for (let r = 0; r < piece.shape.length; r++) {
        for (let c = 0; c < piece.shape[r].length; c++) {
            if (piece.shape[r][c] !== 0) {
                let x = piece.x + c;
                let y = piece.y + r;
                
                if (x < 0 || x >= CONFIG.COLS) return true;
                
                if (player.id === 1) {
                    if (y < 0 || y >= borderRow) return true;
                } else {
                    if (y < borderRow || y >= CONFIG.TOTAL_ROWS) return true;
                }
                
                if (y >= 0 && y < CONFIG.TOTAL_ROWS && targetBoard[y][x] !== 0) {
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

function mergePiece(piece, targetBoard, player) {
    for (let r = 0; r < piece.shape.length; r++) {
        for (let c = 0; c < piece.shape[r].length; c++) {
            if (piece.shape[r][c] !== 0) {
                let y = piece.y + r;
                if (y >= 0 && y < CONFIG.TOTAL_ROWS) {
                    targetBoard[y][piece.x + c] = player.boardValue;
                }
            }
        }
    }
}

function clearLines(player) {
    let linesCleared = 0;
    
    if (player.id === 1) {
        for (let r = borderRow - 1; r >= 0; r--) {
            let isFull = true;
            for (let c = 0; c < CONFIG.COLS; c++) {
                if (board[r][c] === 0) {
                    isFull = false; break;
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
            if (borderRow > CONFIG.TOTAL_ROWS) borderRow = CONFIG.TOTAL_ROWS;
            player.dropInterval = Math.max(100, player.dropInterval * 0.95);
            if (borderRow >= CONFIG.TOTAL_ROWS) setGameOver();
        }
    } else {
        // Player 2
        for (let r = borderRow; r < CONFIG.TOTAL_ROWS; r++) {
            let isFull = true;
            for (let c = 0; c < CONFIG.COLS; c++) {
                if (board[r][c] === 0) {
                    isFull = false; break;
                }
            }
            if (isFull) {
                linesCleared++;
                board.splice(r, 1);
                board.shift();
                board.push(Array(CONFIG.COLS).fill(0));
                board.push(Array(CONFIG.COLS).fill(0));
                r -= 2;
            }
        }
        if (linesCleared > 0) {
            borderRow -= linesCleared;
            if (borderRow < 0) borderRow = 0;
            player.dropInterval = Math.max(100, player.dropInterval * 0.95);
            if (borderRow <= 0) setGameOver();
        }
    }
}

function pieceDrop(player) {
    player.currentPiece.y += player.gravity;
    if (collide(player.currentPiece, board, player)) {
        player.currentPiece.y -= player.gravity;
        mergePiece(player.currentPiece, board, player);
        clearLines(player);
        player.currentPiece = createPiece(player);
        if (collide(player.currentPiece, board, player)) {
            setGameOver();
        }
    }
    player.dropCounter = 0;
}

function movePiece(dir, player) {
    player.currentPiece.x += dir;
    if (collide(player.currentPiece, board, player)) {
        player.currentPiece.x -= dir;
    }
}

// Input handling
document.addEventListener('keydown', event => {
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].indexOf(event.key) > -1) {
        event.preventDefault();
    }
    if (gameState !== STATE_PLAYING) return;
    
    const p1 = players[0];
    if (p1.isAI) return; // Only human input for p1
    
    switch(event.key) {
        case 'ArrowLeft': movePiece(-1, p1); break;
        case 'ArrowRight': movePiece(1, p1); break;
        case 'ArrowDown': pieceDrop(p1); break;
        case 'ArrowUp':
            const rotated = rotatePiece(p1.currentPiece);
            if (!collide(rotated, board, p1)) {
                p1.currentPiece = rotated;
            }
            break;
    }
});

// --- AI LOGIC ---

function getBoardScore(testBoard, player, currentBorderRow) {
    let aggregateHeight = 0;
    let completeLines = 0;
    let holes = 0;
    let bumpiness = 0;
    let heights = new Array(CONFIG.COLS).fill(0);
    
    if (player.id === 1) {
        for (let c = 0; c < CONFIG.COLS; c++) {
            let foundBlock = false;
            for (let r = 0; r < currentBorderRow; r++) {
                if (testBoard[r][c] !== 0) {
                    if (!foundBlock) {
                        heights[c] = currentBorderRow - r;
                        foundBlock = true;
                    }
                } else if (foundBlock) {
                    holes++;
                }
            }
        }
        for (let r = 0; r < currentBorderRow; r++) {
            let isFull = true;
            for (let c = 0; c < CONFIG.COLS; c++) {
                if (testBoard[r][c] === 0) { isFull = false; break; }
            }
            if (isFull) completeLines++;
        }
    } else {
        for (let c = 0; c < CONFIG.COLS; c++) {
            let foundBlock = false;
            for (let r = CONFIG.TOTAL_ROWS - 1; r >= currentBorderRow; r--) {
                if (testBoard[r][c] !== 0) {
                    if (!foundBlock) {
                        heights[c] = r - currentBorderRow + 1;
                        foundBlock = true;
                    }
                } else if (foundBlock) {
                    holes++;
                }
            }
        }
        for (let r = currentBorderRow; r < CONFIG.TOTAL_ROWS; r++) {
            let isFull = true;
            for (let c = 0; c < CONFIG.COLS; c++) {
                if (testBoard[r][c] === 0) { isFull = false; break; }
            }
            if (isFull) completeLines++;
        }
    }
    
    aggregateHeight = heights.reduce((a, b) => a + b, 0);
    for (let c = 0; c < CONFIG.COLS - 1; c++) {
        bumpiness += Math.abs(heights[c] - heights[c+1]);
    }
    
    return (completeLines * 76.0666) - (aggregateHeight * 5.10066) - (holes * 35.663) - (bumpiness * 1.84483);
}

function calculateBestMove(piece, player) {
    let bestScore = -Infinity;
    let bestX = piece.x;
    let bestRot = 0;
    
    for (let rot = 0; rot < 4; rot++) {
        let testPiece = { ...piece };
        for (let i = 0; i < rot; i++) {
            testPiece.shape = rotateShape(testPiece.shape);
        }
        
        if (player.id === 2) {
             testPiece.y = CONFIG.TOTAL_ROWS - testPiece.shape.length;
        }

        for (let x = -2; x < CONFIG.COLS + 2; x++) {
            testPiece.x = x;
            if (collide(testPiece, board, player)) continue;
            
            while (!collide(testPiece, board, player)) {
                testPiece.y += player.gravity;
            }
            testPiece.y -= player.gravity;
            
            let testBoard = board.map(row => [...row]);
            mergePiece(testPiece, testBoard, player);
            
            let score = getBoardScore(testBoard, player, borderRow);
            if (score > bestScore) {
                bestScore = score;
                bestX = testPiece.x;
                bestRot = rot;
            }
        }
    }
    
    player.ai.targetX = bestX;
    player.ai.targetRotation = bestRot;
}

function processAI(deltaTime, player) {
    player.ai.moveTimer += deltaTime;
    if (player.ai.moveTimer >= AI_ACTION_INTERVAL) {
        player.ai.moveTimer = 0;
        
        if (player.ai.currentRotation < player.ai.targetRotation) {
            const rotated = rotatePiece(player.currentPiece);
            if (player.id === 2 && rotated.y + rotated.shape.length > CONFIG.TOTAL_ROWS) {
                rotated.y = CONFIG.TOTAL_ROWS - rotated.shape.length;
            }
            
            if (!collide(rotated, board, player)) {
                player.currentPiece = rotated;
                player.ai.currentRotation++;
            } else {
                player.ai.currentRotation = player.ai.targetRotation; 
            }
            return;
        }
        
        if (player.currentPiece.x < player.ai.targetX) {
            movePiece(1, player);
        } else if (player.currentPiece.x > player.ai.targetX) {
            movePiece(-1, player);
        } else {
            pieceDrop(player);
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
                ctx.fillStyle = '#000000';
                ctx.fillRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
                ctx.strokeStyle = '#ffffff'; 
                ctx.strokeRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
            } else if (board[r][c] === -1) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
                ctx.strokeStyle = '#000000'; 
                ctx.strokeRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
            }
        }
    }
}

function drawPiece(player) {
    if (!player.currentPiece) return;
    if (player.id === 1) {
        ctx.fillStyle = '#000000';
        ctx.strokeStyle = '#ffffff';
    } else {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
    }
    for (let r = 0; r < player.currentPiece.shape.length; r++) {
        for (let c = 0; c < player.currentPiece.shape[r].length; c++) {
            if (player.currentPiece.shape[r][c] !== 0) {
                let px = (player.currentPiece.x + c) * CONFIG.BLOCK_SIZE;
                let py = (player.currentPiece.y + r) * CONFIG.BLOCK_SIZE;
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
    
    players.forEach(player => {
        if (player.isAI) {
            processAI(deltaTime, player);
            player.dropCounter += deltaTime;
            if (player.dropCounter > player.dropInterval * 2) { 
                pieceDrop(player);
            }
        } else {
            player.dropCounter += deltaTime;
            if (player.dropCounter > player.dropInterval) {
                pieceDrop(player);
            }
        }
    });
    
    drawBoard();
    players.forEach(player => drawPiece(player));
    
    requestAnimationFrame(update);
}

// Clear canvas initially for menu
ctx.fillStyle = '#000';
ctx.fillRect(0, 0, canvas.width, canvas.height);
update();
