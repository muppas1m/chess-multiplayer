export const initialBoard = [
    ["r", "", "", "", "k", "", "", "r"], 
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["", "b", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],    
    ["R", "", "", "", "K", "", "", "R"], 
];

export const pieceIcons = {
    r: "chess-rook black",
    n: "chess-knight black",
    b: "chess-bishop black",
    q: "chess-queen black",
    k: "chess-king black",
    p: "chess-pawn black",
    R: "chess-rook",
    N: "chess-knight",
    B: "chess-bishop",
    Q: "chess-queen",
    K: "chess-king",
    P: "chess-pawn",
};

export function minimax(board, depth, alpha, beta, isMaximizingPlayer) {
    // Base case: Evaluate the board position if at max depth or game over
    if (depth === 0 || board.gameOver()) {
        return evaluateBoard(board);
    }

    if (isMaximizingPlayer) {
        let maxScore = -Infinity;
        for (const move of board.getMoves()) {
            const m = board.move(move); // Simulate the move
            const score = minimax(board, depth - 1, alpha, beta, false);
            board.undoMove(m); // Undo the move
            maxScore = Math.max(maxScore, score);
            alpha = Math.max(alpha, score);
            if (beta <= alpha) {
                break; // Alpha-beta pruning
            }
        }
        return maxScore;
    } else {
        let minScore = Infinity;
        for (const move of board.getMoves()) {
            const m = board.move(move);
            const score = minimax(board, depth - 1, alpha, beta, true);
            board.undoMove(m);
            minScore = Math.min(minScore, score);
            beta = Math.min(beta, score);
            if (beta <= alpha) {
                break; // Alpha-beta pruning
            }
        }
        return minScore;
    }
}

// Evaluation function to assign a score to a board position
export function evaluateBoard(board) {
    const pieceValues = {
        'P': 1,  // Pawn
        'N': 3,  // Knight
        'B': 3,  // Bishop
        'R': 5,  // Rook
        'Q': 9,  // Queen
        'K': 0   // King (value handled differently)
    };

    let score = 0;
    for (const piece of board.getPieces()) {
        const value = pieceValues[piece.piece.toUpperCase()];
        score += piece.piece === piece.piece.toUpperCase() ? value : -value;
    }
    return score;
}

// Function to find the best move using minimax
export function findBestMove(board, depth) {
    let bestMove = null;
    let bestScore = -Infinity;
    let alpha = -Infinity;
    let beta = Infinity;

    for (const move of board.getMoves()) {
        const m = board.move(move); // Simulate the move
        const score = minimax(board, depth - 1, alpha, beta, false);
        board.undoMove(m); // Undo the move

        if (score > bestScore) {
            bestScore = score;
            bestMove = move;
        }
    }

    return bestMove;
}
