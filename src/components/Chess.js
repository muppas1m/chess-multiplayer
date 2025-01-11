import { initialBoard } from "./utils";

class Chess {
    #board;
    #turn = true;
    #halfmoveClock = 0; // reset it when a pawn moves or a capture occurs, else increment
    #fullmoveNumber = 0; // increment it for every full move
    #whiteCastle = 'KQ' // K - Kingside castle available, Q - Queenside castle available
    #blackCastle = 'kq'
    #enPassant = '';
    #threefold_repetition = false;
    #gameLog = [];
    #moment = [];
    #trace = null;
    #fen = null;
    constructor(fen) {
        if (!fen) {
            this.#board = initialBoard.map((row) => [...row]);
            this.#toggleTurn();
        } else {
            const validation = this.validateFEN(fen);
            if (validation !== true) {
                throw new Error(`Invalid FEN: ${validation}`);
            }
            this.#loadFen(fen)
        }
    }
    #loadFen(fen) {
        this.#fen = fen;
        this.#turn = fen.split(" ")[1] === 'w' ? true : false;
        this.#board = this.#createBoardFromFEN(fen);
        this.#halfmoveClock = Number(fen.split(" ")[4])
        this.#fullmoveNumber = Number(fen.split(" ")[5])
        const castlingRights = fen.split(" ")[2];
        this.#whiteCastle = castlingRights.includes("K") || castlingRights.includes("Q")
            ? castlingRights.replace(/[^KQ]/g, "")
            : "";
        this.#blackCastle = castlingRights.includes("k") || castlingRights.includes("q")
            ? castlingRights.replace(/[^kq]/g, "")
            : "";
        // Additional fields can be parsed and stored as needed
    }
    validateFEN(fen) {
        const parts = fen.split(" ");

        // Check 6 parts of the FEN
        if (parts.length !== 6) {
            return "FEN must have exactly 6 fields.";
        }

        const [board, activePlayer, castlingRights, enPassant, halfmoveClock, fullmoveNumber] = parts;

        // 1. Validate Board Layout
        const ranks = board.split("/");
        if (ranks.length !== 8) {
            return "Board must have 8 ranks.";
        }

        const rankRegex = /^[rnbqkpRNBQKP1-8]+$/;
        for (const rank of ranks) {
            if (!rankRegex.test(rank)) {
                return `Invalid characters in rank: "${rank}".`;
            }
            // Ensure rank length adds up to 8 squares
            const squareCount = rank.split("").reduce((sum, char) =>
                sum + (isNaN(char) ? 1 : parseInt(char)), 0);
            if (squareCount !== 8) {
                return `Each rank must have exactly 8 squares. Problematic rank: "${rank}".`;
            }
        }

        // 2. Validate Active Player
        if (!/^[wb]$/.test(activePlayer)) {
            return "Active player must be 'w' or 'b'.";
        }

        // 3. Validate Castling Rights
        if (!/^(K?Q?k?q?|-)$/i.test(castlingRights)) {
            return "Invalid castling rights.";
        }

        // 4. Validate En Passant Target Square
        if (!/^(-|[a-h][36])$/.test(enPassant)) {
            return "Invalid en passant target square.";
        }

        // 5. Validate Halfmove Clock
        if (!/^\d+$/.test(halfmoveClock) || parseInt(halfmoveClock) < 0) {
            return "Halfmove clock must be a non-negative integer.";
        }

        // 6. Validate Fullmove Number
        if (!/^\d+$/.test(fullmoveNumber) || parseInt(fullmoveNumber) < 1) {
            return "Fullmove number must be a positive integer.";
        }

        // If all checks pass
        return true;
    }
    #createBoardFromFEN(fen) {
        const board = [];
        const ranks = fen.split(" ")[0].split("/");
        for (const rank of ranks) {
            const row = [];
            for (const char of rank) {
                if (!isNaN(char)) {
                    row.push(...Array(parseInt(char)).fill("")); // Empty squares
                } else {
                    row.push(char); // Pieces
                }
            }
            board.push(row);
        }
        return board;
    }
    #resetDefault() {
        if (this.#fen) {
            this.#loadFen(this.#fen);
            return
        }
        this.#turn = false;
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
    move(validMove) {
        const moveId = this.#editGameLog(validMove);
        this.#updateBoard();
        return moveId;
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
        if (kingCoords) {
            const currState = {
                piece: turn ? "K" : "k",
                row: kingCoords[0],
                col: kingCoords[1],
            };
            if (this.#checkIfDangerousMove(currState, kingCoords[0], kingCoords[1])) {
                inCheck = true;
            }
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
    #updateCastle(piece, prevAxis, currAxis, capturedPiece) {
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

        // Remove castling rights if a rook is captured
        if (capturedPiece === "R" && currAxis[0] === 7) {
            if (currAxis[1] === 0) this.#whiteCastle = this.#whiteCastle.replace("Q", ""); // Queenside
            if (currAxis[1] === 7) this.#whiteCastle = this.#whiteCastle.replace("K", ""); // Kingside
        }
        if (capturedPiece === "r" && currAxis[0] === 0) {
            if (currAxis[1] === 0) this.#blackCastle = this.#blackCastle.replace("q", ""); // Queenside
            if (currAxis[1] === 7) this.#blackCastle = this.#blackCastle.replace("k", ""); // Kingside
        }
    }
    #updateBoard() {
        const board = this.#fen ? this.#createBoardFromFEN(this.#fen) : initialBoard.map((row) => [...row]);
        this.#resetDefault();
        const gameLog = this.#gameLog;
        const moment = this.#moment;
        let prevTrace, currTrace;
        for (let i = 0; i < gameLog.length; i++) {
            if (moment) {
                const [wMove, bMove] = gameLog[i];
                let turn, piece, prev, curr, captured, promoted, castling, prevAxis, currAxis;
                if (wMove) {
                    // Process White's move
                    ({ turn, piece, prev, curr, captured, promoted, castling } = wMove);
                    prevAxis = this.#getAxisFromBoardCode(prev);
                    currAxis = this.#getAxisFromBoardCode(curr);

                    if (castling) {
                        this.#handleCastling(board, castling, true); // True for White
                    } else {
                        board[prevAxis[0]][prevAxis[1]] = "";
                        board[currAxis[0]][currAxis[1]] = promoted || piece;
                    }

                    prevTrace = [prevAxis[0], prevAxis[1]];
                    currTrace = [currAxis[0], currAxis[1]];
                    this.#halfmoveClock += (captured || piece.toLowerCase() === "p") ? -this.#halfmoveClock : 1;
                    this.#updateCastle(piece, prevAxis, currAxis, captured);
                    this.#toggleTurn();
                }

                // Process Black's move
                if (bMove && !(i === moment[0] && !moment[1])) {
                    ({ turn, piece, prev, curr, captured, promoted, castling } = bMove);
                    prevAxis = this.#getAxisFromBoardCode(prev);
                    currAxis = this.#getAxisFromBoardCode(curr);

                    if (castling) {
                        this.#handleCastling(board, castling, false); // False for Black
                    } else {
                        board[prevAxis[0]][prevAxis[1]] = "";
                        board[currAxis[0]][currAxis[1]] = promoted || piece;
                    }

                    prevTrace = [prevAxis[0], prevAxis[1]];
                    currTrace = [currAxis[0], currAxis[1]];
                    this.#halfmoveClock += (captured || piece.toLowerCase() === "p") ? -this.#halfmoveClock : 1;
                    this.#updateCastle(piece, prevAxis, currAxis, captured);
                    this.#toggleTurn();
                }
            }

            if (!moment || (moment && i === moment[0])) {
                break;
            }
        }

        this.#trace = prevTrace && currTrace ? { prev: prevTrace, curr: currTrace } : null;
        this.#board = board;
        return this.fen();
    }
    #handleCastling(board, castling, isWhite) {
        const kingRow = isWhite ? 7 : 0;
        const rookColKingside = 7; // Kingside rook starts at column 7
        const rookColQueenside = 0; // Queenside rook starts at column 0

        if (castling === "kingside") {
            // Move the king to g1/g8 and the rook to f1/f8
            board[kingRow][4] = ""; // Clear king's starting position
            board[kingRow][6] = isWhite ? "K" : "k"; // Place the king on g1/g8
            board[kingRow][rookColKingside] = ""; // Clear rook's starting position
            board[kingRow][5] = isWhite ? "R" : "r"; // Place the rook on f1/f8
        } else if (castling === "queenside") {
            // Move the king to c1/c8 and the rook to d1/d8
            board[kingRow][4] = ""; // Clear king's starting position
            board[kingRow][2] = isWhite ? "K" : "k"; // Place the king on c1/c8
            board[kingRow][rookColQueenside] = ""; // Clear rook's starting position
            board[kingRow][3] = isWhite ? "R" : "r"; // Place the rook on d1/d8
        }
    }
    #getAxisFromBoardCode(code) {
        if (!code) return null;
        const axis = [8 - code[1], code[0].charCodeAt(0) - "a".charCodeAt(0)];
        return axis;
    }
    undoMove(move) {
        // [1,1]
        let lastMoveIndex, turn = undefined;
        if (this.#gameLog.length === 0) return this.fen(); // No moves to undo
        if(!move){
            lastMoveIndex = (this.#gameLog.length - 1)
            turn = this.#gameLog[lastMoveIndex][1] ? 0 : 1
        } else{
            lastMoveIndex = move[0]; // 1
            turn = move[1]; // 1
        }

        this.#gameLog.splice(lastMoveIndex + 1)
        if(!turn){
            this.#gameLog[lastMoveIndex][1] = null;
        } else{
            this.#gameLog.splice(lastMoveIndex)
        }
        this.#updateMoment();
        this.#updateBoard();
        return this.fen();
    }
    #editGameLog(validMove) {
        const isCurrentMoment = this.isCurrentMoment();

        // clear log from the past moment, if user edits the move
        if (!isCurrentMoment) {
            const [validMove, turn] = this.#moment;
            this.#gameLog.splice(validMove + 1)
            if (!turn) {
                this.#gameLog[validMove][1] = null;
            }
        }

        const [fRow, fCol] = this.#getAxisFromBoardCode(validMove.from);
        const piece = this.#board[fRow][fCol];
        const turn = this.#turn;
        const prev = validMove.from;
        const curr = validMove.to;
        const [, col] = this.#getAxisFromBoardCode(validMove.to);
        // Detect castling
        let castlingType = null;
        if (piece.toLowerCase() === "k") {
            const isWhite = piece === "K";
            const kingRow = isWhite ? 7 : 0;

            if (validMove.from === this.#getBoardCodeFromAxis(kingRow, 4)) { // King starts at column 4
                if (col === 6) castlingType = "kingside"; // Kingside castling
                if (col === 2) castlingType = "queenside"; // Queenside castling
            }
        }

        // Add move to the log
        const move = {
            turn,
            piece,
            prev,
            curr,
            captured: validMove?.captured || null,
            castling: castlingType, // Add castling info if applicable
            promoted: validMove?.promotion || null
        };

        if (turn) {
            this.#gameLog.push([move, null]);
        } else {
            if (!this.#gameLog.length) {
                this.#gameLog[0] = [null, null]
            }
            this.#gameLog[this.#gameLog.length - 1][1] = move;
        }
        this.#updateMoment();
        return [this.#gameLog.length - 1, turn ? 1 : 0]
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
    clear() {
        this.#fen = '8/8/8/8/8/8/8/8 w - - 0 1' // <- empty board
        this.reset();
        return this.#fen
    }
    getMoves(piece, row, col) {
        const board = this.#board, turn = this.#turn;

        const whitePiece = (p) => p && p === p.toUpperCase();
        const blackPiece = (p) => p && p === p.toLowerCase();

        // If no arguments are passed, find all pieces of the current turn's side and return their moves
        if (piece === undefined && row === undefined && col === undefined) {
            let allMoves = [];
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    const currentPiece = board[r][c];
                    if (
                        (turn && whitePiece(currentPiece)) ||
                        (!turn && blackPiece(currentPiece))
                    ) {
                        // Get moves for the current piece
                        allMoves = allMoves.concat(this.getMoves(currentPiece, r, c));
                    }
                }
            }
            return allMoves;
        }

        let moves = [];
        const isWhitePiece = piece === piece.toUpperCase();
        // Check if the turn matches the piece color
        if (turn !== isWhitePiece) return moves;

        const isValidPawnMove = (tRow, tCol, tPiece) => {
            const direction = piece === "P" ? -1 : 1; // White moves up, Black moves down
            const captureDirections = [
                { row: row + direction, col: col - 1 }, // Capture left
                { row: row + direction, col: col + 1 }, // Capture right
            ];

            // If there's a piece, ensure it's an opponent's
            if (tPiece) return this.#getPieceColor(tPiece) !== isWhitePiece;

            // Prevent diagonal free moves
            return !captureDirections.some(({ row: cr, col: cc }) => cr === tRow && cc === tCol);
        };

        const isValidKingMove = (tRow, tCol, tPiece) => {
            // Ensure the move is valid and the king does not move into danger
            if (tPiece && this.#getPieceColor(tPiece) !== isWhitePiece) return true;
            const currState = { piece, row, col };
            return !this.#checkIfDangerousMove(currState, tRow, tCol);
        };

        const filterOnlyValidMoves = ([tRow, tCol, tPiece]) => {
            if (piece.toLowerCase() === "p") return isValidPawnMove(tRow, tCol, tPiece);
            if (!tPiece || this.#getPieceColor(tPiece) !== isWhitePiece) {
                if (piece.toLowerCase() === "k") return isValidKingMove(tRow, tCol, tPiece);
                return true; // Other pieces: move to empty or opponent-occupied squares
            }
            return false;
        };

        const filterMovesLeadingCheck = ([tRow, tCol, tPiece]) => {
            // Simulate the move
            const tempPiece = board[row][col];
            const tempTarget = board[tRow][tCol];
            board[row][col] = "";
            board[tRow][tCol] = piece;

            const isSafe = !this.inCheck();

            // Revert the board
            board[row][col] = tempPiece;
            board[tRow][tCol] = tempTarget;

            return isSafe;
        };

        moves = this.#getAllPossibleMoves(piece, row, col).filter(filterOnlyValidMoves).filter(filterMovesLeadingCheck).flatMap(([tRow, tCol, captured]) => {
            const from = this.#getBoardCodeFromAxis(row, col);
            const to = this.#getBoardCodeFromAxis(tRow, tCol);
            const moveObject = {
                from, to, captured: captured || null
            }
            if (!moveObject.captured) delete moveObject.captured;

            if (piece.toLowerCase() === 'p' && (!tRow || tRow === 7)) {
                const promotions = ['q', 'r', 'b', 'n'];
                return promotions.map(promotionPiece => ({
                    ...moveObject,
                    promotion: isWhitePiece ? promotionPiece.toUpperCase() : promotionPiece,
                }))
            }
            return { ...moveObject }
        })
        return moves;
    }

    #checkIfDangerousMove(currState, targetRow, targetCol) {
        const { piece, row: dRow, col: dCol } = currState;
        const board = this.#board;
        let isDangerous = false;
        const isWhitePiece = piece === piece.toUpperCase();
        const enemyPieces = isWhitePiece ? this.#getAllBlackPieces() : this.#getAllWhitePieces();
        const pawnAttackDirection = isWhitePiece ? 1 : -1;
        let tempPiece;
        // Temporarily remove the king from the board to avoid infinite loops
        const kingCoords = isWhitePiece ? this.get("K") : this.get("k");
        if (kingCoords) {
            tempPiece = board[kingCoords[0]][kingCoords[1]];
            board[kingCoords[0]][kingCoords[1]] = "";
        }
        // Check if any enemy piece can attack the target square
        isDangerous = enemyPieces.some(({ piece, row, col }) => {
            let moves;
            if (piece.toLowerCase() === "p") {
                // Handling pawn threats separately
                moves = [
                    [row + pawnAttackDirection, col - 1], // Attack left
                    [row + pawnAttackDirection, col + 1], // Attack right
                ];
                return moves.some(([r, c]) => r === targetRow && c === targetCol);
            } else {
                moves = this.#getAllPossibleMoves(piece, row, col);
                return moves.some(([r, c]) => r === targetRow && c === targetCol);
            }
        });
        // Restoring the king's originial position
        if (tempPiece) {
            board[kingCoords[0]][kingCoords[1]] = tempPiece;
        }
        return isDangerous;
    }
    getPieces(){
        return this.#turn ? this.#getAllBlackPieces() : this.#getAllWhitePieces()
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
            return false;
        }
        return true;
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
    #getCastleMoves(piece, row, col) {
        const moves = [], board = this.#board;
        if (this.inCheck()) return moves;
        const isWhite = piece === piece.toUpperCase();
        const castleFlags = isWhite ? this.#whiteCastle : this.#blackCastle;
        const kingRow = isWhite ? 7 : 0; // White's king is on row 7, Black's on row 0
        const kingCol = 4; // King starts at column 4

        const dangerousSquares = (squares) =>
            squares.some(([r, c]) =>
                this.#checkIfDangerousMove({ piece, row, col }, r, c)
            );

        // Add castling moves (no safety checks here, handled in `filterMovesLeadingCheck`)
        if (castleFlags.includes(isWhite ? "K" : "k")) {
            // Kingside castling
            if (!board[kingRow][5] && !board[kingRow][6] && !dangerousSquares([
                [kingRow, 5], // f1 or f8
                [kingRow, 6], // g1 or g8
            ])) { // Squares f1, g1 (or f8, g8)
                moves.push([kingRow, 6, ""]); // Move to g1 (White) or g8 (Black)
            }
        }

        if (castleFlags.includes(isWhite ? "Q" : "q")) {
            // Queenside castling
            if (!board[kingRow][3] && !board[kingRow][2] && !board[kingRow][1] &&
                !dangerousSquares([
                    [kingRow, 3], // d1 or d8
                    [kingRow, 2], // c1 or c8
                ])) { // Squares d1, c1, b1 (or d8, c8, b8)
                moves.push([kingRow, 2, ""]); // Move to c1 (White) or c8 (Black)
            }
        }
        return moves;
    }
    #validKingMoves(piece, row, col) {
        const moves = [], board = this.#board;
        const isWhite = piece === piece.toUpperCase();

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
                // Check if the target position is within the bounds of the board && not an ally
                if (targetRow >= 0 && targetRow < 8 && targetCol >= 0 && targetCol < 8 && (!board[targetRow][targetCol] || this.#getPieceColor(board[targetRow][targetCol]) !== isWhite)) {
                    const targetPiece = board[targetRow][targetCol];
                    moves.push([targetRow, targetCol, targetPiece]);
                }
            });

            const castleMoves = this.#getCastleMoves(piece, row, col);
            moves.push(...castleMoves);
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
    isDraw() {
        if (!this.gameOver()) return { draw: false };
        if (this.#halfmoveClock >= 50) {
            return {
                draw: true,
                type: '50-move rule'
            }
        }
        if (this.isStaleMate()) {
            return {
                draw: true,
                type: 'stalemate'
            }
        }
        return { draw: false }
    }
    gameOver() {
        if (this.#halfmoveClock >= 50 || this.isCheckMate() || this.isStaleMate()) return true;
        return false;
    }
}

export default Chess;