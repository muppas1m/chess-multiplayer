export const initialBoard = [
    ["r", "n", "b", "q", "k", "b", "n", "r"],
    ["p", "p", "p", "p", "p", "p", "p", "p"],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["P", "P", "P", "P", "P", "P", "P", "P"],
    ["R", "N", "B", "Q", "K", "B", "N", "R"],
];
// export const initialBoard = [
//     ["", "", "", "", "", "", "", ""],
//     ["", "", "", "", "", "", "", ""],
//     ["", "", "", "", "", "Q", "", ""],
//     ["", "", "N", "k", "", "", "", ""],
//     ["", "", "", "", "N", "", "", "P"],
//     ["", "R", "", "", "", "", "", ""],
//     ["", "", "", "", "", "", "", ""],
//     ["", "", "", "", "K", "", "", ""],
// ];

export const pieceIcons = {
    r: "fas fa-chess-rook",
    n: "fas fa-chess-knight",
    b: "fas fa-chess-bishop",
    q: "fas fa-chess-queen",
    k: "fas fa-chess-king",
    p: "fas fa-chess-pawn",
    R: "fas fa-chess-rook",
    N: "fas fa-chess-knight",
    B: "fas fa-chess-bishop",
    Q: "fas fa-chess-queen",
    K: "fas fa-chess-king",
    P: "fas fa-chess-pawn",
};

const validPawnMoves = (board, piece, row, col) => {
    const moves = [];
    if (piece.toLowerCase() === "p") {
        const direction = piece === "P" ? -1 : 1; // White moves up, black moves down
        const startRow = piece === "P" ? 6 : 1; // Starting rows for white and black pawns
        // One step forward
        if (board[row + direction][col] === "") {
            moves.push([row + direction, col, ""]);
            // Two steps forward (only if at starting row and no piece blocks the way)
            if (row === startRow && board[row + 2 * direction][col] === "") {
                moves.push([row + 2 * direction, col, ""]);
            }
        }
        const captureDirections = [
            { row: row + direction, col: col - 1 }, // capture left
            { row: row + direction, col: col + 1 }, // capture right
        ];
        captureDirections.forEach(({ row: captureRow, col: captureCol }) => {
            if (captureRow >= 0 && captureRow < 8 && captureCol >= 0 && captureCol < 8) {
                const capturePiece = board[captureRow][captureCol];
                moves.push([captureRow, captureCol, capturePiece]);
            }
        });
    }
    return moves;
};

const validRookMoves = (board, piece, row, col) => {
    const moves = [];
    if (piece.toLowerCase() === "r") {
        const directions = [
            { row: -1, col: 0 }, // Up
            { row: 1, col: 0 }, // Down
            { row: 0, col: -1 }, // Left
            { row: 0, col: 1 }, // Right
        ];
        // Iterate over each direction
        directions.forEach(({ row: dRow, col: dCol }) => {
            let r = row + dRow;
            let c = col + dCol;
            // Keep moving in this direction until we hit the edge of the board or a piece
            while (r >= 0 && r < 8 && c >= 0 && c < 8) {
                const targetPiece = board[r][c];
                if (targetPiece === "") {
                    moves.push([r, c, ""]); // Empty square, valid move
                } else {
                    moves.push([r, c, targetPiece]);
                    break;
                }
                r += dRow;
                c += dCol;
            }
        });
    }
    return moves;
};

const validKnightMoves = (board, piece, row, col) => {
    const moves = [];
    if (piece.toLowerCase() === "n") {
        const knightMoves = [
            { row: -2, col: -1 },
            { row: -2, col: 1 }, // Two up, one left/right
            { row: -1, col: -2 },
            { row: -1, col: 2 }, // One up, two left/right
            { row: 1, col: -2 },
            { row: 1, col: 2 }, // One down, two left/right
            { row: 2, col: -1 },
            { row: 2, col: 1 }, // Two down, one left/right
        ];
        // Iterate over each possible knight move
        knightMoves.forEach(({ row: dRow, col: dCol }) => {
            const targetRow = row + dRow;
            const targetCol = col + dCol;
            // Check if the target position is within the bounds of the board
            if (targetRow >= 0 && targetRow < 8 && targetCol >= 0 && targetCol < 8) {
                const targetPiece = board[targetRow][targetCol];
                moves.push([targetRow, targetCol, targetPiece]);
            }
        });
    }
    return moves;
};

