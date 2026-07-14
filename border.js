window.BorderMode = {
    collide: function(piece, targetBoard, player, borderRow) {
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
    },

    clearLines: function(player, boardState) {
        let linesCleared = 0;
        
        if (player.id === 1) {
            for (let r = boardState.borderRow - 1; r >= 0; r--) {
                let isFull = true;
                for (let c = 0; c < CONFIG.COLS; c++) {
                    if (boardState.board[r][c] === 0) {
                        isFull = false; break;
                    }
                }
                if (isFull) {
                    linesCleared++;
                    boardState.board.splice(r, 1);
                    boardState.board.pop();
                    boardState.board.unshift(Array(CONFIG.COLS).fill(0));
                    boardState.board.unshift(Array(CONFIG.COLS).fill(0));
                    r += 2; 
                }
            }
            if (linesCleared > 0) {
                boardState.borderRow += linesCleared;
                if (boardState.borderRow > CONFIG.TOTAL_ROWS) boardState.borderRow = CONFIG.TOTAL_ROWS;
            }
        } else {
            for (let r = boardState.borderRow; r < CONFIG.TOTAL_ROWS; r++) {
                let isFull = true;
                for (let c = 0; c < CONFIG.COLS; c++) {
                    if (boardState.board[r][c] === 0) {
                        isFull = false; break;
                    }
                }
                if (isFull) {
                    linesCleared++;
                    boardState.board.splice(r, 1);
                    boardState.board.shift();
                    boardState.board.push(Array(CONFIG.COLS).fill(0));
                    boardState.board.push(Array(CONFIG.COLS).fill(0));
                    r -= 2;
                }
            }
            if (linesCleared > 0) {
                boardState.borderRow -= linesCleared;
                if (boardState.borderRow < 0) boardState.borderRow = 0;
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
};
