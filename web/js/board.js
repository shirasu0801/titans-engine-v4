// Board renderer - pure UI, no game logic
import { createPieceSVG } from './pieces.js';
import { AnimationEngine } from './animation.js';

export class BoardRenderer {
    constructor(game) {
        this.game = game;
        this.boardEl = document.getElementById('board');
        this.animation = new AnimationEngine();
        this.selectedSquare = null;
        this.legalMoves = [];
        this.isDragging = false;
        this.dragPiece = null;
        this.dragStartSquare = null;

        // Setup callbacks
        this.game.onBoardUpdate = () => this.render();
        this.game.onAIThinking = (thinking) => this.showAIThinking(thinking);

        // Setup drag and click handlers
        this.setupEventListeners();
    }

    render() {
        const state = this.game.getBoardState();
        const lastMove = this.game.getLastMove();

        this.boardEl.innerHTML = '';

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = this.createSquare(row, col, state, lastMove);
                this.boardEl.appendChild(square);
            }
        }
    }

    createSquare(row, col, state, lastMove) {
        const square = document.createElement('div');
        square.className = 'square';
        square.classList.add((row + col) % 2 === 0 ? 'light' : 'dark');
        square.dataset.row = row;
        square.dataset.col = col;

        // Highlight last move
        if (lastMove && lastMove.fromRow !== undefined) {
            if ((lastMove.fromRow === row && lastMove.fromCol === col) ||
                (lastMove.toRow === row && lastMove.toCol === col)) {
                square.classList.add('last-move');
            }
        }

        // Highlight selected square
        if (this.selectedSquare &&
            this.selectedSquare.row === row &&
            this.selectedSquare.col === col) {
            square.classList.add('selected');
        }

        // Highlight legal moves
        const isLegalMove = this.legalMoves.some(m => m.toRow === row && m.toCol === col);
        if (isLegalMove) {
            const move = this.legalMoves.find(m => m.toRow === row && m.toCol === col);
            if (move.isCapture) {
                square.classList.add('legal-capture');
            } else {
                square.classList.add('legal-move');
            }
        }

        // Add piece if present
        const piece = state.squares[row][col];
        if (piece) {
            const pieceEl = this.createPieceElement(piece, row, col, state);
            square.appendChild(pieceEl);

            // Highlight king in check
            if (piece.type === 0 && state.isCheck && piece.color === state.currentTurn) {
                square.classList.add('check');
            }
        }

        return square;
    }

    createPieceElement(piece, row, col, state) {
        const pieceDiv = document.createElement('div');
        pieceDiv.className = 'piece';

        // Check if this piece can be moved (is it player's turn and player's piece?)
        // Player is always white (color === 0)
        const isPlayerTurn = this.game.isPlayerTurn();
        const isPlayerPiece = piece.color === 0;

        if (isPlayerTurn && isPlayerPiece && !this.game.isGameOver()) {
            pieceDiv.classList.add('movable');
            pieceDiv.draggable = true;
        } else {
            pieceDiv.classList.add('inactive');
        }

        // Create SVG
        const svg = createPieceSVG(piece.type, piece.color);
        pieceDiv.appendChild(svg);

        pieceDiv.dataset.row = row;
        pieceDiv.dataset.col = col;

        return pieceDiv;
    }

    setupEventListeners() {
        // Click handling
        this.boardEl.addEventListener('click', (e) => this.handleClick(e));

        // Drag handling
        this.boardEl.addEventListener('mousedown', (e) => this.handleDragStart(e));
        document.addEventListener('mousemove', (e) => this.handleDragMove(e));
        document.addEventListener('mouseup', (e) => this.handleDragEnd(e));

        // Touch handling
        this.boardEl.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: false });
        document.addEventListener('touchmove', (e) => this.handleTouchMove(e), { passive: false });
        document.addEventListener('touchend', (e) => this.handleTouchEnd(e));

        // Promotion dialog
        document.querySelectorAll('.promotion-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const pieceType = parseInt(btn.dataset.piece);
                this.handlePromotion(pieceType);
            });
        });
    }

    handleClick(e) {
        if (this.isDragging) return;

        const square = e.target.closest('.square');
        if (!square) return;

        const row = parseInt(square.dataset.row);
        const col = parseInt(square.dataset.col);

        this.handleSquareInteraction(row, col);
    }

    handleSquareInteraction(row, col) {
        // If we have a selected piece and clicked on a legal move, make the move
        if (this.selectedSquare && this.legalMoves.some(m => m.toRow === row && m.toCol === col)) {
            const move = this.legalMoves.find(m => m.toRow === row && m.toCol === col);

            if (move.isPromotion) {
                // Store pending move and show promotion dialog
                this.pendingMove = {
                    fromRow: this.selectedSquare.row,
                    fromCol: this.selectedSquare.col,
                    toRow: row,
                    toCol: col
                };
                this.showPromotionDialog();
            } else {
                // Make the move
                this.game.makeMove(
                    this.selectedSquare.row,
                    this.selectedSquare.col,
                    row, col
                );
            }

            this.clearSelection();
            return;
        }

        // Otherwise, try to select a piece
        const state = this.game.getBoardState();
        const piece = state.squares[row][col];

        // Player is always white (color === 0)
        if (piece && this.game.isPlayerTurn() && piece.color === 0) {
            this.selectSquare(row, col);
            return;
        }

        this.clearSelection();
    }

    selectSquare(row, col) {
        this.selectedSquare = { row, col };
        this.legalMoves = this.game.getLegalMoves(row, col);
        this.render();
    }

    clearSelection() {
        this.selectedSquare = null;
        this.legalMoves = [];
        this.render();
    }

    // Drag handling
    handleDragStart(e) {
        const pieceEl = e.target.closest('.piece.movable');
        if (!pieceEl) return;

        e.preventDefault();

        const row = parseInt(pieceEl.dataset.row);
        const col = parseInt(pieceEl.dataset.col);

        this.startDrag(row, col, pieceEl, e.clientX, e.clientY);
    }

    startDrag(row, col, pieceEl, clientX, clientY) {
        this.isDragging = true;
        this.dragStartSquare = { row, col };
        this.legalMoves = this.game.getLegalMoves(row, col);

        // Create floating drag piece
        this.dragPiece = pieceEl.cloneNode(true);
        this.dragPiece.classList.add('dragging');
        this.dragPiece.style.position = 'fixed';
        this.dragPiece.style.pointerEvents = 'none';
        document.body.appendChild(this.dragPiece);

        // Position at cursor
        this.updateDragPosition(clientX, clientY);

        // Mark original as ghost
        pieceEl.classList.add('ghost');

        // Highlight legal moves
        this.selectedSquare = { row, col };
        this.render();
    }

    handleDragMove(e) {
        if (!this.isDragging || !this.dragPiece) return;
        this.updateDragPosition(e.clientX, e.clientY);
    }

    updateDragPosition(clientX, clientY) {
        if (!this.dragPiece) return;
        const size = this.dragPiece.offsetWidth || 52;
        this.dragPiece.style.left = (clientX - size / 2) + 'px';
        this.dragPiece.style.top = (clientY - size / 2) + 'px';
    }

    handleDragEnd(e) {
        if (!this.isDragging) return;

        // Find target square
        const target = document.elementFromPoint(e.clientX, e.clientY);
        const square = target?.closest('.square');

        if (square && this.dragStartSquare) {
            const toRow = parseInt(square.dataset.row);
            const toCol = parseInt(square.dataset.col);

            const move = this.legalMoves.find(m => m.toRow === toRow && m.toCol === toCol);

            if (move) {
                if (move.isPromotion) {
                    this.pendingMove = {
                        fromRow: this.dragStartSquare.row,
                        fromCol: this.dragStartSquare.col,
                        toRow, toCol
                    };
                    this.showPromotionDialog();
                } else {
                    this.game.makeMove(
                        this.dragStartSquare.row,
                        this.dragStartSquare.col,
                        toRow, toCol
                    );
                }
            }
        }

        this.endDrag();
    }

    endDrag() {
        if (this.dragPiece) {
            this.dragPiece.remove();
            this.dragPiece = null;
        }
        this.isDragging = false;
        this.dragStartSquare = null;
        this.clearSelection();
    }

    // Touch handling
    handleTouchStart(e) {
        const touch = e.touches[0];
        const pieceEl = document.elementFromPoint(touch.clientX, touch.clientY)?.closest('.piece.movable');

        if (!pieceEl) return;

        e.preventDefault();

        const row = parseInt(pieceEl.dataset.row);
        const col = parseInt(pieceEl.dataset.col);

        this.startDrag(row, col, pieceEl, touch.clientX, touch.clientY);
    }

    handleTouchMove(e) {
        if (!this.isDragging) return;
        e.preventDefault();
        const touch = e.touches[0];
        this.updateDragPosition(touch.clientX, touch.clientY);
    }

    handleTouchEnd(e) {
        if (!this.isDragging) return;

        const touch = e.changedTouches[0];
        const target = document.elementFromPoint(touch.clientX, touch.clientY);
        const square = target?.closest('.square');

        if (square && this.dragStartSquare) {
            const toRow = parseInt(square.dataset.row);
            const toCol = parseInt(square.dataset.col);

            const move = this.legalMoves.find(m => m.toRow === toRow && m.toCol === toCol);

            if (move) {
                if (move.isPromotion) {
                    this.pendingMove = {
                        fromRow: this.dragStartSquare.row,
                        fromCol: this.dragStartSquare.col,
                        toRow, toCol
                    };
                    this.showPromotionDialog();
                } else {
                    this.game.makeMove(
                        this.dragStartSquare.row,
                        this.dragStartSquare.col,
                        toRow, toCol
                    );
                }
            }
        }

        this.endDrag();
    }

    // Promotion dialog
    showPromotionDialog() {
        const dialog = document.getElementById('promotion-dialog');

        // Update piece colors in dialog (player is always white)
        dialog.querySelectorAll('.promotion-btn').forEach(btn => {
            const pieceType = parseInt(btn.dataset.piece);
            const svg = btn.querySelector('svg use');
            const pieceNames = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'];
            svg.setAttribute('href', `assets/pieces.svg#${pieceNames[pieceType]}-white`);
        });

        dialog.classList.remove('hidden');
    }

    handlePromotion(pieceType) {
        const dialog = document.getElementById('promotion-dialog');
        dialog.classList.add('hidden');

        if (this.pendingMove) {
            this.game.makeMove(
                this.pendingMove.fromRow,
                this.pendingMove.fromCol,
                this.pendingMove.toRow,
                this.pendingMove.toCol,
                pieceType
            );
            this.pendingMove = null;
        }
    }

    // AI thinking indicator
    showAIThinking(thinking) {
        const indicator = document.getElementById('ai-thinking');
        indicator.classList.toggle('hidden', !thinking);
    }
}
