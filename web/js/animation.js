// Animation engine - pure UI effects, no game logic

export class AnimationEngine {
    constructor() {
        this.animations = new Map();
        this.rafId = null;
    }

    // Animate a piece moving from one square to another
    animateMove(pieceEl, fromX, fromY, toX, toY, duration = 250, onComplete = null) {
        const startTime = performance.now();
        const deltaX = toX - fromX;
        const deltaY = toY - fromY;

        const id = Symbol('move-animation');

        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Ease-out cubic
            const eased = 1 - Math.pow(1 - progress, 3);

            const currentX = fromX + deltaX * eased;
            const currentY = fromY + deltaY * eased;

            pieceEl.style.transform = `translate(${currentX}px, ${currentY}px)`;

            if (progress < 1) {
                this.animations.set(id, requestAnimationFrame(animate));
            } else {
                this.animations.delete(id);
                pieceEl.style.transform = '';
                if (onComplete) onComplete();
            }
        };

        this.animations.set(id, requestAnimationFrame(animate));
        return id;
    }

    // Animate piece capture (shake effect)
    animateCapture(pieceEl, duration = 200, onComplete = null) {
        pieceEl.classList.add('captured');

        setTimeout(() => {
            pieceEl.classList.remove('captured');
            if (onComplete) onComplete();
        }, duration);
    }

    // Animate piece appearing
    animateAppear(pieceEl, duration = 300) {
        pieceEl.classList.add('appearing');

        setTimeout(() => {
            pieceEl.classList.remove('appearing');
        }, duration);
    }

    // Animate promotion
    animatePromotion(pieceEl, duration = 400, onComplete = null) {
        pieceEl.classList.add('promoting');

        setTimeout(() => {
            pieceEl.classList.remove('promoting');
            if (onComplete) onComplete();
        }, duration);
    }

    // Stop all animations
    stopAll() {
        this.animations.forEach((rafId) => {
            cancelAnimationFrame(rafId);
        });
        this.animations.clear();
    }

    // Stop specific animation
    stop(id) {
        const rafId = this.animations.get(id);
        if (rafId) {
            cancelAnimationFrame(rafId);
            this.animations.delete(id);
        }
    }
}

// Easing functions
export const Easing = {
    linear: (t) => t,
    easeOutQuad: (t) => t * (2 - t),
    easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
    easeOutQuart: (t) => 1 - Math.pow(1 - t, 4),
    easeInOutQuad: (t) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
    easeOutBack: (t) => {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }
};