const validBishopMoves = (board, piece, row, col) => {
    const moves = [];
    if (piece.toLowerCase() === "b") {
        const directions = [
            { row: -1, col: -1 }, // Top-left
            { row: -1, col: 1 }, // Top-right
            { row: 1, col: -1 }, // Bottom-left
            { row: 1, col: 1 }, // Bottom-right
        ];
        // Iterate over each diagonal direction
        directions.forEach(({ row: dRow, col: dCol }) => {
            let r = row + dRow;
            let c = col + dCol;
            // Keep moving in this direction until we hit the edge of the board or a piece
            while (r >= 0 && r < 8 && c >= 0 && c < 8) {
                const targetPiece = board[r][c];
                if (targetPiece === "") {
                    moves.push([r, c, ""]); // Empty square, valid move
                } else {
                    moves.push([r, c, targetPiece]);
                    break; // Can't go further in this direction if the square is occupied
                }
                r += dRow;
                c += dCol;
            }
        });
    }
    return moves;
};

const validQueenMoves = (board, piece, row, col) => {
    const moves = [];
    if (piece.toLowerCase() === "q") {
        const straightDirections = [
            { row: -1, col: 0 }, // Up
            { row: 1, col: 0 }, // Down
            { row: 0, col: -1 }, // Left
            { row: 0, col: 1 }, // Right
        ];
        const diagonalDirections = [
            { row: -1, col: -1 }, // Top-left
            { row: -1, col: 1 }, // Top-right
            { row: 1, col: -1 }, // Bottom-left
            { row: 1, col: 1 }, // Bottom-right
        ];
        // Helper function to handle the movement in any given direction
        const checkDirection = (dRow, dCol) => {
            let r = row + dRow;
            let c = col + dCol;
            // Keep moving in this direction until we hit the edge of the board or a piece
            while (r >= 0 && r < 8 && c >= 0 && c < 8) {
                const targetPiece = board[r][c];
                if (targetPiece === "") {
                    moves.push([r, c, ""]); // Empty square, valid move
                } else {
                    moves.push([r, c, targetPiece]);
                    break; // Can't go further in this direction if the square is occupied
                }
                r += dRow;
                c += dCol;
            }
        };
        // Check the straight directions (like a rook)
        straightDirections.forEach(({ row: dRow, col: dCol }) => checkDirection(dRow, dCol));
        // Check the diagonal directions (like a bishop)
        diagonalDirections.forEach(({ row: dRow, col: dCol }) => checkDirection(dRow, dCol));
    }
    return moves;
};

const validKingMoves = (board, piece, row, col) => {
    const moves = [];
    if (piece.toLowerCase() === "k") {
        const kingMoves = [
            { row: -1, col: 0 }, // Up
            { row: 1, col: 0 }, // Down
            { row: 0, col: -1 }, // Left
            { row: 0, col: 1 }, // Right
            { row: -1, col: -1 }, // Top-left
            { row: -1, col: 1 }, // Top-right
            { row: 1, col: -1 }, // Bottom-left
            { row: 1, col: 1 }, // Bottom-right
        ];
        // Iterate over each of the 8 possible directions
        kingMoves.forEach(({ row: dRow, col: dCol }) => {
            const targetRow = row + dRow;
            const targetCol = col + dCol;
            // Check if the target position is within the bounds of the board
            if (targetRow >= 0 && targetRow < 8 && targetCol >= 0 && targetCol < 8) {
                const targetPiece = board[targetRow][targetCol];
                moves.push([targetRow, targetCol, targetPiece]);
            }
        });
    }
    return moves;
};

