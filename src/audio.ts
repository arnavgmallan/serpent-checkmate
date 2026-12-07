import Phaser from 'phaser';

export type SfxKey =
  | 'sfx_select'
  | 'sfx_move'
  | 'sfx_capture'
  | 'sfx_check'
  | 'sfx_promote'
  | 'sfx_victory'
  | 'sfx_invalid';

export class AudioController {
  private scene: Phaser.Scene;
  private bgm: Phaser.Sound.BaseSound | null = null;
  private muted: boolean = false;
  private unlocked: boolean = false;

  constructor(scene: Phaser.Scene, initialMuted: boolean) {
    this.scene = scene;
    this.muted = initialMuted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlockAndStartBgm(): void {
    if (this.unlocked) {
      if (!this.muted && this.bgm && !this.bgm.isPlaying) {
        this.bgm.play();
      }
      return;
    }
    this.unlocked = true;

    const sm = this.scene.sound;
    if (sm && 'context' in sm) {
      const ctx = (sm as Phaser.Sound.WebAudioSoundManager).context;
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    }

    if (!this.bgm && this.scene.cache.audio.exists('bgm_arcade')) {
      this.bgm = this.scene.sound.add('bgm_arcade', {
        loop: true,
        volume: 0.24,
      });
    }
    if (this.bgm && !this.muted && !this.bgm.isPlaying) {
      this.bgm.play();
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.bgm) {
      if (mute) {
        if (this.bgm.isPlaying) this.bgm.pause();
      } else if (this.unlocked) {
        if (this.bgm.isPaused) {
          this.bgm.resume();
        } else if (!this.bgm.isPlaying) {
          this.bgm.play();
        }
      }
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public playSfx(key: SfxKey, volume = 0.55): void {
    if (this.muted || !this.unlocked) return;
    if (!this.scene.cache.audio.exists(key)) return;
    try {
      this.scene.sound.play(key, { volume });
    } catch {
      // Ignore audio errors on locked contexts
    }
  }

  public destroy(): void {
    if (this.bgm) {
      this.bgm.stop();
      this.bgm.destroy();
      this.bgm = null;
    }
  }
}
