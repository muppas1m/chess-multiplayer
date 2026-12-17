# Chess

Two-player chess in the browser, built with React. Both players share one board and take turns.

**Live demo:** https://chess-multiplayer-mahesh-muppasanis-projects.vercel.app

The rules are my own code, with no chess library behind them. Every piece gets its legal moves, a move that would leave your king in check is filtered out, and castling, en passant, promotion, checkmate and stalemate are all handled. Positions are tracked in FEN.

## Built with

React, React Bootstrap and Font Awesome, set up with Create React App. The move logic lives in [`src/components/Chess.js`](src/components/Chess.js).

## Run it locally

```bash
npm install
npm start
```

Then open http://localhost:3000.

## Credits

The piece images are the [standard set by Cburnett](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces/Standard_transparent) from Wikimedia Commons, used under the BSD licence.
