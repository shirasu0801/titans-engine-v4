// Game controller - thin wrapper around WASM engine
// All game logic is handled by C++, this just provides a clean JS interface

export class Game {
    constructor(wasmModule) {
        this.wasm = wasmModule;
        this.onBoardUpdate = null;
        this.onGameEnd = null;
        this.onAIThinking = null;
    }

    // Initialize/reset game - delegates to C++
    init() {
        this.wasm.initGame();
        this.updateUI();
    }

    // Get board state from C++ engine
    getBoardState() {
        const stateJson = this.wasm.getBoardState();
        return JSON.parse(stateJson);
    }

    // Get legal moves for a piece - all logic in C++
    getLegalMoves(row, col) {
        const movesJson = this.wasm.getLegalMoves(row, col);
        return JSON.parse(movesJson);
    }

    // Make a move - all validation in C++
    makeMove(fromRow, fromCol, toRow, toCol, promotionPiece = -1) {
        const success = this.wasm.makeMove(fromRow, fromCol, toRow, toCol, promotionPiece);

        if (success) {
            this.updateUI();

            // Check if it's AI's turn (use setTimeout to allow UI to update first)
            if (!this.isGameOver() && !this.isPlayerTurn()) {
                setTimeout(() => this.triggerAIMove(), 100);
            }
        }

        return success;
    }

    // Get AI move and execute it
    async triggerAIMove() {
        if (this.isGameOver()) return;

        // Show thinking indicator
        if (this.onAIThinking) {
            this.onAIThinking(true);
        }

        // Run AI in next frame to allow UI update
        await new Promise(resolve => setTimeout(resolve, 50));

        // Get best move from C++ AI
        const moveJson = this.wasm.getAIMove();
        const move = JSON.parse(moveJson);

        // Hide thinking indicator
        if (this.onAIThinking) {
            this.onAIThinking(false);
        }

        if (move && move.fromRow !== undefined) {
            // Execute the AI's move
            this.wasm.makeMove(
                move.fromRow, move.fromCol,
                move.toRow, move.toCol,
                move.promotionPiece || -1
            );
            this.updateUI();
        }
    }

    // Check if it's the human player's turn (player is always white)
    isPlayerTurn() {
        return this.wasm.getCurrentTurn() === 0;
    }

    // Check if game is over - from C++
    isGameOver() {
        return this.wasm.isGameOver();
    }

    // Get game status - from C++
    getGameStatus() {
        return this.wasm.getGameStatus();
    }

    // Get last move - from C++
    getLastMove() {
        const moveJson = this.wasm.getLastMove();
        return JSON.parse(moveJson);
    }

    // Get current turn (0 = white, 1 = black) - from C++
    getCurrentTurn() {
        return this.wasm.getCurrentTurn();
    }

    // Set AI difficulty - calls C++
    setAIDepth(depth) {
        this.wasm.setAIDepth(depth);
    }

    // Update UI elements based on game state
    updateUI() {
        const state = this.getBoardState();

        // Update turn indicator
        const turnIndicator = document.getElementById('turn-indicator');
        const turnText = document.getElementById('turn-text');
        const isWhiteTurn = state.currentTurn === 0;

        // Reset classes
        turnIndicator.className = '';

        // Update game status
        const statusEl = document.getElementById('game-status');
        statusEl.className = '';

        if (state.gameOver) {
            // Show game result in turn indicator
            turnIndicator.classList.add('game-over');

            switch (state.status) {
                case 'white_wins':
                    // Player (white) wins
                    turnIndicator.classList.add('victory');
                    turnText.textContent = '🏆 あなたの勝ち！';
                    statusEl.textContent = 'チェックメイト';
                    break;
                case 'black_wins':
                    // AI (black) wins
                    turnIndicator.classList.add('defeat');
                    turnText.textContent = '😔 あなたは負けました。';
                    statusEl.textContent = 'チェックメイト';
                    break;
                case 'stalemate':
                    turnIndicator.classList.add('draw');
                    turnText.textContent = '🤝 引き分けました';
                    statusEl.textContent = 'ステイルメイト';
                    break;
                case 'draw':
                    turnIndicator.classList.add('draw');
                    turnText.textContent = '🤝 引き分けました';
                    statusEl.textContent = '引き分け';
                    break;
            }

        } else {
            // Normal turn display
            turnIndicator.classList.add(isWhiteTurn ? 'white-turn' : 'black-turn');
            turnText.textContent = isWhiteTurn ? 'あなたの番です' : 'コンピューターのターンです';

            if (state.isCheck) {
                turnIndicator.classList.add('check');
                turnText.textContent = isWhiteTurn ? '⚠️ チェック！あなたの番です' : '⚠️ チェック！';
                statusEl.textContent = 'チェック！';
                statusEl.classList.add('check');
            } else {
                statusEl.textContent = 'ゲーム中';
            }
        }

        // Callback for board renderer
        if (this.onBoardUpdate) {
            this.onBoardUpdate(state);
        }
    }

}
