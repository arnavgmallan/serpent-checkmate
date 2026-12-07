# Serpent Checkmate

A neon cyberpunk **2-player chess game with snake pieces**, built with **Phaser 4** and **TypeScript**. Command either the **Cyber Constrictor** or **Neon Venom** serpent faction in local pass-and-play matches complete with arcade pixel art, synthwave audio, and full chess rules.

**[Play Live on GitHub Pages](https://arnavgmallan.github.io/serpent-checkmate/)**

---

## Factions & Serpent Roster

Two rival serpent clans battle across an 8×8 neon cyber-grid:

- **Cyber Constrictor** (`Light`, Cyan / Gold) — Starts on ranks 1–2
- **Neon Venom** (`Dark`, Magenta / Neon Green) — Starts on ranks 7–8

| Role | Value | Cyber Constrictor | Neon Venom | Movement |
| :---: | :---: | :--- | :--- | :--- |
| **King (`K`)** | — | <img src="assets/sprites/light_king.png" width="36" align="center" /> **Apex Serpent** | <img src="assets/sprites/dark_king.png" width="36" align="center" /> **Sovereign Viper** | 1 square in any direction |
| **Queen (`Q`)** | 9 | <img src="assets/sprites/light_queen.png" width="36" align="center" /> **Regal Coil** | <img src="assets/sprites/dark_queen.png" width="36" align="center" /> **Empress Fang** | Any straight line or diagonal |
| **Rook (`R`)** | 5 | <img src="assets/sprites/light_rook.png" width="36" align="center" /> **Titan Binder** | <img src="assets/sprites/dark_rook.png" width="36" align="center" /> **Abyssal Coil** | Straight lines (horizontal / vertical) |
| **Bishop (`B`)** | 3 | <img src="assets/sprites/light_bishop.png" width="36" align="center" /> **Crimson Scale** | <img src="assets/sprites/dark_bishop.png" width="36" align="center" /> **Prism Serpent** | Diagonals |
| **Knight (`N`)** | 3 | <img src="assets/sprites/light_knight.png" width="36" align="center" /> **Cyber Striker** | <img src="assets/sprites/dark_knight.png" width="36" align="center" /> **Shadow Striker** | L-shape jump |
| **Pawn (`P`)** | 1 | <img src="assets/sprites/light_pawn.png" width="36" align="center" /> **Neon Runner** | <img src="assets/sprites/dark_pawn.png" width="36" align="center" /> **Spark Hatchling** | 1 step forward (2 from start), diagonal capture |

---

## Features

- **Full Classic Chess Rules**: Legal move validation (prevents leaving the King in check), **Check**, **Checkmate**, **Stalemate**, **Kingside & Queenside Castling**, **En Passant**, and **Pawn Promotion** (auto-promotes to Queen).
- **Local 2-Player Pass & Play**: Head-to-head tactical chess on a single screen with clear turn banners and last-move highlights.
- **Piece Intel & Capture Tracking**: Side HUD panels display selected serpent details, movement hints, captured pieces, and persistent faction win tallies.
- **Arcade Visuals & Audio**: Custom pixel-art serpent sprites, CRT scanline ambiance, floating event toasts (`CHECK!`, `CAPTURE!`, `PROMOTED!`), looping arcade BGM, and 7 retro sound effects with a mute toggle.
- **Responsive Layout**: Automatically adapts between desktop landscape and mobile portrait viewports (`Phaser.Scale.RESIZE`).
- **Saved Preferences**: Match win counts and mute state persist locally via `localStorage` (with Pillowfort storage support).

---

## Controls

- **Mouse / Touch**: Click or tap a piece of the active faction to preview legal moves, then click or tap a highlighted destination square to move. Click the selected square again to deselect.
- **Keyboard**:
  - `Arrow Keys` or `W` / `A` / `S` / `D` — Move board cursor
  - `Enter` or `Space` — Start match / select piece / confirm move
  - `Esc` — Deselect current piece
- **Gamepad**: D-pad or left analog stick to navigate squares, primary button (`A` / Cross) to select or move, secondary button (`B` / Circle) to deselect.

---

## Running Locally

Because the game loads ES/bundled assets and fonts over HTTP, serve the repository root with any static web server:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

---

## Project Structure

```text
serpent-checkmate/
├── index.html              # Entry HTML, @font-face rules, Phaser 4 CDN & bundle loader
├── dist/
│   └── bundle.js           # Compiled game bundle
├── src/
│   ├── main.ts             # Phaser boot & window.game state handle
│   ├── chess.ts            # Chess rules engine (move gen, check/mate, castling, en passant)
│   ├── types.ts            # Faction metadata, serpent piece catalog, and state types
│   ├── audio.ts            # BGM & SFX audio controller
│   ├── platform.ts         # Persistent storage wrapper
│   └── scenes/
│       └── BoardScene.ts   # Main Phaser scene, board rendering, HUD, overlays, and input
├── assets/
│   ├── sprites/            # 12 custom serpent chess piece sprites
│   ├── backgrounds/        # Cyber-grid background artwork
│   ├── audio/              # Arcade BGM (MP3) and 7 sound effects (WAV)
│   └── fonts/              # PressStart2P & Silkscreen pixel fonts (OFL)
├── pillowfort/             # TypeScript definitions for Pillowfort storage & gamepad APIs
└── LICENSES.txt            # Third-party open-source license notices
```

---

## Credits & Licenses

- Built with [Phaser 4](https://phaser.io/) (`4.2.1`).
- Fonts: `Press Start 2P` and `Silkscreen` under the SIL Open Font License (see [assets/fonts/OFL.txt](assets/fonts/OFL.txt)).
- Third-party package notices are listed in [LICENSES.txt](LICENSES.txt).
