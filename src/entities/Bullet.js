/**
 * Bullet.js - Fast Ballistics & Collision System for Better Tanks
 */
import * as THREE from 'three';

export class BulletSystem {
  constructor(scene, assetManager, particleSystem, soundManager, glowLights) {
    this.glowLights = glowLights;
    this.scene = scene;
    this.assets = assetManager;
    this.particles = particleSystem;
    this.sound = soundManager;

    this.maxBullets = 65;
    this.bullets = [];

    // Base geometry and material for energy shells
    const shellGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.7, 8);
    shellGeo.rotateX(Math.PI / 2);

    const playerMat = new THREE.MeshBasicMaterial({ color: 0x55d6ff });
    const enemyMat = new THREE.MeshBasicMaterial({ color: 0xff4433 });
    const bossMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
    const missileMat = new THREE.MeshStandardMaterial({ color: 0xff6622, roughness: 0.3, metalness: 0.7 });

    for (let i = 0; i < this.maxBullets; i++) {
      const mesh = new THREE.Mesh(shellGeo, playerMat);
      mesh.visible = false;

      this.scene.add(mesh);

      this.bullets.push({
        mesh,
        // Lit by the shared pool in GlowLights.js
        glow: { color: 0x55d6ff, intensity: 1.2, distance: 8 },
        active: false,
        isPlayer: true,
        isMissile: false,
        damage: 25,
        radius: 0.35,
        speed: 65,
        life: 0,
        maxLife: 2.2,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        prevPos: new THREE.Vector3(),
        materials: { player: playerMat, enemy: enemyMat, boss: bossMat, missile: missileMat }
      });
    }
  }

  fire(origin, direction, isPlayer = true, damage = 25, speed = 65, isBoss = false, isMissile = false) {
    for (let b of this.bullets) {
      if (!b.active) {
        b.active = true;
        b.isPlayer = isPlayer;
        b.isMissile = isMissile;
        b.damage = damage;
        b.speed = speed;
        b.life = 0;
        b.maxLife = isMissile ? 3.5 : 2.5;

        b.pos.copy(origin);
        b.prevPos.copy(origin);
        b.vel.copy(direction).normalize().multiplyScalar(speed);

        // Orient mesh along travel direction
        b.mesh.position.copy(origin);
        b.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction);
        b.mesh.visible = true;

        if (isMissile) {
          b.mesh.material = b.materials.missile;
          b.glow.color = 0xff5511;
          b.glow.intensity = 2.5;
          b.mesh.scale.set(1.4, 1.4, 1.8);
          b.radius = 0.5;
        } else if (isPlayer) {
          b.mesh.material = b.materials.player;
          b.glow.color = 0x55d6ff;
          b.glow.intensity = 1.5;
          b.mesh.scale.set(1.0, 1.0, 1.3);
          b.radius = 0.35;
        } else if (isBoss) {
          b.mesh.material = b.materials.boss;
          b.glow.color = 0xffaa00;
          b.glow.intensity = 3.0;
          b.mesh.scale.set(1.8, 1.8, 2.0);
          b.radius = 0.6;
        } else {
          b.mesh.material = b.materials.enemy;
          b.glow.color = 0xff4433;
          b.glow.intensity = 1.2;
          b.mesh.scale.set(0.9, 0.9, 1.1);
          b.radius = 0.35;
        }

        // Particle muzzle pop & shell casing ejection
        this.particles.emitMuzzleFlash(origin, direction);
        if (!isMissile) {
          this.particles.emitShellCasing(origin, direction, isBoss);
        }
        break;
      }
    }
  }

  update(dt, targets, onHit = () => {}) {
    for (let b of this.bullets) {
      if (!b.active) continue;

      b.life += dt;
      if (b.life >= b.maxLife) {
        this.deactivateBullet(b);
        continue;
      }

      b.prevPos.copy(b.pos);

      // Guided missile homing behavior
      if (b.isMissile && targets && targets.length > 0) {
        let closestTarget = null;
        let minDist = 75;
        for (let t of targets) {
          if (!t.alive || t.isPlayer === b.isPlayer) continue;
          const d = Math.hypot(t.position.x - b.pos.x, t.position.z - b.pos.z);
          if (d < minDist) {
            minDist = d;
            closestTarget = t;
          }
        }
        if (closestTarget) {
          const desired = new THREE.Vector3(
            closestTarget.position.x - b.pos.x,
            0.5 - b.pos.y,
            closestTarget.position.z - b.pos.z
          ).normalize();
          b.vel.lerp(desired.multiplyScalar(b.speed), dt * 4.5);
          b.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.vel.clone().normalize());
        }
      }

      // Travel step with slight ballistic curve
      b.pos.addScaledVector(b.vel, dt);
      if (!b.isMissile) {
        b.pos.y = Math.max(0.3, b.pos.y - 0.2 * dt); // maintain combat height
      }
      b.mesh.position.copy(b.pos);

      // Tracer smoke puff along path
      if (b.isMissile) {
        this.particles.emitSmoke(b.pos, 1, 0.45, 0xdd6622);
      } else if (Math.random() < 0.4) {
        this.particles.emitSmoke(b.pos, 1, 0.35, b.isPlayer ? 0x224455 : 0x552222);
      }

      // Check ground or out-of-bounds hit (radius 220 arena)
      const distFromCenter = Math.hypot(b.pos.x, b.pos.z);
      if (b.pos.y <= 0.2 || distFromCenter > 225) {
        this.particles.emitExplosion(b.pos, b.isMissile ? 1.2 : 0.6);
        this.particles.emitImpactCrater(b.pos, b.isMissile ? 1.3 : 0.8);
        this.sound.play(b.isPlayer ? 'player-hit' : 'fodder-hit', { position: b.pos, volume: 0.6 });
        this.deactivateBullet(b);
        continue;
      }

      // Collision checks against targets
      let hitSomething = false;
      for (let target of targets) {
        if (!target.alive) continue;
        // Don't hit self team
        if (b.isPlayer && target.isPlayer) continue;
        if (!b.isPlayer && !target.isPlayer) continue;

        const dist = Math.hypot(b.pos.x - target.position.x, b.pos.z - target.position.z);
        if (dist < target.hitRadius + b.radius) {
          // HIT!
          hitSomething = true;
          target.takeDamage(b.damage, b.pos);

          this.particles.emitExplosion(b.pos, b.isMissile ? 1.5 : (b.isPlayer ? 0.9 : 0.7));
          this.particles.emitImpactCrater(b.pos, b.isMissile ? 1.4 : 0.9);
          this.sound.play(target.hitSound || 'fodder-hit', { position: b.pos, volume: 0.9 });

          onHit(b, target);
          this.deactivateBullet(b);
          break;
        }
      }

      if (hitSomething) continue;
    }
  }

  addGlows() {
    for (const b of this.bullets) {
      if (b.active) this.glowLights.add(b.pos, b.glow);
    }
  }

  deactivateBullet(b) {
    b.active = false;
    b.mesh.visible = false;
  }
}
