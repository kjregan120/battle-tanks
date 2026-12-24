/**
 * ShifterEnemy.js - Iconic Transforming Adversaries (Kestrel, Ironhaul, Kingbreaker)
 * Dynamically transforms between Vehicle Mode (Car / Semi-Truck / Cyber-Tank) and Bipedal Mech Mode!
 */
import * as THREE from 'three';

const SHIFTER_CONFIGS = {
  kestrel: {
    name: 'KESTREL',
    hp: 240,
    scale: 1.15,
    hitRadius: 2.2,
    speed: 14.5,
    mechSpeed: 9.5,
    fireRate: 0.75,
    damage: 16,
    score: 1400,
    primaryColor: 0x14b8a6,   // Teal
    secondaryColor: 0xe7e5e4, // Bone White
    accentColor: 0xffa726,    // Amber Optics
    bulletColor: 0xffa726,
    transformDist: 34
  },
  ironhaul: {
    name: 'IRONHAUL',
    hp: 520,
    scale: 1.55,
    hitRadius: 2.9,
    speed: 11.0,
    mechSpeed: 7.5,
    fireRate: 1.15,
    damage: 26,
    score: 2600,
    primaryColor: 0x4d6b2f,   // Olive Green
    secondaryColor: 0xc2570c, // Burnt Orange
    accentColor: 0xfde047,    // Yellow Optics
    bulletColor: 0xfde047,
    transformDist: 42
  },
  kingbreaker: {
    name: 'KINGBREAKER',
    hp: 950,
    scale: 1.85,
    hitRadius: 3.5,
    speed: 9.5,
    mechSpeed: 7.0,
    fireRate: 1.05,
    damage: 32,
    score: 5000,
    primaryColor: 0x1f2023,   // Charcoal
    secondaryColor: 0xb45309, // Molten Copper
    accentColor: 0x7cff4f,    // Acid Green Optics
    bulletColor: 0x7cff4f,
    transformDist: 48
  }
};

export class ShifterEnemy {
  constructor(scene, particleSystem, soundManager, bulletSystem, kind = 'kestrel') {
    this.scene = scene;
    this.particles = particleSystem;
    this.sound = soundManager;
    this.bullets = bulletSystem;

    this.kind = kind;
    this.cfg = SHIFTER_CONFIGS[kind] || SHIFTER_CONFIGS.kestrel;
    this.name = this.cfg.name;
    this.isShifter = true;
    this.isBoss = kind === 'kingbreaker';
    this.alive = true;

    this.maxHealth = this.cfg.hp;
    this.health = this.cfg.hp;
    this.hitRadius = this.cfg.hitRadius;
    this.hitSound = 'fodder-hit';

    this.position = new THREE.Vector3();
    this.yaw = 0;
    this.mode = 'vehicle'; // 'vehicle' | 'mech'
    this.transformProgress = 0;
    this.walkCycle = 0;
    this.fireTimer = 1.0;
    this.strafeDir = Math.random() < 0.5 ? 1 : -1;
    this.strafeTimer = 0;

    this.buildModel();
  }

