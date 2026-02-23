// Main entry point - UI focused, delegates all logic to WASM engine
import { Game } from './game.js';
import { BoardRenderer } from './board.js';

let game = null;
let boardRenderer = null;

async function init() {
    const loadingOverlay = document.getElementById('loading-overlay');

    try {
        // Load WASM module
        const createModule = await import('/wasm-build/chess.js');
        const Module = await createModule.default();

        // Initialize game (calls C++ initGame)
        game = new Game(Module);
        boardRenderer = new BoardRenderer(game);

        // Setup UI event listeners
        setupUIListeners();

        // Initial render
        game.init();
        boardRenderer.render();

        // Hide loading overlay
        loadingOverlay.classList.add('hidden');

    } catch (error) {
        console.error('Failed to load chess engine:', error);
        loadingOverlay.innerHTML = `
            <p style="color: var(--accent);">Failed to load chess engine</p>
            <p style="font-size: 0.9rem; margin-top: 10px;">${error.message}</p>
            <button onclick="location.reload()" class="btn btn-primary" style="margin-top: 20px;">Retry</button>
        `;
    }
}

function setupUIListeners() {
    // New game button
    document.getElementById('new-game-btn').addEventListener('click', () => {
        game.init();
        boardRenderer.render();
    });

    // AI depth selector
    document.getElementById('ai-depth').addEventListener('change', (e) => {
        game.setAIDepth(parseInt(e.target.value));
    });
}

// Start initialization when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