export const getPieceCoords = (board, piece) => {
    if (!board || !piece) return null;
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            if (board[row][col] === piece) {
                return [row, col];
            }
        }
    }
    return null;
};

export const isKingInCheck = (board, turn) => {
    // This function checks if the player's king is in threat: Boolean
    let inCheck = false;
    const kingCoords = turn ? getPieceCoords(board, "K") : getPieceCoords(board, "k");
    const currState = {
        board: board,
        piece: turn ? "K" : "k",
        row: kingCoords[0],
        col: kingCoords[1],
    };
    if (checkIfDangerousMove(currState, kingCoords[0], kingCoords[1])) {
        inCheck = true;
    }
    return inCheck;
};

export const checkIfDangerousMove = (currState, targetRow, targetCol) => {
    // This helper function prevents king piece from being moved to a danger square
    const { board, piece, row: dRow, col: dCol } = currState;
    let isDangerous = false;
    const isWhitePiece = piece === piece.toUpperCase();
    let pieces = isWhitePiece ? getAllBlackPieces(board) : getAllWhitePieces(board);
    const kingCoords = isWhitePiece ? getPieceCoords(board, "K") : getPieceCoords(board, "k");
    let tempPiece;
    if (kingCoords) {
        tempPiece = board[kingCoords[0]][kingCoords[1]];
        board[kingCoords[0]][kingCoords[1]] = "";
    }
    isDangerous = pieces.some(({ piece, row, col }) => {
        let moves = getAllPossibleMoves(board, piece, row, col);
        return moves.some((move) => move[0] === targetRow && move[1] === targetCol);
    });
    if (tempPiece) {
        board[kingCoords[0]][kingCoords[1]] = tempPiece;
    }
    return isDangerous;
};

const getPieceColor = (piece) => {
    if (piece === piece.toLowerCase() && piece !== piece.toUpperCase()) {
        return 0;
    }
    return 1;
};

const getAllWhitePieces = (board) => {
    let pieces = [];
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = board[row][col];
            if (piece && getPieceColor(piece)) {
                pieces.push({
                    piece,
                    row,
                    col,
                });
            }
        }
    }
    return pieces;
};

const getAllBlackPieces = (board) => {
    let pieces = [];
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = board[row][col];
            if (piece && !getPieceColor(piece)) {
                pieces.push({
                    piece,
                    row,
                    col,
                });
            }
        }
    }
    return pieces;
};

export const getAllPossibleMoves = (board, piece, row, col) => {
    let moves = [];
    // Logic for pawns
    if (piece.toLowerCase() === "p") {
        moves = validPawnMoves(board, piece, row, col);
    }

    // Logic for rook
    if (piece.toLowerCase() === "r") {
        moves = validRookMoves(board, piece, row, col);
    }

    // Logic for knight
    if (piece.toLowerCase() === "n") {
        moves = validKnightMoves(board, piece, row, col);
    }

    // Logic for bishop
    if (piece.toLowerCase() === "b") {
        moves = validBishopMoves(board, piece, row, col);
    }

    // Logic for queen
    if (piece.toLowerCase() === "q") {
        moves = validQueenMoves(board, piece, row, col);
    }

    // Logic for king
    if (piece.toLowerCase() === "k") {
        moves = validKingMoves(board, piece, row, col);
    }
    return moves;
};

