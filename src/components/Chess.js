import { initialBoard } from "./utils";

class Chess {
    #board;
    #turn = 0;
    #halfmoveClock = 0; // reset it when a pawn moves or a capture occurs, else increment
    #fullmoveNumber = 0; // increment it for every full move
    #whiteCastle = 'KQ' // K - Kingside castle available, Q - Queenside castle available
    #blackCastle = 'kq'
    #enPassant = '';
    #gameLog = [];
    #moment = [];
    #trace = null;
    constructor(initialValue = null, options = null) {
        if (!initialValue) {
            this.#board = initialBoard.map((row) => [...row]);
            this.#toggleTurn();
            return;
        }
    }
    #resetDefault() {
        this.#turn = 0;
        this.#halfmoveClock = 0;
        this.#fullmoveNumber = 0;
        this.#whiteCastle = 'KQ'
        this.#blackCastle = 'kq'
        this.#enPassant = '';
        this.#toggleTurn();
    }
    reset() {
        this.#gameLog = [];
        this.#moment = [];
        return this.#updateBoard();
    }
    move(selectedPiece, piece, row, col) {
        this.#editGameLog(selectedPiece, piece, row, col);
        return this.#updateBoard();
    }
    goToHistory(value) {
        this.#moment = value;
        return this.#updateBoard();
    }
    #toggleTurn(value = null) {
        this.#turn = value || !this.#turn;
        if (this.#turn) {
            this.#fullmoveNumber += 1;
        }
    }
    history() {
        return [this.#gameLog, this.#moment];
    }
    fen() {
        const fenRows = this.#board.map(row =>
            row.map(cell => (cell === "" ? '1' : cell)).join('')
        );
        const processedRows = fenRows.map(row => row.replace(/1+/g, match => match.length));
        const activeColor = this.#turn ? 'w' : 'b';
        const piecePlacement = processedRows.join('/');
        const fen = `${piecePlacement} ${activeColor} ${(this.#whiteCastle + this.#blackCastle) || '-'} - ${this.#halfmoveClock} ${this.#fullmoveNumber}`;
        return fen;
    }
    inCheck() {
        let inCheck = false;
        const turn = this.#turn, board = this.#board;
        const kingCoords = turn ? this.get("K") : this.get("k");
        const currState = {
            piece: turn ? "K" : "k",
            row: kingCoords[0],
            col: kingCoords[1],
        };
        if (this.#checkIfDangerousMove(currState, kingCoords[0], kingCoords[1])) {
            inCheck = true;
        }
        return inCheck;
    }
    get(piece) {
        const board = this.#board;
        if (!board || !piece) return null;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (board[row][col] === piece) {
                    return [row, col];
                }
            }
        }
        return null;
    }
    turn() {
        return this.#turn
    }
    getTrace() {
        return this.#trace;
    }
    isCurrentMoment() {
        const gameLog = this.#gameLog;
        const moment = this.#moment;
        if (!gameLog.length) return true;
        if (!moment) return false;
        const length = gameLog.length - 1;
        const [w, b] = gameLog[length];
        const [row, col] = [length >= 0 ? length : 0, b ? 1 : 0];
        return row === moment[0] && col === moment[1];
    }
    #updateCastle(piece, prevAxis) {
        // a) King and Rook Must Not Have Moved
        // The king and the rook involved in the castling must not have moved at any point during the game.
        // b) No Pieces Between King and Rook
        // All squares between the king and the rook must be unoccupied.
        // c) King Must Not Be in Check
        // The king cannot be in check when castling.
        // d) King Cannot Move Through or Into Check
        // The king cannot move through a square that is attacked by an opponent's piece.
        // The king cannot end up in check after castling.
        // e) Correct Side
        // Castling can only occur with the king and one of its original rooks (kingside or queenside).

        if (piece === "K") this.#whiteCastle = "";
        if (piece === "k") this.#blackCastle = "";

        if (piece === "R") {
            if (prevAxis[0] === 7 && prevAxis[1] === 0) this.#whiteCastle = this.#whiteCastle.replace("Q", "");
            if (prevAxis[0] === 7 && prevAxis[1] === 7) this.#whiteCastle = this.#whiteCastle.replace("K", "");
        }
        if (piece === "r") {
            if (prevAxis[0] === 0 && prevAxis[1] === 0) this.#blackCastle = this.#blackCastle.replace("q", "");
            if (prevAxis[0] === 0 && prevAxis[1] === 7) this.#blackCastle = this.#blackCastle.replace("k", "");
        }
    }
    #updateBoard() {
        const board = initialBoard.map((row) => [...row]);
        this.#resetDefault();
        const gameLog = this.#gameLog;
        const moment = this.#moment;
        let prevTrace, currTrace;
        for (let i = 0; i < gameLog.length; i++) {
            if (moment) {
                const [wMove, bMove] = gameLog[i];
                let { turn, piece, prev, curr, captured, promoted } = wMove;
                let prevAxis = this.#getAxisFromBoardCode(prev);
                let currAxis = this.#getAxisFromBoardCode(curr);
                board[prevAxis[0]][prevAxis[1]] = "";
                board[currAxis[0]][currAxis[1]] = promoted || piece;
                prevTrace = [prevAxis[0], prevAxis[1]];
                currTrace = [currAxis[0], currAxis[1]];
                this.#halfmoveClock += (captured || piece.toLowerCase() === 'p') ? (-this.#halfmoveClock) : 1;
                this.#updateCastle(piece, prevAxis)
                this.#toggleTurn();

                if (bMove && !(i === moment[0] && !moment[1])) {
                    let { turn, piece, prev, curr, captured, promoted } = bMove;
                    prevAxis = this.#getAxisFromBoardCode(prev);
                    currAxis = this.#getAxisFromBoardCode(curr);
                    board[prevAxis[0]][prevAxis[1]] = "";
                    board[currAxis[0]][currAxis[1]] = promoted || piece;
                    prevTrace = [prevAxis[0], prevAxis[1]];
                    currTrace = [currAxis[0], currAxis[1]];
                    this.#halfmoveClock += (captured || piece.toLowerCase() === 'p') ? (-this.#halfmoveClock) : 1;
                    this.#updateCastle(piece, prevAxis)
                    this.#toggleTurn();
                }
            }

            if (!moment || (moment && i === moment[0])) {
                break;
            }
        }
        this.#trace = (prevTrace && currTrace ? { prev: prevTrace, curr: currTrace } : null)
        this.#board = board;
        return this.fen();
    }
    #getAxisFromBoardCode(code) {
        if (!code) return null;
        const axis = [8 - code[1], code[0].charCodeAt(0) - "a".charCodeAt(0)];
        return axis;
    }
    #editGameLog(selectedPiece, piece, row, col) {
        const turn = this.#turn;
        if (turn) {
            const move = [
                {
                    turn,
                    piece: selectedPiece.piece,
                    prev: this.#getBoardCodeFromAxis(selectedPiece.row, selectedPiece.col),
                    curr: this.#getBoardCodeFromAxis(row, col),
                    captured: piece || null,
                    promoted: selectedPiece?.promotion && selectedPiece.promotionPiece || null
                },
                null,
            ];
            this.#gameLog = [...this.#gameLog, move];
        } else {
            const tempLog = [...this.#gameLog];
            tempLog[tempLog.length - 1][1] = {
                turn,
                piece: selectedPiece.piece,
                prev: this.#getBoardCodeFromAxis(selectedPiece.row, selectedPiece.col),
                curr: this.#getBoardCodeFromAxis(row, col),
                captured: piece || null,
                promoted: selectedPiece?.promotion && selectedPiece.promotionPiece || null
            };
            this.#gameLog = [...tempLog];
        }
        this.#updateMoment();
    }
    #updateMoment() {
        const gameLog = this.#gameLog;
        if (!gameLog.length) return;
        const length = gameLog.length - 1;
        const [w, b] = gameLog[length];
        this.#moment = [length >= 0 ? length : 0, b ? 1 : 0]
    }
    #getBoardCodeFromAxis(row, col) {
        const rowCode = 8 - row;
        const colCode = String.fromCharCode("a".charCodeAt(0) + col);
        return colCode + rowCode;
    }
    board() {
        return this.#board
    }
    getMoves(piece, row, col) {
        const board = this.#board, turn = this.#turn;
        const isWhitePiece = piece === piece.toUpperCase();
        let moves = [];
        if (turn === isWhitePiece) {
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
                                piece,
                                row,
                                col,
                            };
                            if (this.#checkIfDangerousMove(currState, tRow, tCol)) {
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
            const simulateMoves = (context) => {
                const { board, piece, tRow, tCol, row, col } = context;
                board[row][col] = "";
                board[tRow][tCol] = piece;
                return board;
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
                if (this.inCheck()) {
                    filterMove = false;
                }
                simulatedBoard[row][col] = piece;
                simulatedBoard[tRow][tCol] = tPiece;
                return filterMove;
            };
            moves = this.#getAllPossibleMoves(piece, row, col)
                .filter(filterOnlyValidMoves)
                .filter(filterMovesWhenInCheck)
                .map(([tRow, tCol, tPiece]) => [tRow, tCol]);
        }
        return moves;
    }

    #checkIfDangerousMove(currState, targetRow, targetCol) {
        // This helper function prevents king piece from being moved to a danger square
        const { piece, row: dRow, col: dCol } = currState;
        const board = this.#board;
        let isDangerous = false;
        const isWhitePiece = piece === piece.toUpperCase();
        let pieces = isWhitePiece ? this.#getAllBlackPieces() : this.#getAllWhitePieces();
        const kingCoords = isWhitePiece ? this.get("K") : this.get("k");
        let tempPiece;
        if (kingCoords) {
            tempPiece = board[kingCoords[0]][kingCoords[1]];
            board[kingCoords[0]][kingCoords[1]] = "";
        }
        isDangerous = pieces.some(({ piece, row, col }) => {
            let moves = this.#getAllPossibleMoves(piece, row, col);
            return moves.some((move) => move[0] === targetRow && move[1] === targetCol);
        });
        if (tempPiece) {
            board[kingCoords[0]][kingCoords[1]] = tempPiece;
        }
        return isDangerous;
    }
    #getAllBlackPieces() {
        let pieces = [], board = this.#board;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece && !this.#getPieceColor(piece)) {
                    pieces.push({
                        piece,
                        row,
                        col,
                    });
                }
            }
        }
        return pieces;
    }
    #getAllWhitePieces() {
        let pieces = [], board = this.#board;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece && this.#getPieceColor(piece)) {
                    pieces.push({
                        piece,
                        row,
                        col,
                    });
                }
            }
        }
        return pieces;
    }
    #getPieceColor(piece) {
        if (piece === piece.toLowerCase() && piece !== piece.toUpperCase()) {
            return 0;
        }
        return 1;
    }
    #getAllPossibleMoves(piece, row, col) {
        let moves = [];
        // Logic for pawns
        if (piece.toLowerCase() === "p") {
            moves = this.#validPawnMoves(piece, row, col);
        }

        // Logic for rook
        if (piece.toLowerCase() === "r") {
            moves = this.#validRookMoves(piece, row, col);
        }

        // Logic for knight
        if (piece.toLowerCase() === "n") {
            moves = this.#validKnightMoves(piece, row, col);
        }

        // Logic for bishop
        if (piece.toLowerCase() === "b") {
            moves = this.#validBishopMoves(piece, row, col);
        }

        // Logic for queen
        if (piece.toLowerCase() === "q") {
            moves = this.#validQueenMoves(piece, row, col);
        }

        // Logic for king
        if (piece.toLowerCase() === "k") {
            moves = this.#validKingMoves(piece, row, col);
        }
        return moves;
    }
    #validPawnMoves(piece, row, col) {
        const moves = [], board = this.#board;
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
    }
    #validRookMoves(piece, row, col) {
        const moves = [], board = this.#board;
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
    }
    #validKnightMoves(piece, row, col) {
        const moves = [], board = this.#board;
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
    }
    #validBishopMoves(piece, row, col) {
        const moves = [], board = this.#board;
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
    }
    #validQueenMoves(piece, row, col) {
        const moves = [], board = this.#board;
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
    }
    #validKingMoves(piece, row, col) {
        const moves = [], board = this.#board;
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
    }
    #noMoreMoves() {
        const turn = this.#turn;
        let pieces = !turn ? this.#getAllBlackPieces() : this.#getAllWhitePieces();
        if (!pieces.some(({ piece, row, col }) => this.getMoves(piece, row, col).length)) {
            return true;
        }
        return false;
    }
    isCheckMate() {
        if (this.inCheck() && this.#noMoreMoves()) {
            return true;
        }
        return false;
    }
    isStaleMate() {
        if (this.#noMoreMoves() && !this.inCheck()) {
            return true;
        }
        return false;
    }
    gameOver() {
        if (this.isCheckMate() || this.isStaleMate()) return true;
        return false;
    }
}

export default Chess;