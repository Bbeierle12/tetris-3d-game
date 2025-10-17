# 3D Tetris Game

This project aims to deliver a polished, performant 3D version of the classic Tetris experience for the web. Development is organized into focused phases so we can iterate quickly while keeping scope under control.

## Tech Stack

- TypeScript for game logic and tooling
- Three.js for WebGL rendering
- Vite for the development and build pipeline
- Jest and Playwright for automated testing (planned)

## Plan of Action

### Phase 1 – Project Setup (Day 1)
- Initialize the workspace with Vite, TypeScript, and essential tooling
- Configure linting, formatting, and baseline build scripts
- Establish the initial folder structure and Git history

### Phase 2 – Core Game Logic (Days 2-4)
- Model the 3D board, pieces, and game state transitions
- Implement spawning, gravity, collision checks, and plane-clearing rules
- Wire up the game loop with scoring and state handling

### Phase 3 – Rendering Layer (Days 5-7)
- Create the Three.js scene including camera, lighting, and boundaries
- Render active pieces, the board state, and previews
- Add smooth animations and visual feedback for key events

### Phase 4 – Controls & UX (Days 8-9)
- Map keyboard, mouse, and touch input to game actions
- Provide camera orbit controls and responsive UI overlays
- Implement pause, restart, and settings flows

### Phase 5 – Polish & Advanced Features (Days 10-12)
- Introduce difficulty scaling, hold mechanics, and scoring bonuses
- Layer in audio effects and background music with basic mixing controls
- Optimize rendering performance with pooling and culling strategies

### Phase 6 – Testing & Deployment (Days 13-14)
- Cover core logic with unit tests and run integration/visual checks
- Profile performance across browsers and devices
- Produce a production build and deploy to a static host (GitHub Pages, Netlify)

### Milestone Deliverables
- Playable 3D Tetris loop with responsive controls
- Stable 60 FPS rendering on modern desktop and mobile browsers
- Local high-score tracking and difficulty progression
- Automated build/test workflow and public deployment

## Project Structure

```
src/
   index.ts
   game/
      Game.ts
      Board.ts
      Tetrimino.ts
   renderer/
      Renderer.ts
   controls/
      Controls.ts
   types/
      index.ts
public/
   index.html
package.json
tsconfig.json
README.md
```

## Next Steps

- Stand up the Vite + TypeScript scaffold and commit the baseline project
- Add linting/formatting configs and CI hooks
- Break down Phase 2 tasks into actionable tickets for the game logic layer