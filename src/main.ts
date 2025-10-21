import Game from './game/Game';
import { Renderer } from './renderer/Renderer';
import { Controls } from './controls/Controls';
import { Board } from './game/Board';
import { AudioManager } from './audio/AudioManager';
import { ParticleSystem } from './effects/ParticleSystem';
import { CameraEffects } from './effects/CameraEffects';
import { SettingsMenu } from './ui/SettingsMenu';
import type { GameEvent } from './game/Game';
import * as THREE from 'three';

const runGame = () => {
  const renderer = new Renderer('gameCanvas');
  const board = new Board(10, 20, 10);
  const game = new Game(board, renderer);
  new Controls(game);

  // Initialize audio and particle systems
  const audioManager = new AudioManager();
  const particleSystem = new ParticleSystem(renderer.getScene());
  const cameraEffects = new CameraEffects(renderer.getCamera());
  const settingsMenu = new SettingsMenu(audioManager);

  // Wire up settings button
  document.getElementById('settings-btn')?.addEventListener('click', () => {
    settingsMenu.toggle();
  });

  // Initialize audio on first user interaction
  let audioInitialized = false;
  const initAudio = () => {
    if (!audioInitialized) {
      audioManager.initialize();
      audioManager.startMusic();
      audioInitialized = true;
    }
  };
  document.addEventListener('keydown', initAudio, { once: true });
  document.addEventListener('click', initAudio, { once: true });

  // Listen to game events for audio/effects
  game.addEventListener((event: GameEvent) => {
    switch (event.type) {
      case 'move':
        audioManager.playSFX('move');
        break;
      case 'rotate':
        audioManager.playSFX('rotate');
        break;
      case 'drop':
        audioManager.playSFX('drop');
        cameraEffects.shake(0.5, 0.15);
        break;
      case 'lock':
        audioManager.playSFX('lock');
        particleSystem.emitPieceLock(
          new THREE.Vector3(event.position.x, event.position.y, event.position.z),
          new THREE.Color(event.piece.color)
        );
        break;
      case 'lineClear':
        audioManager.playSFX('lineClear');
        cameraEffects.shake(0.3, 0.25);
        // Emit particles for each cleared plane
        event.yPositions.forEach(y => {
          particleSystem.emitLineClear(y, new THREE.Color(0x4cc0ff));
        });
        break;
      case 'levelUp':
        audioManager.playSFX('levelUp');
        break;
      case 'gameOver':
        audioManager.playSFX('gameOver');
        audioManager.stopMusic();
        cameraEffects.shake(1.0, 0.5);
        // Emit explosion at center of board
        particleSystem.emitExplosion(new THREE.Vector3(5, 10, 5));
        break;
      case 'hold':
        audioManager.playSFX('move');
        break;
      case 'combo':
        // Show combo popup
        showCombo(event.combo, event.score);
        break;
    }
  });

  // Combo display helper
  const showCombo = (combo: number, score: number) => {
    const comboEl = document.getElementById('combo-display');
    if (comboEl) {
      comboEl.textContent = `${combo}x COMBO! +${score}`;
      comboEl.classList.add('show');
      setTimeout(() => {
        comboEl.classList.remove('show');
      }, 1000);
    }
  };

  // Create HUD elements
  const hud = document.createElement('div');
  hud.id = 'hud';
  hud.innerHTML = `
    <div class="hud-panel">
      <div class="hud-item">
        <span class="hud-label">Score:</span>
        <span class="hud-value" id="score">0</span>
      </div>
      <div class="hud-item">
        <span class="hud-label">Level:</span>
        <span class="hud-value" id="level">1</span>
      </div>
      <div class="hud-item">
        <span class="hud-label">Lines:</span>
        <span class="hud-value" id="lines">0</span>
      </div>
    </div>
    <div class="controls-hint">
      <p><strong>Controls:</strong></p>
      <p>WASD: Move (W: Forward, A: Left, S: Back, D: Right)</p>
      <p>Ctrl: Up | Shift: Down | Space: Hard Drop</p>
      <p>Q/E: Rotate Z | R: Rotate Y</p>
      <p>H: Hold | P: Pause | T: Restart</p>
    </div>
  `;
  document.body.appendChild(hud);

  // Create hold piece preview
  const holdPreview = document.createElement('div');
  holdPreview.id = 'hold-preview';
  holdPreview.innerHTML = `
    <h3>Hold</h3>
    <span id="hold-piece-name">-</span>
  `;
  document.body.appendChild(holdPreview);

  // Create combo display
  const comboDisplay = document.createElement('div');
  comboDisplay.id = 'combo-display';
  document.body.appendChild(comboDisplay);

  // Create overlay for pause/game over
  const overlay = document.createElement('div');
  overlay.id = 'overlay';
  overlay.className = 'overlay hidden';
  overlay.innerHTML = `
    <div class="overlay-content">
      <h1 id="overlay-title">Paused</h1>
      <p id="overlay-message">Press P to resume</p>
      <button id="restart-btn">Restart (R)</button>
    </div>
  `;
  document.body.appendChild(overlay);

  // Wire up restart button
  document.getElementById('restart-btn')?.addEventListener('click', () => {
    game.start();
  });

  const gameLoop = () => {
    game.update();
    renderer.renderBoard(board);
    
    const active = game.getActiveTetrimino();
    if (active) {
      renderer.renderTetrimino(active);
      
      // Render ghost piece
      const ghostBlocks = game.getGhostPosition();
      renderer.renderGhostPiece(active, ghostBlocks);
    }
    
    // Update particle system
    particleSystem.update(1 / 60); // Assume 60 FPS
    
    // Update camera effects
    cameraEffects.update(1 / 60);
    cameraEffects.updateOriginalPosition();
    
    renderer.render();

    // Update HUD
    const state = game.getState();
    const scoreEl = document.getElementById('score');
    const levelEl = document.getElementById('level');
    const linesEl = document.getElementById('lines');
    const holdPieceNameEl = document.getElementById('hold-piece-name');
    
    if (scoreEl) scoreEl.textContent = state.score.toString();
    if (levelEl) levelEl.textContent = state.level.toString();
    if (linesEl) linesEl.textContent = state.linesCleared.toString();
    
    // Update hold piece display
    const heldPiece = game.getHeldPiece();
    if (holdPieceNameEl) {
      holdPieceNameEl.textContent = heldPiece ? heldPiece.name : '-';
    }

    // Update overlay
    const overlayEl = document.getElementById('overlay');
    const titleEl = document.getElementById('overlay-title');
    const messageEl = document.getElementById('overlay-message');

    if (state.phase === 'paused') {
      overlayEl?.classList.remove('hidden');
      if (titleEl) titleEl.textContent = 'Paused';
      if (messageEl) messageEl.textContent = 'Press P to resume';
      audioManager.pauseMusic();
    } else if (state.phase === 'gameover') {
      overlayEl?.classList.remove('hidden');
      if (titleEl) titleEl.textContent = 'Game Over';
      if (messageEl) messageEl.textContent = `Final Score: ${state.score} | Press R to restart`;
    } else {
      overlayEl?.classList.add('hidden');
      if (audioInitialized && state.phase === 'running') {
        audioManager.resumeMusic();
      }
    }

    requestAnimationFrame(gameLoop);
  };

  game.start();
  gameLoop();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', runGame, { once: true });
} else {
  runGame();
}