export const getMovesOfThePiece = (board, turn, piece, row, col) => {
    const isWhitePiece = piece === piece.toUpperCase();
    let moves = [];
    if ((turn && !isWhitePiece) || (!turn && isWhitePiece)) {
    } else {
        const filterOnlyValidMoves = ([tRow, tCol, tPiece]) => {
            if (piece.toLowerCase() === "p") {
                if (tPiece && (isWhitePiece ? tPiece.toLowerCase() === tPiece : tPiece.toUpperCase() === tPiece)) {
                    return true;
                } else {
                    // prevent diagonal free moves
                    const direction = piece === "P" ? -1 : 1; // White moves up, black moves down
                    const captureDirections = [
                        { row: row + direction, col: col - 1 }, // capture left
                        { row: row + direction, col: col + 1 }, // capture right
                    ];
                    const diagonalFreeMoves = captureDirections.some(({ row: captureRow, col: captureCol }) => {
                        if (captureRow >= 0 && captureRow < 8 && captureCol >= 0 && captureCol < 8) {
                            if (captureRow === tRow && captureCol === tCol) return true;
                        }
                    });
                    if (diagonalFreeMoves) {
                        return false;
                    }
                    return true;
                }
            } else {
                if (tPiece === "" || (tPiece && isWhitePiece ? tPiece.toLowerCase() === tPiece : tPiece.toUpperCase() === tPiece)) {
                    if (piece.toLowerCase() === "k" && (tPiece === "" || (isWhitePiece && tPiece.toLowerCase() === tPiece) || (!isWhitePiece && tPiece.toUpperCase() === tPiece))) {
                        // For King, extra validations
                        const currState = {
                            board,
                            piece,
                            row,
                            col,
                        };
                        if (checkIfDangerousMove(currState, tRow, tCol)) {
                            return false;
                        } else {
                            return true;
                        }
                    }
                    return true;
                }
            }
            return false;
        };
        const filterMovesWhenInCheck = ([tRow, tCol, tPiece]) => {
            const context = {
                board,
                piece,
                tRow,
                tCol,
                row,
                col,
            };
            let simulatedBoard = simulateMoves(context);
            let filterMove = true;
            if (isKingInCheck(simulatedBoard, turn)) {
                filterMove = false;
            }
            simulatedBoard[row][col] = piece;
            simulatedBoard[tRow][tCol] = tPiece;
            return filterMove;
        };
        moves = getAllPossibleMoves(board, piece, row, col)
            .filter(filterOnlyValidMoves)
            .filter(filterMovesWhenInCheck)
            .map(([tRow, tCol, tPiece]) => [tRow, tCol]);
    }
    return moves;
}

export const simulateMoves = (context) => {
    const { board, piece, tRow, tCol, row, col } = context;
    board[row][col] = "";
    board[tRow][tCol] = piece;
    return board;
};

const noMoreMoves = (board, turn) => {
    let pieces = !turn ? getAllBlackPieces(board) : getAllWhitePieces(board);
    if (!pieces.some(({ piece, row, col }) => getMovesOfThePiece(board, turn, piece, row, col).length)) {
        return true;
    }
    return false;
}

export const isCheckMate = (board, turn) => {
    if (isKingInCheck(board, turn) && noMoreMoves(board, turn)) {
        return true;
    }
    return false;
}

export const isStaleMate = (board, turn) => {
    if (noMoreMoves(board, turn) && !isKingInCheck(board, turn)) {
        return true;
    }
    return false;
}

function evaluateBoard() {
    // // Basic evaluation function - prioritize material value
    // const pieceValues = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    // let score = 0;

    // for (let file = 'a'; file <= 'h'; file++) {
    //     for (let rank = 1; rank <= 8; rank++) {
    //         const square = file + rank;
    //         const piece = chess.get(square);

    //         if (piece) {
    //             const value = pieceValues[piece.type];
    //             score += piece.color === 'w' ? value : -value;
    //         }
    //     }
    // }

    // return score;
}

export function calculateBestMove(board, turn) {
    // let bestMove = null;
    // let bestScore = -Infinity;

    // const possibleMoves = chess.moves();

    // for (let move of possibleMoves) {
    //     chess.move(move);
    //     const score = -evaluateBoard();
    //     chess.undo();

    //     if (score > bestScore) {
    //         bestScore = score;
    //         bestMove = move;
    //     }
    // }

    // return bestMove;
}