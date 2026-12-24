/**
 * Prop.js - Interactive Battlefield Props & Full Solid Obstacle Physics
 * Resolves physical collisions for Buildings, Crystal Obstacles, Boulders, Trees, Fences & Barrels.
 */
import * as THREE from 'three';

export class PropManager {
  constructor(scene, assetManager, particleSystem, soundManager) {
    this.scene = scene;
    this.assets = assetManager;
    this.particles = particleSystem;
    this.sound = soundManager;

    this.props = [];
    this.boxColliders = []; // AABB / OBB rectangular building & monolith colliders
  }

  addBuildingBox(x, z, width, depth, height = 20, type = 'building') {
    this.boxColliders.push({
      type,
      x,
      z,
      halfW: width / 2,
      halfD: depth / 2,
      height
    });
  }

  addExplosiveBarrel(x, z, groundY = 0) {
    const model = this.assets.getModel('explosive-barrel');
    if (!model) return;

    model.position.set(x, groundY, z);
    model.scale.setScalar(1.2);
    this.scene.add(model);

    this.props.push({
      type: 'barrel',
      model,
      position: new THREE.Vector3(x, groundY, z),
      hitRadius: 1.1,
      alive: true,
      health: 20,
      ignited: false,
      igniteTimer: 0
    });
  }

  addConcreteFence(x, z, rotY = 0, groundY = 0) {
    const model = this.assets.getModel('concrete-fence');
    if (!model) return;

    model.position.set(x, groundY, z);
    model.rotation.y = rotY;
    model.scale.setScalar(1.2);
    this.scene.add(model);

    this.props.push({
      type: 'fence',
      model,
      position: new THREE.Vector3(x, groundY, z),
      hitRadius: 1.8,
      alive: true,
      health: 40
    });
  }

  addHeavyCover(type, x, z, rotY = 0, groundY = 0) {
    const model = this.assets.getModel(type);
    if (!model) return;

    model.position.set(x, groundY, z);
    model.rotation.y = rotY;
    model.scale.setScalar(1.25);
    this.scene.add(model);

    this.props.push({
      type: 'cover',
      model,
      position: new THREE.Vector3(x, groundY, z),
      hitRadius: 2.3,
      alive: true,
      indestructible: true
    });
  }

  addCrystalObstacle(x, z, hitRadius = 2.8) {
    this.props.push({
      type: 'crystal',
      position: new THREE.Vector3(x, 0, z),
      hitRadius,
      alive: true,
      indestructible: true
    });
  }

  addRockBoulder(x, z, hitRadius = 1.9) {
    this.props.push({
      type: 'boulder',
      position: new THREE.Vector3(x, 0, z),
      hitRadius,
      alive: true,
      indestructible: true
    });
  }

  addTreeObstacle(x, z, hitRadius = 1.05) {
    this.props.push({
      type: 'tree',
      position: new THREE.Vector3(x, 0, z),
      hitRadius,
      alive: true,
      indestructible: true
    });
  }

