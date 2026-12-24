/**
 * main.js - Main Game Controller & Wave Combat Loop for Better Tanks (Dhamaka Edition)
 */
import * as THREE from 'three';
import { Engine } from './core/Engine.js';
import { Input } from './core/Input.js';
import { AssetManager } from './managers/AssetManager.js';
import { SoundManager } from './managers/SoundManager.js';
import { BollywoodMusic } from './audio/BollywoodMusic.js';
import { GlowLights } from './world/GlowLights.js';
import { ParticleSystem } from './world/Particles.js';
import { Arena } from './world/Arena.js';
import { BulletSystem } from './entities/Bullet.js';
import { PlayerTank } from './entities/PlayerTank.js';
import { FodderTank } from './entities/FodderTank.js';
import { GoliathTank } from './entities/GoliathTank.js';
import { BossTank } from './entities/BossTank.js';
import { ShifterEnemy } from './entities/ShifterEnemy.js';
import { PropManager } from './entities/Prop.js';
import { CollectibleManager } from './entities/Collectible.js';
import { HUD } from './ui/HUD.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.hudContainer = document.getElementById('app-hud');

    // 1. Core Systems
    this.engine = new Engine(this.canvas);
    this.sound = new SoundManager();
    this.music = new BollywoodMusic(this.sound);
    this.assets = new AssetManager(this.engine.renderer);
    this.particles = new ParticleSystem(this.engine.scene);
    this.glowLights = new GlowLights(this.engine.scene);
    this.props = new PropManager(this.engine.scene, this.assets, this.particles, this.sound);
    this.bullets = new BulletSystem(this.engine.scene, this.assets, this.particles, this.sound, this.glowLights);
    this.collectibles = new CollectibleManager(this.engine.scene, this.assets, this.sound, this.particles, this.glowLights);

    // 2. Entities (Instantiated after assets load)
    this.player = null;
    this.enemies = [];
    this.goliaths = [];
    this.shifters = [];
    this.boss = null;

    // 3. UI
    this.hud = new HUD(this.hudContainer);
    this.input = new Input(this.canvas, this.engine.camera);

    // 4. Game State
    this.isReady = false; // models loaded and field built
    this.startWhenReady = false;
    this.isRunning = false;
    this.wave = 1;
    this.maxWaves = 5;
    this.threatLevel = 1;
    this.score = 0;
    this.kills = 0;
    this.waveInProgress = false;

    // Time tracking
    this.lastTime = performance.now();

    this.bindCallbacks();
  }

  bindCallbacks() {
    this.hud.onStart = () => {
      this.sound.init();
      this.music.init(this.sound.ctx);
      this.music.play();
      this.music.speakQuote('start');
      this.startBattle();
    };

    this.hud.onRestart = () => {
      this.startBattle();
    };

    this.hud.onToggleMute = () => {
      return this.sound.toggleMute();
    };

    this.hud.onToggleMusic = () => {
      return this.music.toggle();
    };

    this.hud.onSelectMusic = (trackIndex) => {
      const track = this.music.setTrack(trackIndex);
      this.hud.showBollywoodCallout(`SONG: ${track.title}`);
      return track;
    };

    this.hud.onNextMusic = () => {
      const track = this.music.nextTrack();
      if (this.hud.elements.musicSelect) {
        this.hud.elements.musicSelect.value = String(this.music.currentTrackIndex);
      }
      this.hud.showBollywoodCallout(`SONG: ${track.title}`);
      return track;
    };

    this.hud.onToggleCamera = () => {
      const m = this.engine.toggleCameraMode();
      this.syncCameraView(m);
      return m;
    };

    this.hud.onToggleCockpit = () => {
      const next = (this.engine.cameraMode === 'interior') ? 'inspect'
        : (this.engine.cameraMode === 'inspect' ? 'action' : 'interior');
      this.engine.setCameraMode(next);
      this.syncCameraView(next);
      return next;
    };

    this.hud.onToggleTransform = () => {
      if (this.player && this.player.alive) {
        const mode = this.player.toggleTransform();
        this.engine.addShake(0.7);
        this.hud.updateShifterMode(mode);
        this.hud.showBollywoodCallout(
          mode === 'mech'
            ? '🤖 MECH WARRIOR ONLINE! ⚡'
            : '🛡️ ARMORED TANK CRUISER ENGAGED! 🏎️'
        );
        return mode;
      }
      return 'tank';
    };

    this.input.onKeyAction = (code) => {
      if (code === 'KeyT' || code === 't' || code === 'T') {
        if (this.hud.onToggleTransform) this.hud.onToggleTransform();
      } else if (code === 'KeyR') {
        if (!this.player || !this.player.alive) {
          this.startBattle();
        } else {
          this.player.repair(60);
          this.hud.showBollywoodCallout('HULL REPAIRED! 💪');
        }
      } else if (code === 'KeyM') {
        const isMuted = this.sound.toggleMute();
        const btn = document.getElementById('btn-sound');
        if (btn) btn.textContent = isMuted ? '🔇' : '🔊';
      } else if (code === 'KeyP') {
        const playing = this.music.toggle();
        const btn = document.getElementById('btn-music-toggle');
        if (btn) btn.textContent = playing ? '🎶 PAUSE' : '🎶 PLAY';
      } else if (code === 'KeyN') {
        const track = this.music.nextTrack();
        if (this.hud.elements.musicSelect) {
          this.hud.elements.musicSelect.value = String(this.music.currentTrackIndex);
        }
        this.hud.showBollywoodCallout(`SONG: ${track.title}`);
      } else if (code === 'KeyC') {
        const m = this.engine.toggleCameraMode();
        this.syncCameraView(m);
      } else if (code === 'KeyV' || code === 'v' || code === 'V') {
        if (this.hud.onToggleCockpit) this.hud.onToggleCockpit();
      } else if (code === 'KeyE' || code === 'e' || code === 'E') {
        if (this.engine.cameraMode !== 'inspect') {
          this.engine.setCameraMode('inspect');
        } else {
          this.engine.inspectStationIndex = (this.engine.inspectStationIndex + 1) % 5;
        }
        this.syncCameraView('inspect');
      } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(code)) {
        this.engine.inspectStationIndex = parseInt(code.replace('Digit', ''), 10) - 1;
        this.engine.setCameraMode('inspect');
        this.syncCameraView('inspect');
      } else if (code === 'KeyF') {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
  }

  async init() {
    // 1. Preload 3D Models, Textures and Transcoders FIRST
    await this.assets.loadAll((progress) => {});

    // 2. NOW instantiate Player and Boss Tanks with loaded models!
    this.player = new PlayerTank(this.engine.scene, this.assets, this.particles, this.sound, this.bullets);
    this.player.spawn(-40, -3.5, 0);

    this.boss = new BossTank(this.engine.scene, this.assets, this.particles, this.sound, this.bullets);

    // 3. Build Arena terrain & strategic obstacles
    this.arena = new Arena(this.engine.scene, this.assets, this.props);

    // 4. Spawn initial field collectibles across tactical sectors
    this.collectibles.spawn('tools', 0, 24);
    this.collectibles.spawn('fuel', -35, -20);
    this.collectibles.spawn('gear', 35, 15);
    this.collectibles.spawn('tools', -90, -45); // near North Bridge
    this.collectibles.spawn('fuel', 75, 60);    // near South Bridge
    this.collectibles.spawn('circuit', -120, 25);
    this.collectibles.spawn('gear', 110, -25);

    this.isReady = true;
    if (this.startWhenReady) this.startBattle();

    // 5. Start RAF loop
    requestAnimationFrame((t) => this.loop(t));
  }

  startBattle() {
    if (!this.isReady) {
      this.startWhenReady = true;
      return;
    }
    this.hud.hideStartScreen();

    this.wave = 1;
    this.score = 0;
    this.kills = 0;
    this.isRunning = true;

    // Clear active enemies
    for (let e of this.enemies) {
      this.engine.scene.remove(e.group);
    }
    this.enemies = [];

    // Clear active goliaths & shifters
    for (let g of this.goliaths) {
      this.engine.scene.remove(g.group);
    }
    this.goliaths = [];

    for (let tr of this.shifters) {
      this.engine.scene.remove(tr.group);
    }
    this.shifters = [];
    this.threatLevel = 1;

    // Clear boss if alive
    if (this.boss) {
      this.boss.alive = false;
      this.boss.group.visible = false;
    }

    // Spawn player on West Highway road facing East towards Central Bridge in Third-Person Chase view
    this.player.spawn(-40, -3.5, 0);
    this.engine.setCameraMode('action');
    this.syncCameraView('action');

    // Start Wave 1
    this.startWave(this.wave);
  }

  startWave(waveNum) {
    this.wave = waveNum;
    this.waveInProgress = true;

    // Clear previous wave goliaths
    for (let g of this.goliaths) {
      this.engine.scene.remove(g.group);
    }
    this.goliaths = [];

    // Boss Wave! (Wave 5 -> KINGBREAKER + TITAN MK-IV)
    if (waveNum === 5) {
      this.threatLevel = 5;
      this.boss.spawn(0, -110, Math.PI);
      this.spawnShifter('kingbreaker', 28, -95);
      this.engine.addShake(1.6);
      this.hud.showBollywoodCallout('⚠️ 5★ THREAT: KINGBREAKER & TITAN MK-IV INCOMING! ⚠️');
      this.music.speakQuote('boss');

      this.spawnGoliath(-24, -85);
      this.spawnFodder(-35, -95);
      this.spawnFodder(35, -95);
      return;
    }

    if (waveNum === 1) {
      this.threatLevel = 2;
      this.hud.showBollywoodCallout('SUNSET COAST OPEN WORLD · KESTREL SPOTTED! 🤖');
      this.spawnShifter('kestrel', 24, -18);
    }
    // Wave 2: 1 Goliath Behemoth + Kestrel interceptor
    else if (waveNum === 2) {
      this.threatLevel = 3;
      this.hud.showBollywoodCallout('WAVE 02: GOLIATH & KESTREL INTERCEPT! 💀');
      this.spawnGoliath(0, -75);
      this.spawnShifter('kestrel', 48, 22);
    }
    // Wave 3: Ironhaul + 2 Goliath Behemoths
    else if (waveNum === 3) {
      this.threatLevel = 4;
      this.hud.showBollywoodCallout('⚠️ 4★ THREAT: IRONHAUL DEPLOYED! 🤖');
      this.spawnShifter('ironhaul', 40, -35);
      this.spawnGoliath(-85, -45);
      this.spawnGoliath(75, 55);
    }
    // Wave 4: Ironhaul + 3 Goliath Behemoths
    else if (waveNum === 4) {
      this.threatLevel = 4;
      this.hud.showBollywoodCallout('WAVE 04: IRONHAUL & HEAVY ARMOR BATTALION! 🔥');
      this.spawnShifter('ironhaul', 0, -90);
      this.spawnGoliath(-60, -80);
      this.spawnGoliath(60, -80);
      this.spawnGoliath(0, 95);
    } else {
      this.hud.showBollywoodCallout(`WAVE ${waveNum}: COMBAT SQUAD ENGAGED! 🔥`);
    }

    // Normal waves: spawn fodder squad across tactical sectors
    const count = Math.min(8, 2 + waveNum);
    const spawnPositions = [
      { x: 55, z: -55 },
      { x: -65, z: -45 },
      { x: 75, z: 45 },
      { x: -75, z: 60 },
      { x: 0, z: -95 },
      { x: 95, z: -20 },
      { x: -95, z: 20 },
      { x: 45, z: 95 },
      { x: -45, z: 105 },
      { x: 125, z: -60 },
      { x: -130, z: -70 }
    ];

    for (let i = 0; i < count; i++) {
      const sp = spawnPositions[i % spawnPositions.length];
      const jitterX = (Math.random() * 2 - 1) * 6;
      const jitterZ = (Math.random() * 2 - 1) * 6;
      this.spawnFodder(sp.x + jitterX, sp.z + jitterZ);
    }
  }

  syncCameraView(mode) {
    if (!this.player) return;
    const isInside = mode === 'interior' || mode === 'inspect';
    this.player.setInteriorView(isInside);
    const station = mode === 'inspect' ? this.player.getInspectStation(this.engine.inspectStationIndex) : null;
    this.hud.updateCameraMode(mode, station);
  }

  spawnShifter(kind, x, z) {
    const tr = new ShifterEnemy(
      this.engine.scene,
      this.particles,
      this.sound,
      this.bullets,
      kind
    );
    tr.spawn(x, z, Math.random() * Math.PI * 2);
    this.shifters.push(tr);
    return tr;
  }

  spawnGoliath(x, z) {
    const goliath = new GoliathTank(
      this.engine.scene,
      this.assets,
      this.particles,
      this.sound,
      this.bullets,
      this.goliaths.length
    );
    goliath.spawn(x, z, Math.random() * Math.PI * 2);
    this.goliaths.push(goliath);
  }

  spawnFodder(x, z) {
    const fodder = new FodderTank(
      this.engine.scene,
      this.assets,
      this.particles,
      this.sound,
      this.bullets,
      this.enemies.length
    );
    fodder.spawn(x, z, Math.random() * Math.PI * 2);
    this.enemies.push(fodder);
  }

  loop(timestamp) {
    requestAnimationFrame((t) => this.loop(t));

    const dt = Math.min(0.06, (timestamp - this.lastTime) / 1000);
    this.lastTime = timestamp;

    this.update(dt);
    this.engine.render();
  }

  update(dt) {
    if (!this.player) return;

    // 1. Update Input
    this.input.update(this.player.position);

    // 2. Update Sound listener position to follow player
    this.sound.setPlayerPosition(this.player.position.x, this.player.position.z);

    // 3. Update Player Tank
    if (!this.isRunning) {
      // Title showcase: smoothly rotate player tank so user can see it proudly!
      this.player.yaw += dt * 0.45;
      this.player.group.rotation.y = this.player.yaw;
    } else {
      // True surface physics (water depth, bridge elevation, sloped ramps, terrain)
      const surfaceInfo = this.arena
        ? this.arena.getSurfaceInfo(this.player.position.x, this.player.position.z)
        : { height: 0, waterDepth: 0, onBridge: false };

      if (surfaceInfo.waterDepth > 0.15 && Math.abs(this.player.speed) > 1.0 && Math.random() < 0.4) {
        this.particles.emitSparks(
          new THREE.Vector3(this.player.position.x, -0.05, this.player.position.z),
          5,
          { r: 0.65, g: 0.9, b: 1.0 },
          0.6
        );
      }

      // 360° Free-look mouse pan when inspecting tank interior details
      if (this.engine.cameraMode === 'inspect') {
        this.engine.inspectYaw -= this.input.mouseDeltaX * 0.005;
        this.engine.inspectPitch = Math.max(-0.85, Math.min(0.85, this.engine.inspectPitch - this.input.mouseDeltaY * 0.005));
      }
      this.input.mouseDeltaX = 0;
      this.input.mouseDeltaY = 0;

      this.player.update(dt, this.input, surfaceInfo);

      // Resolve obstacle collisions with Buildings, Crystal Monoliths, Trees, Boulders & Cover
      this.props.resolveTankCollision(this.player.position, 2.2);
    }

    // 4. Update Fodder Scout Enemies
    let activeEnemyCount = 0;
    for (let enemy of this.enemies) {
      if (enemy.alive) {
        activeEnemyCount++;
        enemy.update(dt, this.player);
        if (this.arena) {
          const s = this.arena.getSurfaceInfo(enemy.position.x, enemy.position.z);
          enemy.position.y = THREE.MathUtils.lerp(enemy.position.y, s.height, Math.min(1, dt * 12));
          enemy.group.position.y = enemy.position.y;
        }
        this.props.resolveTankCollision(enemy.position, 2.0);
      }
    }

    // 4b. Update Goliath Siege Behemoths
    for (let goliath of this.goliaths) {
      if (goliath.alive) {
        activeEnemyCount++;
        goliath.update(dt, this.player);
        if (this.arena) {
          const s = this.arena.getSurfaceInfo(goliath.position.x, goliath.position.z);
          goliath.position.y = THREE.MathUtils.lerp(goliath.position.y, s.height, Math.min(1, dt * 12));
          goliath.group.position.y = goliath.position.y;
        }
        this.props.resolveTankCollision(goliath.position, 2.8);
      }
    }

    // 4c. Update Shifter Adversaries (Kestrel, Ironhaul, Kingbreaker)
    for (let tr of this.shifters) {
      if (tr.alive) {
        activeEnemyCount++;
        const s = this.arena
          ? this.arena.getSurfaceInfo(tr.position.x, tr.position.z)
          : { height: 0, waterDepth: 0 };
        tr.update(dt, this.player, s);
        this.props.resolveTankCollision(tr.position, tr.hitRadius);
      }
    }

    // 5. Update Boss Tank (with Shifter War Mech Phase 2)
    if (this.boss && this.boss.alive) {
      activeEnemyCount++;
      this.boss.update(
        dt,
        this.player,
        () => {
          this.spawnFodder(this.boss.position.x - 14, this.boss.position.z);
          this.spawnFodder(this.boss.position.x + 14, this.boss.position.z);
          this.hud.showBollywoodCallout('TITAN ENRAGED! DHAMAKA! 💥');
        },
        () => {
          this.engine.addShake(2.0);
          this.hud.showBollywoodCallout('🤖 BOSS TRANSFORMED INTO WAR MECH! ⚠️');
          this.music.speakQuote('boss');
        }
      );
      this.props.resolveTankCollision(this.boss.position, 4.2);
    }

    // 6. Update Bullets & Collisions
    const combatTargets = [this.player, ...this.enemies, ...this.goliaths, ...this.shifters];
    if (this.boss && this.boss.alive) combatTargets.push(this.boss);

    // Tank-to-Tank & Shifter-to-Tank Physical Separation
    for (let t of combatTargets) {
      if (!t.alive || t === this.player) continue;
      const dx = this.player.position.x - t.position.x;
      const dz = this.player.position.z - t.position.z;
      const dist = Math.hypot(dx, dz);
      const minDist = (this.player.hitRadius || 2.0) + (t.hitRadius || 2.0);
      if (dist < minDist && dist > 0.001) {
        const push = (minDist - dist) * 0.5;
        this.player.position.x += (dx / dist) * push;
        this.player.position.z += (dz / dist) * push;
        t.position.x -= (dx / dist) * push;
        t.position.z -= (dz / dist) * push;
      }
    }

    this.bullets.update(dt, combatTargets, (bullet, target) => {
      this.engine.addShake(bullet.isPlayer ? 0.35 : 0.6);

      if (!target.alive) {
        if (!target.isPlayer) {
          this.kills++;
          const pts = target.isBoss ? 3500
            : (target.isShifter ? target.cfg.score
            : (target.isGoliath ? 1200 : 450));
          this.score += pts;

          // Bollywood / Shifter callout on kill!
          const calloutText = target.isShifter
            ? `🤖 ${target.name} DEFEATED! +${pts} PTS ⚡`
            : (target.isGoliath
              ? 'GOLIATH BEHEMOTH DESTROYED! 💥'
              : (this.music.speakQuote('kill') || 'DHAMAKA!'));
          this.hud.showBollywoodCallout(calloutText);

          // Drop collectibles
          if (target.isGoliath || Math.random() < 0.45) {
            const dropType = Math.random() < 0.5 ? 'tools' : 'fuel';
            this.collectibles.spawn(dropType, target.position.x, target.position.z);
          }

          // If Boss was killed -> Victory!
          if (target.isBoss) {
            setTimeout(() => {
              this.music.speakQuote('victory');
              this.hud.showVictory(this.score, this.kills);
            }, 1200);
          }
        } else {
          // Player destroyed -> Game Over!
          setTimeout(() => {
            this.music.speakQuote('defeat');
            this.hud.showGameOver(this.score, this.kills, this.wave);
          }, 1000);
        }
      }
    });

    // Check bullet collisions with fences & barrels
    for (let b of this.bullets.bullets) {
      if (b.active) {
        if (this.props.checkBulletHit(b)) {
          this.bullets.deactivateBullet(b);
        }
      }
    }

    // 7. Update Props (Explosive Barrels)
    this.props.update(dt, combatTargets, (explodePos) => {
      this.engine.addShake(1.3);
      this.hud.showBollywoodCallout('💥 MEGA BLAST! 💥');
    });

    // 8. Update Field Collectibles
    this.collectibles.update(dt, this.player, (collectedType) => {
      if (collectedType === 'gear') {
        this.score += 500;
        this.hud.showBollywoodCallout('+500 GEAR POINTS! ⚙️');
      }
      if (collectedType === 'circuit') {
        this.score += 250;
        this.hud.showBollywoodCallout('+250 TECH BONUS! ⚡');
      }
      if (collectedType === 'tools') {
        this.hud.showBollywoodCallout('HULL REPAIRED! 🛠️');
      }
      if (collectedType === 'fuel') {
        this.hud.showBollywoodCallout('NITRO BOOST CHARGED! 🚀');
      }
    });

    // 9. Update Particles & VFX
    this.particles.update(dt);

    // 9b. Share the glow lights between the nearest shells, pickups, boss and cockpit
    this.bullets.addGlows();
    this.collectibles.addGlows();
    this.glowLights.addObject(this.player.interiorLight, this.player.interiorGroup.visible);
    this.glowLights.addObject(this.player.dashGlow, this.player.interiorGroup.visible);
    this.glowLights.addObject(this.boss.eyeGlow, this.boss.group.visible);
    this.glowLights.update(this.player.position);

    // 10. Update Arena environment (water animation)
    if (this.arena) {
      this.arena.update(dt);
    }

    // 11. Wave Progression Check
    if (this.isRunning && this.waveInProgress && activeEnemyCount === 0 && this.player.alive) {
      if (this.wave < this.maxWaves) {
        this.waveInProgress = false;
        setTimeout(() => {
          this.startWave(this.wave + 1);
        }, 2000);
      }
    }

    // 12. Update Camera (supports chase, isometric, interior cockpit & 360° inspect)
    this.engine.update(dt, this.player.position, this.input.aimPoint, this.player.yaw, this.player);

    // 13. Update HUD & Minimap with live EQ levels & Topographic Radar
    const eqLevels = this.music.getVisualizerLevels();
    this.hud.update(
      this.player,
      this.boss,
      {
        wave: this.wave,
        threatLevel: this.threatLevel,
        activeEnemies: activeEnemyCount,
        score: this.score,
        kills: this.kills
      },
      this.engine.fps,
      this.input.mouseScreen,
      eqLevels
    );

    this.hud.updateMinimap(this.player, this.enemies, this.boss, this.collectibles, this.arena, this.goliaths, this.shifters);
  }
}

// Start game on load
window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  game.init();
});
