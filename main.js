// Game configuration
const CONFIG = {
    COLS: 10,
    TOTAL_ROWS: 40,
    INITIAL_BORDER_ROW: 20, 
    BLOCK_SIZE: 25, 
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
const gameModeSelect = document.getElementById('game-mode');

// Game State
const STATE_MENU = 'MENU';
const STATE_PLAYING = 'PLAYING';
const STATE_GAMEOVER = 'GAMEOVER';
let gameState = STATE_MENU;

let boardState = {
    board: [],
    borderRow: CONFIG.INITIAL_BORDER_ROW
};
let players = [];
let lastTime = 0;
let currentGameMode = 'border'; 

function getActiveMode() {
    return currentGameMode === 'noborder' ? window.NoBorderMode : window.BorderMode;
}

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
const AI_ACTION_INTERVAL = 100;

window.CONFIG = CONFIG;
window.rotateShape = function(shape) {
    return shape[0].map((_, index) =>
        shape.map(row => row[index]).reverse()
    );
}

function rotatePiece(piece) {
    return {
        ...piece,
        shape: window.rotateShape(piece.shape)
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
window.mergePiece = mergePiece; // export for AI calculateBestMove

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
    currentGameMode = gameModeSelect.value;
    
    if (currentGameMode === 'noborder') {
        boardState.board = Array.from({ length: CONFIG.TOTAL_ROWS }, (_, r) => 
            Array(CONFIG.COLS).fill(r < CONFIG.INITIAL_BORDER_ROW ? 0 : 1)
        );
    } else {
        boardState.board = Array.from({ length: CONFIG.TOTAL_ROWS }, () => Array(CONFIG.COLS).fill(0));
    }
    
    boardState.borderRow = CONFIG.INITIAL_BORDER_ROW;
    
    players = [
        {
            id: 1, // Top player
            isAI: playerTypeSelect.value === 'ai',
            dropCounter: 0,
            dropInterval: 1000,
            currentPiece: null,
            ai: { targetX: 0, targetRotation: 0, currentRotation: 0, moveTimer: 0 },
            gravity: 1,
            boardValue: currentGameMode === 'noborder' ? 2 : 1 // 2 for Placed Black
        },
        {
            id: 2, // Bottom player
            isAI: true,
            dropCounter: 0,
            dropInterval: 1000,
            currentPiece: null,
            ai: { targetX: 0, targetRotation: 0, currentRotation: 0, moveTimer: 0 },
            gravity: -1,
            boardValue: currentGameMode === 'noborder' ? 3 : -1 // 3 for Placed White, -1 in Border
        }
    ];
    
    players[0].currentPiece = createPiece(players[0]);
    players[1].currentPiece = createPiece(players[1]);
    
    debugStates.length = 0;
    logDebugState();
    
    lastTime = performance.now();
}

function setGameOver(reason = "Game Over") {
    gameState = STATE_GAMEOVER;
    const gameOverScreen = document.getElementById('game-over-screen');
    const header = gameOverScreen.querySelector('h1');
    header.innerHTML = `Game Over<br><span style="font-size: 0.5em;">${reason}</span>`;
    gameOverScreen.classList.remove('hidden');
    logDebugState();
}

btnStart.addEventListener('click', () => {
    startMenu.classList.add('hidden');
    gameState = STATE_PLAYING;
    resetGame();
    update(performance.now());
});

const debugStates = [];

function logDebugState() {
    if (debugStates.length >= 4) debugStates.shift();
    debugStates.push({
        time: Date.now(),
        borderRow: boardState.borderRow,
        p1Piece: players[0] && players[0].currentPiece ? { x: players[0].currentPiece.x, y: players[0].currentPiece.y, shape: players[0].currentPiece.shape } : null,
        p2Piece: players[1] && players[1].currentPiece ? { x: players[1].currentPiece.x, y: players[1].currentPiece.y, shape: players[1].currentPiece.shape } : null,
        board: boardState.board.map(r => [...r])
    });
}

document.getElementById('btn-copy-debug').addEventListener('click', () => {
    navigator.clipboard.writeText(JSON.stringify(debugStates, null, 2))
        .then(() => alert('Debug states copied to clipboard!'))
        .catch(err => alert('Failed to copy: ' + err));
});

btnMenu.addEventListener('click', () => {
    gameOverScreen.classList.add('hidden');
    startMenu.classList.remove('hidden');
    gameState = STATE_MENU;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
});

function pieceDrop(player) {
    logDebugState();
    player.currentPiece.y += player.gravity;
    if (getActiveMode().collide(player.currentPiece, boardState.board, player, boardState.borderRow)) {
        player.currentPiece.y -= player.gravity;
        
        if (getActiveMode().collide(player.currentPiece, boardState.board, player, boardState.borderRow)) {
             setGameOver(`Double collide on pieceDrop. Player: ${player.id}`);
             return;
        }

        mergePiece(player.currentPiece, boardState.board, player);
        let lines = getActiveMode().clearLines(player, boardState);
        if (lines > 0) {
            player.dropInterval = Math.max(100, player.dropInterval * 0.95);
            
            if (document.getElementById('game-mode').value === 'border') {
                players.forEach(p => {
                    if (p.currentPiece) {
                        if (player.id === 1) {
                            p.currentPiece.y += lines; // Board shifted down
                        } else {
                            p.currentPiece.y -= lines; // Board shifted up
                        }
                        
                        let moved = false;
                        if (p.id === 1) {
                            while (p.currentPiece.y < 0) {
                                p.currentPiece.y++;
                                moved = true;
                            }
                        } else {
                            while (p.currentPiece.y + p.currentPiece.shape.length > CONFIG.TOTAL_ROWS) {
                                p.currentPiece.y--;
                                moved = true;
                            }
                        }
                        
                        if (moved && getActiveMode().collide(p.currentPiece, boardState.board, p, boardState.borderRow)) {
                            setGameOver(`Piece pushed out of bounds into stack. Player: ${p.id}`);
                        }
                    }
                });
            }
            
            if (boardState.borderRow >= CONFIG.TOTAL_ROWS || boardState.borderRow <= 0) {
                setGameOver(`Border reached bound. Player: ${player.id}, Row: ${boardState.borderRow}`);
            }
        }
        player.currentPiece = createPiece(player);
        if (getActiveMode().collide(player.currentPiece, boardState.board, player, boardState.borderRow)) {
            setGameOver(`Collide on spawn. Player: ${player.id}`);
        }
    }
    player.dropCounter = 0;
}

function movePiece(dir, player) {
    player.currentPiece.x += dir;
    if (getActiveMode().collide(player.currentPiece, boardState.board, player, boardState.borderRow)) {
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
    if (p1.isAI) return;
    
    switch(event.key) {
        case 'ArrowLeft': movePiece(-1, p1); break;
        case 'ArrowRight': movePiece(1, p1); break;
        case 'ArrowDown': pieceDrop(p1); break;
        case 'ArrowUp':
            const rotated = rotatePiece(p1.currentPiece);
            if (!getActiveMode().collide(rotated, boardState.board, p1, boardState.borderRow)) {
                p1.currentPiece = rotated;
            }
            break;
    }
});

// --- AI LOGIC ---

function calculateBestMove(piece, player) {
    let bestScore = -Infinity;
    let bestX = piece.x;
    let bestRot = 0;
    
    for (let rot = 0; rot < 4; rot++) {
        for (let x = -2; x < CONFIG.COLS + 2; x++) {
            let testPiece = { ...piece };
            for (let i = 0; i < rot; i++) {
                testPiece.shape = window.rotateShape(testPiece.shape);
            }
            
            if (player.id === 2) {
                 testPiece.y = CONFIG.TOTAL_ROWS - testPiece.shape.length;
            } else {
                 testPiece.y = 0;
            }

            testPiece.x = x;
            if (getActiveMode().collide(testPiece, boardState.board, player, boardState.borderRow)) continue;
            
            while (!getActiveMode().collide(testPiece, boardState.board, player, boardState.borderRow)) {
                testPiece.y += player.gravity;
            }
            testPiece.y -= player.gravity;
            
            let testBoard = boardState.board.map(row => [...row]);
            mergePiece(testPiece, testBoard, player);
            
            let score = getActiveMode().getBoardScore(testBoard, player, boardState.borderRow);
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
            
            if (!getActiveMode().collide(rotated, boardState.board, player, boardState.borderRow)) {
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
    let topBgHeight = (currentGameMode === 'border' ? boardState.borderRow : CONFIG.INITIAL_BORDER_ROW) * CONFIG.BLOCK_SIZE;
    
    ctx.fillStyle = COLOR_TOP_BG;
    ctx.fillRect(0, 0, canvas.width, topBgHeight);
    
    ctx.fillStyle = COLOR_BOTTOM_BG;
    ctx.fillRect(0, topBgHeight, canvas.width, canvas.height - topBgHeight);
    
    if (currentGameMode === 'border') {
        ctx.fillStyle = COLOR_BORDER;
        ctx.fillRect(0, boardState.borderRow * CONFIG.BLOCK_SIZE - 2, canvas.width, 4);
    }

    for (let r = 0; r < CONFIG.TOTAL_ROWS; r++) {
        for (let c = 0; c < CONFIG.COLS; c++) {
            if (currentGameMode === 'noborder') {
                if (boardState.board[r][c] === 2) { // Placed Black
                    ctx.fillStyle = '#000000';
                    ctx.fillRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
                    ctx.strokeStyle = '#ffffff'; 
                    ctx.strokeRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
                } else if (boardState.board[r][c] === 3) { // Placed White
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
                    ctx.strokeStyle = '#000000'; 
                    ctx.strokeRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
                }
                // 0 (White Bg) and 1 (Black Bg) are drawn by the background rects above.
            } else {
                if (boardState.board[r][c] === 1) {
                    ctx.fillStyle = '#000000';
                    ctx.fillRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
                    ctx.strokeStyle = '#ffffff'; 
                    ctx.strokeRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
                } else if (boardState.board[r][c] === -1) {
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
                    ctx.strokeStyle = '#000000'; 
                    ctx.strokeRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
                }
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