  /**
   * Resolves physical collision against ALL solid world obstacles (no hovering/clipping!)
   */
  resolveTankCollision(pos, tankRadius = 2.1) {
    // 1. Rectangular Building & Monolith Colliders (exact edge sliding)
    for (let b of this.boxColliders) {
      const closestX = Math.max(b.x - b.halfW, Math.min(pos.x, b.x + b.halfW));
      const closestZ = Math.max(b.z - b.halfD, Math.min(pos.z, b.z + b.halfD));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < tankRadius * tankRadius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const overlap = tankRadius - dist;
          pos.x += (dx / dist) * overlap;
          pos.z += (dz / dist) * overlap;
        } else {
          // Inside box fallback: push out along nearest axis
          const penX = (b.halfW + tankRadius) - Math.abs(pos.x - b.x);
          const penZ = (b.halfD + tankRadius) - Math.abs(pos.z - b.z);
          if (penX < penZ) {
            pos.x += (pos.x >= b.x ? 1 : -1) * penX;
          } else {
            pos.z += (pos.z >= b.z ? 1 : -1) * penZ;
          }
        }
      }
    }

    // 2. Circular Solid Props (boulders, trees, heavy cover, crystal pylons, intact fences)
    for (let p of this.props) {
      if (!p.alive) continue;
      if (
        p.type === 'boulder' ||
        p.type === 'cover' ||
        p.type === 'tree' ||
        p.type === 'crystal' ||
        p.type === 'fence'
      ) {
        const dx = pos.x - p.position.x;
        const dz = pos.z - p.position.z;
        const dist = Math.hypot(dx, dz);
        const minDist = p.hitRadius + tankRadius;
        if (dist < minDist && dist > 0.001) {
          const overlap = minDist - dist;
          pos.x += (dx / dist) * overlap;
          pos.z += (dz / dist) * overlap;
        }
      } else if (p.type === 'barrel' && !p.ignited) {
        // Ramming a barrel ignites it & pushes slightly
        const dx = pos.x - p.position.x;
        const dz = pos.z - p.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < p.hitRadius + tankRadius) {
          p.ignited = true;
          p.igniteTimer = 0.25;
        }
      }
    }
  }

  update(dt, targets, onExplode = () => {}) {
    for (let i = this.props.length - 1; i >= 0; i--) {
      const p = this.props[i];
      if (!p.alive) continue;

      if (p.ignited) {
        p.igniteTimer -= dt;
        this.particles.emitSmoke(new THREE.Vector3(p.position.x, p.position.y + 1.2, p.position.z), 1, 0.6, 0xee4422);

        if (p.igniteTimer <= 0) {
          p.alive = false;
          if (p.model) this.scene.remove(p.model);
          this.particles.emitExplosion(p.position, 2.2);
          this.sound.play('boss-explode', { position: p.position, volume: 1.0 });

          const blastRadius = 9.5;
          for (let t of targets) {
            if (!t.alive) continue;
            const dist = Math.hypot(t.position.x - p.position.x, t.position.z - p.position.z);
            if (dist < blastRadius) {
              const falloff = 1 - dist / blastRadius;
              t.takeDamage(Math.round(65 * falloff), p.position);
            }
          }

          for (let other of this.props) {
            if (other !== p && other.alive && other.type === 'barrel' && !other.ignited) {
              const d = Math.hypot(other.position.x - p.position.x, other.position.z - p.position.z);
              if (d < blastRadius) {
                other.ignited = true;
                other.igniteTimer = 0.15;
              }
            }
          }

          onExplode(p.position);
          this.props.splice(i, 1);
        }
      }
    }
  }

  checkBulletHit(bullet) {
    // 1. Check rectangular building & Crystal monolith collisions
    for (let b of this.boxColliders) {
      if (
        bullet.pos.x >= b.x - b.halfW - bullet.radius &&
        bullet.pos.x <= b.x + b.halfW + bullet.radius &&
        bullet.pos.z >= b.z - b.halfD - bullet.radius &&
        bullet.pos.z <= b.z + b.halfD + bullet.radius &&
        bullet.pos.y <= b.height
      ) {
        this.particles.emitSparks(bullet.pos, 10, { r: 0.9, g: 0.8, b: 0.5 }, 0.7);
        return true;
      }
    }

    // 2. Check circular props
    for (let p of this.props) {
      if (!p.alive) continue;
      const dist = Math.hypot(bullet.pos.x - p.position.x, bullet.pos.z - p.position.z);
      if (dist < p.hitRadius + bullet.radius) {
        if (p.type === 'barrel' && !p.ignited) {
          p.ignited = true;
          p.igniteTimer = 0.18;
          this.sound.play('fodder-hit', { position: p.position, volume: 0.8 });
        } else if (p.type === 'fence') {
          p.health -= bullet.damage;
          this.particles.emitSparks(bullet.pos, 10, { r: 0.8, g: 0.8, b: 0.8 });
          if (p.health <= 0) {
            p.alive = false;
            if (p.model) this.scene.remove(p.model);
            this.particles.emitExplosion(p.position, 0.8);
          }
        } else if (p.type === 'boulder' || p.type === 'cover') {
          this.particles.emitSparks(bullet.pos, 12, { r: 0.9, g: 0.8, b: 0.6 }, 0.8);
          this.sound.play('fodder-hit', { position: bullet.pos, volume: 0.5 });
        } else if (p.type === 'crystal') {
          this.particles.emitSparks(bullet.pos, 14, { r: 0.1, g: 0.85, b: 1.0 }, 0.9);
          this.sound.play('shell-ping', { position: bullet.pos, volume: 0.5 });
        } else if (p.type === 'tree') {
          this.particles.emitSparks(bullet.pos, 8, { r: 0.6, g: 0.45, b: 0.25 }, 0.6);
        }
        return true;
      }
    }
    return false;
  }
}
