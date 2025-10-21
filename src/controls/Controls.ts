import type Game from '../game/Game';

export class Controls {
    constructor(private readonly game?: Game) {
        this.handleKeyPress = this.handleKeyPress.bind(this);
        this.bindControls();
    }

    bindControls(): void {
        document.addEventListener('keydown', this.handleKeyPress);
    }

    private handleKeyPress(event: KeyboardEvent): void {
        switch (event.key) {
            // WASD for 4-directional movement (North, West, South, East)
            case 'a':
            case 'A':
                this.game?.moveActiveLeft();
                break;
            case 'd':
            case 'D':
                this.game?.moveActiveRight();
                break;
            case 'w':
            case 'W':
                this.game?.moveActiveForward();
                break;
            case 's':
            case 'S':
                this.game?.moveActiveBackward();
                break;
            // Arrow keys also work
            case 'ArrowLeft':
                this.game?.moveActiveLeft();
                break;
            case 'ArrowRight':
                this.game?.moveActiveRight();
                break;
            case 'ArrowUp':
                this.game?.moveActiveForward();
                break;
            case 'ArrowDown':
                this.game?.moveActiveBackward();
                break;
            // Q/E for rotation
            case 'q':
            case 'Q':
                this.game?.rotateActive('z', -1);
                break;
            case 'e':
            case 'E':
                this.game?.rotateActive('z', 1);
                break;
            // R for Y-axis rotation
            case 'r':
            case 'R':
                event.preventDefault();
                this.game?.rotateActive('y');
                break;
            case ' ': // Spacebar hard drop
                event.preventDefault();
                this.game?.hardDrop();
                break;
            case 'Shift': // Soft drop (down)
                this.game?.softDrop();
                break;
            case 'Control': // Move up
                event.preventDefault();
                this.game?.moveActiveUp();
                break;
            case 'p':
            case 'P':
                event.preventDefault();
                this.togglePause();
                break;
            case 't':
            case 'T':
                event.preventDefault();
                this.restart();
                break;
            case 'h':
            case 'H':
                event.preventDefault();
                this.game?.holdPiece();
                break;
            default:
                break;
        }
    }

    private togglePause(): void {
        if (!this.game) return;
        const state = this.game.getState();
        if (state.phase === 'running') {
            this.game.stop();
        } else if (state.phase === 'paused') {
            this.game.resume();
        }
    }

    private restart(): void {
        if (!this.game) return;
        this.game.start();
    }
}