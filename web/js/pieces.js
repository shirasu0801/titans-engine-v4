// Piece SVG generator - pure rendering, no logic
// PieceType: 0=King, 1=Queen, 2=Rook, 3=Bishop, 4=Knight, 5=Pawn
// Color: 0=White, 1=Black

const PIECE_NAMES = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'];

export function createPieceSVG(pieceType, color) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 45 45');
    svg.setAttribute('class', 'piece-svg');

    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    const pieceName = PIECE_NAMES[pieceType];
    const colorName = color === 0 ? 'white' : 'black';
    use.setAttribute('href', `assets/pieces.svg#${pieceName}-${colorName}`);

    svg.appendChild(use);
    return svg;
}

// Get piece symbol for text display (fallback)
export function getPieceSymbol(pieceType, color) {
    const symbols = {
        white: ['♔', '♕', '♖', '♗', '♘', '♙'],
        black: ['♚', '♛', '♜', '♝', '♞', '♟']
    };
    const colorKey = color === 0 ? 'white' : 'black';
    return symbols[colorKey][pieceType] || '';
}