  buildModel() {
    this.group = new THREE.Group();
    const s = this.cfg.scale;

    const primMat = new THREE.MeshStandardMaterial({
      color: this.cfg.primaryColor,
      roughness: 0.35,
      metalness: 0.65
    });
    const secMat = new THREE.MeshStandardMaterial({
      color: this.cfg.secondaryColor,
      roughness: 0.45,
      metalness: 0.72
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.2,
      metalness: 0.9
    });
    const glowMat = new THREE.MeshBasicMaterial({ color: this.cfg.accentColor });

    this.rig = new THREE.Group();
    this.rig.scale.setScalar(s);

    // 1. Torso / Vehicle Chassis
    this.torso = new THREE.Group();
    this.torso.position.y = 0.7;

    const chest = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.05, 1.65), primMat);
    chest.castShadow = true;
    this.torso.add(chest);

    // Racing Stripes / Windshield / Fusion Grille
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.45, 1.3), chromeMat);
    grille.position.set(1.12, 0.0, 0);
    this.torso.add(grille);

    // Headlights / Chest Core
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 0.45), glowMat);
    core.position.set(1.12, 0.28, 0);
    this.torso.add(core);

    // Ironhaul Chrome Exhaust Stacks
    if (this.kind === 'ironhaul') {
      for (let sz of [-0.9, 0.9]) {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 8), chromeMat);
        stack.position.set(-0.6, 0.6, sz);
        this.torso.add(stack);
      }
    }

    // Head & Helmet (elevates in Mech mode)
    this.head = new THREE.Group();
    this.head.position.set(0.1, 0.2, 0);
    this.head.scale.setScalar(0.01);

    const helmet = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.6, 0.6),
      this.kind === 'kestrel' ? secMat : (this.kind === 'ironhaul' ? secMat : primMat)
    );
    this.head.add(helmet);

    const optics = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.46), glowMat);
    optics.position.set(0.28, 0.06, 0);
    this.head.add(optics);

    // Antenna horns / crest
    for (let hz of [-0.28, 0.28]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.4, 4), primMat);
      horn.position.set(0, 0.42, hz);
      horn.rotation.x = hz > 0 ? 0.25 : -0.25;
      this.head.add(horn);
    }
    this.torso.add(this.head);

    // Right Arm Weapon (Stinger / Ion Blaster / Kingbreaker Fusion Cannon)
    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.3, 0.1, -0.95);
    const rArmBox = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 0.45), secMat);
    rArmBox.position.x = 0.4;
    this.rightArm.add(rArmBox);

    if (this.kind === 'kingbreaker') {
      const fusionCannon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.4, 10), secMat);
      fusionCannon.rotation.z = Math.PI / 2;
      fusionCannon.position.set(0.9, 0.25, -0.2);
      this.rightArm.add(fusionCannon);
    }
    this.torso.add(this.rightArm);

    // Left Arm
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(0.3, 0.1, 0.95);
    const lArmBox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 0.42), primMat);
    lArmBox.position.x = 0.35;
    this.leftArm.add(lArmBox);
    this.torso.add(this.leftArm);

    this.rig.add(this.torso);

    // 2. Articulated Legs + Wheels
    this.legs = [];
    for (let side of [-0.75, 0.75]) {
      const leg = new THREE.Group();
      leg.position.set(0, 0.55, side);

      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.1, 0.52), secMat);
      thigh.position.y = -0.5;
      thigh.castShadow = true;
      leg.add(thigh);

      // Wheels (visible in vehicle mode & on calves in mech mode)
      for (let wx of [-0.65, 0.65]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.9 }));
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, -0.2, side > 0 ? 0.22 : -0.22);
        leg.add(wheel);
      }

      this.rig.add(leg);
      this.legs.push({ root: leg, thigh });
    }

    this.group.add(this.rig);

    // 3. Floating Health Bar
    const barBg = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 0.32),
      new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.DoubleSide })
    );
    barBg.position.set(0, 4.8 * s, 0);
    this.group.add(barBg);

    this.hpFill = new THREE.Mesh(
      new THREE.PlaneGeometry(3.3, 0.24),
      new THREE.MeshBasicMaterial({ color: this.cfg.accentColor, side: THREE.DoubleSide })
    );
    this.hpFill.position.set(0, 4.8 * s, 0.02);
    this.group.add(this.hpFill);
    this.hpBarBg = barBg;

    this.scene.add(this.group);
  }

  spawn(x, z, yaw = 0) {
    this.position.set(x, 0, z);
    this.yaw = yaw;
    this.health = this.maxHealth;
    this.alive = true;
    this.group.position.copy(this.position);
    this.group.visible = true;
  }

  update(dt, player, surfaceInfo = { height: 0, waterDepth: 0 }) {
    if (!this.alive || !player || !player.alive) return;

    const dx = player.position.x - this.position.x;
    const dz = player.position.z - this.position.z;
    const dist = Math.hypot(dx, dz);

    // Dynamic Transformation: Vehicle mode when far, Mech mode when engaging!
    const wantMech = dist < this.cfg.transformDist;
    const targetMode = wantMech ? 'mech' : 'vehicle';
    if (targetMode !== this.mode) {
      this.mode = targetMode;
      this.particles.emitSparks(
        new THREE.Vector3(this.position.x, this.position.y + 1.8, this.position.z),
        16,
        { r: 0.2, g: 0.85, b: 1.0 },
        1.0
      );
      this.sound.play('player-transform', { position: this.position, volume: 0.55 });
    }

    this.transformProgress = THREE.MathUtils.lerp(
      this.transformProgress,
      this.mode === 'mech' ? 1.0 : 0.0,
      dt * 4.5
    );
    const t = this.transformProgress;

    // Morph height & limbs
    this.torso.position.y = THREE.MathUtils.lerp(0.7, 2.35, t);
    this.head.position.y = THREE.MathUtils.lerp(0.2, 0.95, t);
    this.head.scale.setScalar(Math.max(0.01, t));
    this.rightArm.position.z = THREE.MathUtils.lerp(-0.65, -1.15, t);
    this.leftArm.position.z = THREE.MathUtils.lerp(0.65, 1.15, t);

    // Face player
    const targetYaw = Math.atan2(-dz, dx);
    let diff = targetYaw - this.yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.yaw += diff * Math.min(1, dt * 4.5);

    // Movement AI (Fast drive in vehicle mode, strafe & shoot in mech mode)
    this.strafeTimer -= dt;
    if (this.strafeTimer <= 0) {
      this.strafeTimer = 1.6 + Math.random() * 1.5;
      this.strafeDir *= -1;
    }

    const moveSpd = (this.mode === 'mech' ? this.cfg.mechSpeed : this.cfg.speed) *
      (surfaceInfo.waterDepth > 0.2 ? 0.65 : 1.0);

    let vx = 0;
    let vz = 0;
    if (dist > 18) {
      vx += Math.cos(this.yaw) * moveSpd;
      vz += -Math.sin(this.yaw) * moveSpd;
    } else if (dist < 11) {
      vx -= Math.cos(this.yaw) * moveSpd * 0.5;
      vz -= -Math.sin(this.yaw) * moveSpd * 0.5;
    }

    if (this.mode === 'mech') {
      const perpX = Math.sin(this.yaw);
      const perpZ = Math.cos(this.yaw);
      vx += perpX * moveSpd * 0.6 * this.strafeDir;
      vz += perpZ * moveSpd * 0.6 * this.strafeDir;
    }

    this.position.x += vx * dt;
    this.position.z += vz * dt;
    this.position.y = THREE.MathUtils.lerp(this.position.y, surfaceInfo.height, Math.min(1, dt * 12));

    // Walking stride in Mech mode
    if (t > 0.45 && Math.hypot(vx, vz) > 1.0) {
      this.walkCycle += dt * 7.5;
      const stride = Math.sin(this.walkCycle) * 0.45 * t;
      this.legs[0].root.rotation.z = stride;
      this.legs[1].root.rotation.z = -stride;
    } else {
      this.legs[0].root.rotation.z = 0;
      this.legs[1].root.rotation.z = 0;
    }

    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;

    // Update HP Bar orientation
    if (this.hpFill && this.hpBarBg) {
      const ratio = Math.max(0, this.health / this.maxHealth);
      this.hpFill.scale.x = Math.max(0.001, ratio);
      this.hpFill.position.x = -(1 - ratio) * 1.65;
    }

    // Combat Firing
    this.fireTimer -= dt;
    if (this.fireTimer <= 0 && dist < 68) {
      this.fireTimer = this.cfg.fireRate;
      this.fireAtPlayer(player);
    }
  }

  fireAtPlayer(player) {
    const origin = new THREE.Vector3(
      this.position.x + Math.cos(this.yaw) * 2.2,
      this.position.y + (this.mode === 'mech' ? 2.4 : 1.1),
      this.position.z - Math.sin(this.yaw) * 2.2
    );
    const dir = new THREE.Vector3(
      player.position.x - origin.x,
      0,
      player.position.z - origin.z
    ).normalize();

    if (this.kind === 'kingbreaker') {
      // Kingbreaker Fusion 3-way Barrage
      for (let ang of [-0.18, 0, 0.18]) {
        const d = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
        this.bullets.fire(origin, d, false, this.cfg.damage, 38, true, false);
      }
      this.sound.play('boss-shoot', { position: this.position, volume: 0.85 });
    } else {
      this.bullets.fire(
        origin,
        dir,
        false,
        this.cfg.damage,
        this.kind === 'kestrel' ? 42 : 36,
        false,
        false
      );
      this.sound.play('plasma-shoot', { position: this.position, volume: 0.7 });
    }
  }

  takeDamage(amount) {
    if (!this.alive) return;
    this.health -= amount;
    if (this.health <= 0) {
      this.health = 0;
      this.alive = false;
      this.particles.emitExplosion(this.position, this.isBoss ? 3.2 : 2.0);
      this.sound.play('boss-explode', { position: this.position, volume: 1.0 });
      this.scene.remove(this.group);
    }
  }
}
