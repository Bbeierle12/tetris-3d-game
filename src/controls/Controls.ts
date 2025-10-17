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
            case 'ArrowLeft':
                this.game?.moveActiveLeft();
                break;
            case 'ArrowRight':
                this.game?.moveActiveRight();
                break;
            case 'ArrowDown':
                this.game?.softDrop();
                break;
            case 'ArrowUp':
                this.game?.rotateActive('y');
                break;
            case 'q':
            case 'Q':
                this.game?.rotateActive('z', -1);
                break;
            case 'e':
            case 'E':
                this.game?.rotateActive('z', 1);
                break;
            case 'w':
            case 'W':
                this.game?.moveActiveForward();
                break;
            case 's':
            case 'S':
                this.game?.moveActiveBackward();
                break;
            case ' ': // Spacebar hard drop
                event.preventDefault();
                this.game?.hardDrop();
                break;
            case 'p':
            case 'P':
                event.preventDefault();
                this.togglePause();
                break;
            case 'r':
            case 'R':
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