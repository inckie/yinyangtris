window.NoBorderMode = {
    collide: function(piece, targetBoard, player, borderRow) {
        let stopValues;
        if (player.id === 1) { // Top Player (Black)
            stopValues = [1, 2]; // Black Bg, Placed Black
        } else { // Bottom Player (White)
            stopValues = [0, 3]; // White Bg, Placed White
        }

        for (let r = 0; r < piece.shape.length; r++) {
            for (let c = 0; c < piece.shape[r].length; c++) {
                if (piece.shape[r][c] !== 0) {
                    let x = piece.x + c;
                    let y = piece.y + r;
                    
                    if (x < 0 || x >= CONFIG.COLS) return true;
                    if (y < 0 || y >= CONFIG.TOTAL_ROWS) return true;
                    
                    if (y >= 0 && y < CONFIG.TOTAL_ROWS) {
                        // Stop when hitting the background of our color, or our own placed blocks
                        if (stopValues.includes(targetBoard[y][x])) {
                            return true;
                        }
                    }
                }
            }
        }
        return false;
    },

    clearLines: function(player, boardState) {
        let linesCleared = 0;
        
        let solidValue = player.boardValue; // 2 for Top, 3 for Bottom
        let emptyBgValue = player.id === 1 ? 0 : 1; // 0 (White Bg) for Top, 1 (Black Bg) for Bottom
        
        if (player.id === 1) {
            // Top player clears rows that become fully 2 (Placed Black)
            for (let r = CONFIG.TOTAL_ROWS - 1; r >= 0; r--) {
                let isFull = true;
                for (let c = 0; c < CONFIG.COLS; c++) {
                    if (boardState.board[r][c] !== solidValue) {
                        isFull = false; break;
                    }
                }
                if (isFull) {
                    linesCleared++;
                    boardState.board.splice(r, 1);
                    boardState.board.unshift(Array(CONFIG.COLS).fill(emptyBgValue));
                    r++; // Recheck the shifted row
                }
            }
        } else {
            // Bottom player clears rows that become fully 3 (Placed White)
            for (let r = 0; r < CONFIG.TOTAL_ROWS; r++) {
                let isFull = true;
                for (let c = 0; c < CONFIG.COLS; c++) {
                    if (boardState.board[r][c] !== solidValue) {
                        isFull = false; break;
                    }
                }
                if (isFull) {
                    linesCleared++;
                    boardState.board.splice(r, 1);
                    boardState.board.push(Array(CONFIG.COLS).fill(emptyBgValue));
                    r--; // Recheck the shifted row
                }
            }
        }
        return linesCleared;
    },

    getBoardScore: function(testBoard, player, currentBorderRow) {
        let aggregateHeight = 0;
        let completeLines = 0;
        let holes = 0;
        let bumpiness = 0;
        let heights = new Array(CONFIG.COLS).fill(0);
        
        let solidValues = player.id === 1 ? [1, 2, 3] : [0, 2, 3];
        
        if (player.id === 1) {
            for (let c = 0; c < CONFIG.COLS; c++) {
                let foundBlock = false;
                for (let r = 0; r < CONFIG.TOTAL_ROWS; r++) {
                    if (solidValues.includes(testBoard[r][c])) {
                        if (!foundBlock) {
                            heights[c] = CONFIG.TOTAL_ROWS - r;
                            foundBlock = true;
                        }
                    } else if (foundBlock && !solidValues.includes(testBoard[r][c])) {
                        holes++;
                    }
                }
            }
            for (let r = 0; r < CONFIG.TOTAL_ROWS; r++) {
                let isFull = true;
                for (let c = 0; c < CONFIG.COLS; c++) {
                    if (testBoard[r][c] !== player.boardValue) { isFull = false; break; }
                }
                if (isFull) completeLines++;
            }
        } else {
            for (let c = 0; c < CONFIG.COLS; c++) {
                let foundBlock = false;
                for (let r = CONFIG.TOTAL_ROWS - 1; r >= 0; r--) {
                    if (solidValues.includes(testBoard[r][c])) {
                        if (!foundBlock) {
                            heights[c] = r + 1;
                            foundBlock = true;
                        }
                    } else if (foundBlock && !solidValues.includes(testBoard[r][c])) {
                        holes++;
                    }
                }
            }
            for (let r = 0; r < CONFIG.TOTAL_ROWS; r++) {
                let isFull = true;
                for (let c = 0; c < CONFIG.COLS; c++) {
                    if (testBoard[r][c] !== player.boardValue) { isFull = false; break; }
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
};
