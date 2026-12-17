import { useEffect, useState } from "react";
import Chess from "./Chess";
import { pieceIcons } from "./utils";
import "./ChessBoard.css";
import "@fortawesome/fontawesome-free/css/all.css";
import StatusModal from "./gameStatusModal";
import { Dropdown } from "react-bootstrap";

const TempBoard = () => {
  const [chess] = useState(new Chess("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"));
  const [fen, setFen] = useState(chess.fen());
  const [selectedPiece, setSelectedPiece] = useState(null);
  const [validMoves, setValidMoves] = useState([]);
  const [gameOver, setGameOver] = useState({
    status: false,
    modal: false,
    title: "Game Over",
    message: "",
    closeText: "Close",
  });
  const [promotion, setPromotion] = useState(null);
  const [flip, setFlip] = useState(false);

  const handleSquareClick = (piece, row, col, options = null) => {
    if (selectedPiece) {
      const validMove = validMoves.find((move) => move.to === getCodeFromAxis(row, col) && move.from === getCodeFromAxis(selectedPiece.row, selectedPiece.col) && (!options || (options && move.promotion && options.promotionPiece===move.promotion)));
      if (validMove && !promotion && selectedPiece.piece.toLowerCase() === "p" && (!row || row === 7)) {
        setPromotion({ selectedPiece, row, col });
        return;
      } else {
        setPromotion(null);
      }
      if (validMove) {
        // console.log(validMove, piece);
        chess.move(validMove);
        const updatedFen = chess.fen();
        setFen(updatedFen);
        setSelectedPiece(null);
        setValidMoves([]);
        return;
      } else if (!piece) {
        setSelectedPiece(null);
        setValidMoves([]);
        return;
      }
    }
    if (piece) {
      setSelectedPiece({ piece, row, col });
      if (true) {
        const moves = chess.getMoves(piece, row, col);
        if (moves) {
          console.log(moves)
          setValidMoves(moves);
        }
      }
    }
  };
// 123
  // function makeRandomMove () {
  //   if (chess.gameOver()) return
  //   // let possibleMoves = chess.getMoves()
  
  //   // exit if the chess is over
    
  //   let bestMove = findBestMove(chess, 5);
  //   // let randomIdx = Math.floor(Math.random() * possibleMoves.length)
  //   chess.move(bestMove)
  //   const updatedFen = chess.fen()
  //   setFen(updatedFen);
  
  //   window.setTimeout(makeRandomMove, 500)
  // }

  // useEffect(() => {
  //   window.setTimeout(makeRandomMove, 500)
  // }, [])

  useEffect(() => {
    const turn = chess.turn();
    const gameOver = chess.gameOver();
    if (!gameOver) return;
    const result = chess.isDraw();
    if (result.draw) {
      return setGameOver({
        status: true,
        modal: true,
        message: `Game draw by ${result.type}`,
        title: "Game Over",
        closeText: "Close",
      });
    }
    if (chess.isCheckMate()) {
      setGameOver({
        status: true,
        modal: true,
        message: `${turn ? "Black" : "White"} Wins by Checkmate!`,
        title: "Game Over",
        closeText: "Close",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen]);
  const getCodeFromAxis = (row, col) => {
    const rowCode = 8 - row;
    const colCode = String.fromCharCode("a".charCodeAt(0) + col);
    return colCode + rowCode;
}
  const renderBoard = () => {
    const board = [];
    const chessBoard = chess.board();
    const trace = chess.getTrace();
    const promotionSelect = promotion && promotion?.selectedPiece;
    for (let row = flip ? 7 : 0; flip ? row >= 0 : row < 8; row += flip ? -1 : 1) {
      const squares = [];
      for (let col = flip ? 7 : 0; flip ? col >= 0 : col < 8; col += flip ? -1 : 1) {
        // Alternate colors based on row and column indices
        const isBlack = (row + col) % 2 === 1;

        const piece =
          promotionSelect && promotionSelect.row === row && promotionSelect.col === col ? "" : chessBoard[row][col];
        const isWhitePiece = piece === piece.toUpperCase(); // White pieces are uppercase
        const isValidMove = promotionSelect ? false : validMoves.some((move) => move.to === getCodeFromAxis(row, col));
        const isCaptureMove = promotionSelect
          ? false
          : validMoves.some((move) => move.to === getCodeFromAxis(row, col) && chessBoard[row][col]);
        const isSelected =
          (selectedPiece && selectedPiece.row === row && selectedPiece.col === col) ||
          (trace && trace.prev[0] === row && trace.prev[1] === col) ||
          (trace && trace.curr[0] === row && trace.curr[1] === col);
        const kingInThreat = chess.inCheck();
        let threatSquare = false;
        if (kingInThreat) {
          const kingCoords = chess.get(chess.turn() ? "K" : "k");
          threatSquare = kingCoords[0] === row && kingCoords[1] === col;
        }
        const promotionMenu = promotionSelect && row === promotion.row && col === promotion.col;
        let menuClassName =
          (promotionMenu && `px-0 py-2 text-center ${promotionSelect.piece === "P" ? "text-light" : ""}`) || "";
        const selectPromotion = (e, promotionPiece = "") => {
          if (e) e.stopPropagation();
          if (!promotionSelect || !promotionPiece) return;
          if (promotionSelect.piece === "p") promotionPiece = promotionPiece.toLowerCase();
          return handleSquareClick(piece, row, col, { promotion: true, promotionPiece });
        };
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
            {(flip ? col === 7 : !col) && <div className="rowCodes">{8 - row}</div>}
            {row === (flip ? 0 : 7) && <div className="colCodes">{String.fromCharCode("a".charCodeAt(0) + col)}</div>}
            {promotionMenu && (
              <Dropdown
                show={true}
                className="d-inline promotion-menu"
                style={{ [`${!row ? "top" : "bottom"}`]: "0px" }}
              >
                <Dropdown.Toggle className="menu-toggle" id="dropdown-autoclose-true"></Dropdown.Toggle>
                <Dropdown.Menu className="menu-list">
                  <Dropdown.Item className={menuClassName} onClick={(e) => selectPromotion(e, "Q")}>
                    <i className={pieceIcons["Q"]}></i>
                  </Dropdown.Item>
                  <Dropdown.Item className={menuClassName} onClick={(e) => selectPromotion(e, "R")}>
                    <i className={pieceIcons["R"]}></i>
                  </Dropdown.Item>
                  <Dropdown.Item className={menuClassName} onClick={(e) => selectPromotion(e, "B")}>
                    <i className={pieceIcons["B"]}></i>
                  </Dropdown.Item>
                  <Dropdown.Item className={menuClassName} onClick={(e) => selectPromotion(e, "N")}>
                    <i className={pieceIcons["N"]}></i>
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            )}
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
    const setMoment = (value) => {
      const fen = chess.goToHistory(value);
      setFen(fen);
    };
    if (row < 0) setMoment(null);
    else setMoment([row, col]);
    setValidMoves([]);
    setSelectedPiece(null);
  };

  const prevMove = () => {
    const moment = chess.history()[1];
    if (!moment) return;
    const [row, col] = moment;
    const [prevRow, prevCol] = [row - (col ? 0 : 1), col ? 0 : 1];
    if (prevRow < 0) goToMove(-1);
    return goToMove(prevRow, prevCol);
  };

  const nextMove = () => {
    const [gameLog, moment] = chess.history();
    const [row, col] = moment || (!moment && gameLog.length && [-1, 1]);
    const [nextRow, nextCol] = [row + (col ? 1 : 0), col ? 0 : 1];
    if (!gameLog[nextRow] || (nextCol && gameLog[nextRow] && !gameLog[nextRow][1])) return;
    return goToMove(nextRow, nextCol);
  };

  const startNewGame = () => {
    const fen = chess.reset();
    setFen(fen);
    setSelectedPiece(null);
    setValidMoves([]);
    setGameOver({ status: false, modal: false, title: "Game Over", message: "", closeText: "Close" });
  };

  const handleFlip = () => {
    setFlip(!flip);
  };

  const renderLog = () => {
    const [gameLog, moment] = chess.history();
    const [row = null, col = null] = moment || [];

    return gameLog.map(([whiteMove, blackMove], i) => {
      if (!whiteMove && !blackMove) return null;
      let whiteText = "",
        pieceIcon;
      if (whiteMove) {
        let { piece, prev, curr, captured, promoted } = whiteMove;
        pieceIcon = <i className={pieceIcons[piece]} style={{ color: "#fff" }}></i>;

        whiteText = (
          <td
            className={`py-0 text-white rounded text-start ${row === i && col === 0 ? "text-bg-info" : ""}`}
            onClick={() => goToMove(i, 0)}
          >
            <div>
              {pieceIcon} {prev}
              {captured ? <i className="fa-solid fa-xmark mx-1"></i> : <i className="fa-solid fa-arrow-right mx-1"></i>}
              {captured ? <i className={pieceIcons[captured]} style={{ color: "#454545" }}></i> : ""} {curr}{" "}
              {promoted && <i className="fa-solid fa-equals"></i>}
              {promoted && <i className={pieceIcons[promoted]}></i>}
            </div>
          </td>
        );
      }

      let blackText = null;
      if (blackMove) {
        let { piece, prev, curr, captured, promoted } = blackMove;
        pieceIcon = <i className={pieceIcons[piece]} style={{ color: "#454545" }}></i>;
        blackText = (
          <td
            className={`py-0 text-white rounded text-start ${row === i && col === 1 ? "text-bg-info" : ""}`}
            onClick={() => goToMove(i, 1)}
          >
            <div>
              {pieceIcon} {prev}
              {captured ? <i className="fa-solid fa-xmark mx-1"></i> : <i className="fa-solid fa-arrow-right mx-1"></i>}
              {captured ? <i className={pieceIcons[captured]} style={{ color: "#fff" }}></i> : ""} {curr}{" "}
              {promoted && <i className="fa-solid fa-equals"></i>}{" "}
              {promoted && <i className={pieceIcons[promoted]} style={{ color: "#454545" }}></i>}
            </div>
          </td>
        );
      }
      return (
        <tr key={i}>
          <th scope="row" className="py-0 text-white">
            {i + 1}
            {"."}
          </th>
          {whiteText || <td></td>}
          {blackText || <td></td>}
        </tr>
      );
    });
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
          <button className="btn btn-sm btn-secondary border flex-grow-1" onClick={handleFlip}>
            Flip
          </button>
          <button className="btn btn-sm btn-secondary border" onClick={() => prevMove()}>
            <i className="fa-solid fa-chevron-left"></i>
          </button>
          <button className="btn btn-sm btn-secondary border" onClick={() => nextMove()}>
            <i className="fa-solid fa-chevron-right"></i>
          </button>
        </div>
        <div className="my-2 text-start">
          <div>Fen:</div>
          <p style={{ fontSize: "0.8rem", wordBreak: "break-all" }}>{fen}</p>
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

export default TempBoard;
