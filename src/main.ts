import Phaser from 'phaser';
import { BoardScene } from './scenes/BoardScene';

async function boot(): Promise<void> {
  // Wait for offline @font-face arcade fonts to finish loading before drawing canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    } catch {
      // Proceed with fallback monospace if fonts check rejects
    }
  }

  const boardScene = new BoardScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    backgroundColor: '#050712',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: '100%',
      height: '100%',
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [boardScene],
  });

  // Handle WebGL context loss gracefully
  if (game.canvas) {
    game.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  // Expose deterministic state & test handle on window.game
  window.game = {
    get state() {
      return boardScene.getStateSnapshot();
    },
    sim(seconds: number) {
      boardScene.simStep(seconds);
    },
    pause() {
      game.scene.pause('BoardScene');
    },
    resume() {
      game.scene.resume('BoardScene');
    },
    startMatch() {
      boardScene.startMatch();
    },
    tryMove(fromRow: number, fromCol: number, toRow: number, toCol: number) {
      return boardScene.tryMoveDirect(fromRow, fromCol, toRow, toCol);
    },
    selectSquare(row: number, col: number) {
      boardScene.selectSquareDirect(row, col);
    },
  };
}

boot();
