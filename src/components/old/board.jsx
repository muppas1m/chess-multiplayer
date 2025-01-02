import React, { useEffect, useState } from "react";
import "./ChessBoard.css";
import "@fortawesome/fontawesome-free/css/all.css";
import {
  initialBoard,
  pieceIcons,
  getPieceCoords,
  isCheckMate,
  isStaleMate,
  isKingInCheck,
  getMovesOfThePiece,
  calculateBestMove,
} from "./utils.js";
import StatusModal from "../gameStatusModal.js";

const ChessBoard = () => {
  const [chessBoard, setChessBoard] = useState(initialBoard.map((row) => [...row]));
  const [selectedPiece, setSelectedPiece] = useState(null);
  const [validMoves, setValidMoves] = useState([]);
  const [turn, setTurn] = useState(1);
  const [gameLog, setGameLog] = useState([]);
  const [trace, setTrace] = useState(null);
  const [moment, setMoment] = useState([]);
  const [gameOver, setGameOver] = useState({
    status: false,
    modal: false,
    title: "Game Over",
    message: "",
    closeText: "Close",
  });

  const handleSquareClick = (piece, row, col) => {
    if (selectedPiece && isCurrentMoment()) {
      const isValidMove = validMoves.some((move) => move[0] === row && move[1] === col);
      if (isValidMove) {
        editGameLog(piece, row, col);
        setSelectedPiece(null);
        setValidMoves([]);
        return;
      }
    }
    if (piece) {
      setSelectedPiece({ piece, row, col });
      if (isCurrentMoment()) {
        const moves = getMovesOfThePiece(chessBoard, turn, piece, row, col);
        setValidMoves(moves);
      }
    }
  };

  const getBoardCodeFromAxis = (row, col) => {
    const rowCode = 8 - row;
    const colCode = String.fromCharCode("a".charCodeAt(0) + col);
    return colCode + rowCode;
  };

  const getAxisFromBoardCode = (code) => {
    if (!code) return null;
    const axis = [8 - code[1], code[0].charCodeAt(0) - "a".charCodeAt(0)];
    return axis;
  };

  const makeNextMove = () => {
    let winOdds = 0.3; // <=0.3 beginner, <=0.6 intermediate, <=1.0 advanced
    const move = calculateBestMove(chessBoard, turn);
    return move;
  };

  // useEffect(() => {
  //   if(!turn && !gameOver.status){
  //     setTimeout(makeNextMove, 250);
  //   }
  // }, [turn])

  const editGameLog = (piece, row, col) => {
    if (turn) {
      const move = [
        {
          turn,
          piece: selectedPiece.piece,
          prev: getBoardCodeFromAxis(selectedPiece.row, selectedPiece.col),
          curr: getBoardCodeFromAxis(row, col),
          captured: piece || null,
        },
        null,
      ];
      setGameLog([...gameLog, move]);
    } else {
      const tempLog = [...gameLog];
      tempLog[tempLog.length - 1][1] = {
        turn,
        piece: selectedPiece.piece,
        prev: getBoardCodeFromAxis(selectedPiece.row, selectedPiece.col),
        curr: getBoardCodeFromAxis(row, col),
        captured: piece || null,
      };
      setGameLog([...tempLog]);
    }
  };

  useEffect(() => {
    // update board state using gameLog
    // updated the board till the moment user in
    const board = initialBoard.map((row) => [...row]);
    let prevTrace,
      currTrace,
      currTurn = 1;
    for (let i = 0; i < gameLog.length; i++) {
      if (moment) {
        const [wMove, bMove] = gameLog[i];
        let { turn, piece, prev, curr, captured } = wMove;
        let prevAxis = getAxisFromBoardCode(prev);
        let currAxis = getAxisFromBoardCode(curr);
        board[prevAxis[0]][prevAxis[1]] = "";
        board[currAxis[0]][currAxis[1]] = piece;
        prevTrace = [prevAxis[0], prevAxis[1]];
        currTrace = [currAxis[0], currAxis[1]];
        currTurn = turn;

        if (bMove && !(i === moment[0] && !moment[1])) {
          let { turn, piece, prev, curr, captured } = bMove;
          prevAxis = getAxisFromBoardCode(prev);
          currAxis = getAxisFromBoardCode(curr);
          board[prevAxis[0]][prevAxis[1]] = "";
          board[currAxis[0]][currAxis[1]] = piece;
          prevTrace = [prevAxis[0], prevAxis[1]];
          currTrace = [currAxis[0], currAxis[1]];
          currTurn = turn;
        }
      }

      if (!moment || (moment && i === moment[0])) {
        setTrace(() => (prevTrace && currTrace ? { prev: prevTrace, curr: currTrace } : null));
        setChessBoard(board);
        setTurn(!currTurn);
        break;
      }
    }
  }, [gameLog, moment]);

  useEffect(() => {
    if (isCheckMate(chessBoard, turn)) {
      setGameOver({
        status: true,
        modal: true,
        message: `${turn ? "Black" : "White"} Wins by Checkmate!`,
        title: "Game Over",
        closeText: "Close",
      });
    } else if (isStaleMate(chessBoard, turn)) {
      setGameOver({
        status: true,
        modal: true,
        message: `Game Draw by Stalemate`,
        title: "Game Over",
        closeText: "Close",
      });
    }
  }, [chessBoard, turn]);

  const renderBoard = () => {
    const board = [];

    for (let row = 0; row < 8; row++) {
      const squares = [];
      for (let col = 0; col < 8; col++) {
        // Alternate colors based on row and column indices
        const isBlack = (row + col) % 2 === 1;

        const piece = chessBoard[row][col];
        const isWhitePiece = piece === piece.toUpperCase(); // White pieces are uppercase

        const isValidMove = validMoves.some((move) => move[0] === row && move[1] === col);
        const isCaptureMove = validMoves.some((move) => move[0] === row && move[1] === col && chessBoard[row][col]);
        const isSelected =
          (selectedPiece && selectedPiece.row === row && selectedPiece.col === col) ||
          (trace && trace.prev[0] === row && trace.prev[1] === col) ||
          (trace && trace.curr[0] === row && trace.curr[1] === col);
        const kingInThreat = isKingInCheck(chessBoard, turn);
        const kingCoords = turn ? getPieceCoords(chessBoard, "K") : getPieceCoords(chessBoard, "k");
        let threatSquare = false;
        if (kingInThreat && kingCoords) {
          threatSquare = kingCoords[0] === row && kingCoords[1] === col;
        }
        squares.push(
          <div
            key={`${row}-${col}`}
            className={`square ${isBlack ? "black" : "white"} ${isSelected ? "selected" : ""} ${
              threatSquare ? "danger" : ""
            }`}
            onClick={() => handleSquareClick(piece, row, col)}
          >
            {piece && <i className={pieceIcons[piece]} style={{ color: isWhitePiece ? "#fff" : "#454545" }}></i>}
            {isCaptureMove ? (
              <div className="capture-move"></div>
            ) : isValidMove ? (
              <div className="valid-move-dot"></div>
            ) : (
              ""
            )}
            {!col && <div className="rowCodes">{8 - row}</div>}
            {row === 7 && <div className="colCodes">{String.fromCharCode("a".charCodeAt(0) + col)}</div>}
          </div>
        );
      }
      board.push(
        <div key={row} className="boardRow">
          {squares}
        </div>
      );
    }
    return board;
  };

  const goToMove = (row, col) => {
    if (row < 0) setMoment(null);
    else setMoment([row, col]);
    setValidMoves([]);
    setSelectedPiece(null);
  };

  const prevMove = () => {
    if (!moment) return;
    const [row, col] = moment;
    const [prevRow, prevCol] = [row - (col ? 0 : 1), col ? 0 : 1];
    if (prevRow < 0) goToMove(-1);
    return goToMove(prevRow, prevCol);
  };

  const nextMove = () => {
    const [row, col] = moment || (!moment && gameLog.length && [-1, 1]);
    const [nextRow, nextCol] = [row + (col ? 1 : 0), col ? 0 : 1];
    if (!gameLog[nextRow] || (nextCol && gameLog[nextRow] && !gameLog[nextRow][1])) return;
    return goToMove(nextRow, nextCol);
  };

  useEffect(() => {
    if (!gameLog.length) return;
    const length = gameLog.length - 1;
    const [w, b] = gameLog[length];
    setMoment([length >= 0 ? length : 0, b ? 1 : 0]);
  }, [gameLog]);

  const isCurrentMoment = () => {
    if (!gameLog.length || !moment) return true;
    const length = gameLog.length - 1;
    const [w, b] = gameLog[length];
    const [row, col] = [length >= 0 ? length : 0, b ? 1 : 0];
    return row === moment[0] && col === moment[1];
  };

  const renderLog = () => {
    const [row = null, col = null] = moment || [];
    return gameLog.map(([whiteMove, blackMove], i) => {
      if (!whiteMove && !blackMove) return;
      let whiteText = "";
      let { piece, prev, curr, captured } = whiteMove;
      let pieceIcon = <i className={pieceIcons[piece]} style={{ color: "#fff" }}></i>;

      whiteText = (
        <td
          className={`py-0 text-white rounded ${row === i && col === 0 ? "text-bg-info" : ""}`}
          onClick={() => goToMove(i, 0)}
        >
          {pieceIcon} {prev}
          {captured ? <i className="fa-solid fa-xmark mx-1"></i> : <i className="fa-solid fa-arrow-right mx-1"></i>}
          {captured ? <i className={pieceIcons[captured]} style={{ color: "#454545" }}></i> : ""} {curr}
        </td>
      );

      let blackText = null;
      if (blackMove) {
        let { piece, prev, curr, captured } = blackMove;
        pieceIcon = <i className={pieceIcons[piece]} style={{ color: "#454545" }}></i>;
        blackText = (
          <td
            className={`py-0 text-white rounded ${row === i && col === 1 ? "text-bg-info" : ""}`}
            onClick={() => goToMove(i, 1)}
          >
            {pieceIcon} {prev}
            {captured ? <i className="fa-solid fa-xmark mx-1"></i> : <i className="fa-solid fa-arrow-right mx-1"></i>}
            {captured ? <i className={pieceIcons[captured]} style={{ color: "#fff" }}></i> : ""} {curr}
          </td>
        );
      }
      return (
        <tr key={i}>
          <th scope="row" className="py-0 text-white">
            {i + 1}
            {"."}
          </th>
          {whiteText}
          {blackText || <td></td>}
        </tr>
      );
    });
  };

  const startNewGame = () => {
    setChessBoard(initialBoard.map((row) => [...row]));
    setSelectedPiece(null);
    setValidMoves([]);
    setTurn(1);
    setGameLog([]);
    setTrace(null);
    setMoment([]);
    setGameOver({ status: false, modal: false, title: "Game Over", message: "", closeText: "Close" });
  };

  return (
    <div className="board-container">
      <div className="chess-board">{renderBoard()}</div>
      <div className="log-board">
        <table className="table log-table border-bottom border-secondary-subtle">
          <tbody>{renderLog()}</tbody>
        </table>
        <div className="controls d-flex gap-3">
          <button className="btn btn-sm btn-primary border flex-grow-1" onClick={startNewGame}>
            New Game
          </button>
          <button className="btn btn-sm btn-secondary border flex-grow-1">Hint</button>
          <button className="btn btn-sm btn-secondary border" onClick={() => prevMove()}>
            <i className="fa-solid fa-chevron-left"></i>
          </button>
          <button className="btn btn-sm btn-secondary border" onClick={() => nextMove()}>
            <i className="fa-solid fa-chevron-right"></i>
          </button>
        </div>
      </div>
      {gameOver.modal && (
        <StatusModal
          show={gameOver.modal}
          onHide={() => setGameOver((p) => ({ ...p, modal: false }))}
          title={gameOver.title}
          message={gameOver.message}
          closeText={gameOver.closeText}
        />
      )}
    </div>
  );
};

export default ChessBoard;
