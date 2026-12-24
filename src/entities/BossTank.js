/**
 * BossTank.js - Titan MK-IV Heavy Siege Dreadnought & Shifter War Mech
 * Features:
 * - Phase 1: Colossal triple-turret armor siege tank with heavy treads
 * - Phase 2 (HP < 55%): TRANSFORMS INTO THE TITAN WAR MECH!
 *   Giant hydraulic walker legs deploy, chassis elevates to 12m height, twin missile pods unlimber,
 *   sweeping crimson death-ray eye, 5-way spread cannon barrages, and seismic footfall shockwaves!
 */
import * as THREE from 'three';

export class BossTank {
  constructor(scene, assetManager, particleSystem, soundManager, bulletSystem) {
    this.scene = scene;
    this.assets = assetManager;
    this.particles = particleSystem;
    this.sound = soundManager;
    this.bullets = bulletSystem;

    this.isPlayer = false;
    this.isBoss = true;
    this.alive = false;
    this.hitRadius = 4.0;
    this.hitSound = 'boss-hit';

    this.maxHealth = 850;
    this.health = 850;
    this.damage = 22;

    this.position = new THREE.Vector3(0, 0, -45);
    this.yaw = Math.PI;
    this.speed = 0;
    this.maxSpeed = 4.5;
    this.turnSpeed = 1.3;

    this.fireCooldown = 2.2;
    this.fireTimer = 2.0;
    this.missileTimer = 3.5;

    // Shifter States
    this.isEnraged = false;
    this.isTransformed = false;
    this.transformProgress = 0.0;
    this.targetTransform = 0.0;
    this.walkCycle = 0.0;
    this.stepTimer = 0.0;

    this.setupMesh();
  }

  setupMesh() {
    this.group = new THREE.Group();
    this.buildProceduralBoss();

    // Heavy crimson spotlight / core
    this.eyeGlow = new THREE.Object3D();
    this.eyeGlow.position.set(0, 3.2, 0);
    this.eyeGlow.userData.glow = { color: 0xff1122, intensity: 6.0, distance: 45, priority: true };
    this.group.add(this.eyeGlow);

    this.group.visible = false;
    this.scene.add(this.group);
  }

  buildProceduralBoss() {
    const bossMat = new THREE.MeshStandardMaterial({
      color: 0x181a1f, // Deep Obsidian Metal
      roughness: 0.35,
      metalness: 0.8
    });
    const orangeMat = new THREE.MeshStandardMaterial({
      color: 0xd95300, // Heavy War Mech Orange
      roughness: 0.38,
      metalness: 0.65
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x0d0e12,
      roughness: 0.88,
      metalness: 0.15
    });
    const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xff0033 });
    const missileWarheadMat = new THREE.MeshBasicMaterial({ color: 0xff4400 });

    // 1. Chassis Body Group
    this.body = new THREE.Group();
    this.body.position.y = 0.8;

    const hullGeo = new THREE.BoxGeometry(6.2, 1.8, 4.6);
    const hull = new THREE.Mesh(hullGeo, bossMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.body.add(hull);

    // Giant Caterpillar Tracks
    this.tracks = [];
    for (let side of [-2.6, 2.6]) {
      const trackGroup = new THREE.Group();
      trackGroup.position.set(0, -0.2, side);

      const trackGeo = new THREE.BoxGeometry(7.2, 1.5, 0.9);
      const track = new THREE.Mesh(trackGeo, darkMat);
      track.castShadow = true;
      track.receiveShadow = true;
      trackGroup.add(track);

      // Road wheels
      for (let wx = -2.7; wx <= 2.7; wx += 1.35) {
        const wheelGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.95, 12);
        wheelGeo.rotateX(Math.PI / 2);
        const wheel = new THREE.Mesh(wheelGeo, bossMat);
        wheel.position.set(wx, 0, 0);
        trackGroup.add(wheel);
      }

      this.body.add(trackGroup);
      this.tracks.push(trackGroup);
    }

    // Heavy Front Ram Armor
    const plateGeo = new THREE.BoxGeometry(2.6, 0.4, 4.0);
    const plate = new THREE.Mesh(plateGeo, orangeMat);
    plate.position.set(1.8, 0.95, 0);
    this.body.add(plate);

    // 2. Shifter Walker Legs (Folded in Phase 1, deploy in Phase 2)
    this.legs = [];
    for (let side of [-2.4, 2.4]) {
      const legRoot = new THREE.Group();
      legRoot.position.set(0, -0.2, side);

      const thighGeo = new THREE.BoxGeometry(1.2, 2.8, 0.8);
      const thigh = new THREE.Mesh(thighGeo, bossMat);
      thigh.position.set(0, -1.4, 0);
      thigh.castShadow = true;
      legRoot.add(thigh);

      const shinGeo = new THREE.BoxGeometry(1.0, 2.6, 0.7);
      const shin = new THREE.Mesh(shinGeo, orangeMat);
      shin.position.set(0, -3.2, 0);
      shin.castShadow = true;
      legRoot.add(shin);

      const footGeo = new THREE.BoxGeometry(2.4, 0.6, 1.4);
      const foot = new THREE.Mesh(footGeo, darkMat);
      foot.position.set(0.6, -4.6, 0);
      legRoot.add(foot);

      legRoot.scale.set(0.01, 0.01, 0.01); // hidden until transformed
      legRoot.visible = false;
      this.body.add(legRoot);
      this.legs.push({ root: legRoot, thigh, shin, foot, side });
    }

    this.group.add(this.body);

    // 3. Heavy Siege Turret / Mech Torso
    this.turret = new THREE.Group();
    this.turret.position.set(0.2, 2.4, 0);

    const turretGeo = new THREE.BoxGeometry(3.6, 1.5, 3.4);
    const turretMesh = new THREE.Mesh(turretGeo, bossMat);
    turretMesh.castShadow = true;
    this.turret.add(turretMesh);

    // Crimson Death-Ray Optic Visor
    const eyeGeo = new THREE.BoxGeometry(0.3, 0.45, 1.8);
    const eye = new THREE.Mesh(eyeGeo, redGlowMat);
    eye.position.set(1.85, 0.15, 0);
    this.turret.add(eye);

    // Twin Shoulder Rocket Pods (Folded down in tank mode, raised in mech mode)
    this.rocketPods = [];
    for (let pz of [-1.9, 1.9]) {
      const podGroup = new THREE.Group();
      podGroup.position.set(-0.4, 1.2, pz);

      const podGeo = new THREE.BoxGeometry(1.6, 1.0, 1.1);
      const pod = new THREE.Mesh(podGeo, orangeMat);
      pod.castShadow = true;
      podGroup.add(pod);

      // 6 rocket silos per pod
      for (let rx of [-0.4, 0, 0.4]) {
        for (let ry of [-0.22, 0.22]) {
          const siloGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.35, 8);
          siloGeo.rotateZ(Math.PI / 2);
          const silo = new THREE.Mesh(siloGeo, missileWarheadMat);
          silo.position.set(0.85, ry, rx);
          podGroup.add(silo);
        }
      }

      this.turret.add(podGroup);
      this.rocketPods.push(podGroup);
    }

    // Triple Heavy Siege Cannons
    this.barrel = new THREE.Group();
    this.barrel.position.set(1.8, 0, 0);

    for (let bz of [-0.85, 0, 0.85]) {
      const barrelGeo = new THREE.CylinderGeometry(0.22, 0.25, 4.8, 12);
      barrelGeo.rotateZ(-Math.PI / 2);
      const barrelMesh = new THREE.Mesh(barrelGeo, darkMat);
      barrelMesh.position.set(2.4, 0, bz);
      barrelMesh.castShadow = true;
      this.barrel.add(barrelMesh);

      const muzzleBrakeGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.7, 12);
      muzzleBrakeGeo.rotateZ(-Math.PI / 2);
      const muzzleBrake = new THREE.Mesh(muzzleBrakeGeo, orangeMat);
      muzzleBrake.position.set(4.8, 0, bz);
      this.barrel.add(muzzleBrake);
    }

    this.turret.add(this.barrel);
    this.group.add(this.turret);
  }

  spawn(x, z, yaw = Math.PI) {
    this.position.set(x, 0, z);
    this.yaw = yaw;
    this.speed = 0;
    this.health = this.maxHealth;
    this.alive = true;
    this.isEnraged = false;
    this.isTransformed = false;
    this.transformProgress = 0.0;
    this.targetTransform = 0.0;
    this.fireCooldown = 2.2;
    this.maxSpeed = 4.5;

    this.group.position.set(this.position.x, 0, this.position.z);
    this.group.rotation.y = this.yaw;
    this.group.visible = true;

    // Reset legs & pods
    for (let leg of this.legs) {
      leg.root.scale.set(0.01, 0.01, 0.01);
      leg.root.visible = false;
    }
    for (let pod of this.rocketPods) {
      pod.position.y = 0.6;
    }
    this.body.position.y = 0.8;
    this.turret.position.y = 2.4;

    this.sound.play('boss-move-loop', { volume: 0.6, loop: true });
  }

  transformToMech(onTransform) {
    this.isTransformed = true;
    this.isEnraged = true;
    this.targetTransform = 1.0;
    this.maxSpeed = 6.6;
    this.fireCooldown = 1.4;
    this.turnSpeed = 1.8;

    // Activate Walker Legs
    for (let leg of this.legs) {
      leg.root.visible = true;
    }

    // Heavy shockwave & shifter steam
    this.particles.emitExplosion(this.position, 2.5);
    this.particles.emitSmoke(this.position, 12, 2.2, 0x551111);
    this.sound.play('boss-explode', { position: this.position, volume: 1.2 });
    this.sound.play('player-transform', { volume: 1.0 });

    if (onTransform) onTransform();
  }

  update(dt, player, onEnrage, onTransform) {
    if (!this.alive) {
      if (Math.random() < 0.4) {
        this.particles.emitSmoke(
          new THREE.Vector3(this.position.x, 1.8, this.position.z),
          2,
          1.2,
          0x18181b
        );
      }
      return;
    }

    // Check Shifter Phase (HP < 55%)
    if (this.health < this.maxHealth * 0.55 && !this.isTransformed) {
      this.transformToMech(onTransform);
    }

    // Smooth Transformation Interpolation
    if (this.transformProgress < this.targetTransform) {
      this.transformProgress = THREE.MathUtils.lerp(this.transformProgress, this.targetTransform, dt * 2.5);
      const t = this.transformProgress;

      // Body elevates from 0.8m to 4.2m height!
      this.body.position.y = THREE.MathUtils.lerp(0.8, 4.2, t);
      this.turret.position.y = THREE.MathUtils.lerp(2.4, 5.8, t);

      // Rocket pods rise and angle forward
      for (let pod of this.rocketPods) {
        pod.position.y = THREE.MathUtils.lerp(0.6, 1.6, t);
        pod.rotation.x = THREE.MathUtils.lerp(0, 0.25, t);
      }

      // Leg scale unfolds
      for (let leg of this.legs) {
        leg.root.scale.setScalar(THREE.MathUtils.lerp(0.01, 1.0, t));
      }
    }

    const distToPlayer = player && player.alive
      ? Math.hypot(player.position.x - this.position.x, player.position.z - this.position.z)
      : 999;

    // Movement: Advance toward player
    if (player && player.alive) {
      const targetDx = player.position.x - this.position.x;
      const targetDz = player.position.z - this.position.z;
      const targetAngle = Math.atan2(-targetDz, targetDx);
      let diff = targetAngle - this.yaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));

      this.yaw += Math.sign(diff) * Math.min(Math.abs(diff), this.turnSpeed * dt);

      if (distToPlayer > (this.isTransformed ? 14 : 20)) {
        const forwardX = Math.cos(this.yaw);
        const forwardZ = -Math.sin(this.yaw);
        this.speed = THREE.MathUtils.lerp(this.speed, this.maxSpeed, dt * 2.0);
        this.position.x += forwardX * this.speed * dt;
        this.position.z += forwardZ * this.speed * dt;

        const bossDist = Math.hypot(this.position.x, this.position.z);
        if (bossDist > 210) {
          const a = Math.atan2(this.position.z, this.position.x);
          this.position.x = Math.cos(a) * 210;
          this.position.z = Math.sin(a) * 210;
        }
      } else {
        this.speed *= 0.9;
      }
    }

    this.group.position.set(this.position.x, 0, this.position.z);
    this.group.rotation.y = this.yaw;

    // Mech Walking Animation in Phase 2
    if (this.isTransformed && Math.abs(this.speed) > 0.5) {
      this.walkCycle += dt * 6.5 * (Math.abs(this.speed) / this.maxSpeed);
      const stride = Math.sin(this.walkCycle) * 0.35;
      this.legs[0].root.rotation.z = stride;
      this.legs[1].root.rotation.z = -stride;

      this.stepTimer += dt;
      if (this.stepTimer > 0.45) {
        this.stepTimer = 0;
        this.particles.emitMechStomp(this.position, 1.8);
        this.sound.play('mech-stomp', { volume: 0.8, pitchVar: 0.08 });
      }
    }

    // Turret aim at player
    if (player && player.alive) {
      const aimDx = player.position.x - this.position.x;
      const aimDz = player.position.z - this.position.z;
      const aimYaw = Math.atan2(-aimDz, aimDx);
      let turretRel = aimYaw - this.yaw;
      turretRel = Math.atan2(Math.sin(turretRel), Math.cos(turretRel));

      if (this.turret) {
        this.turret.rotation.y = THREE.MathUtils.lerp(this.turret.rotation.y, turretRel, dt * 6);
      }

      // Firing Triple / 5-Way Barrage
      this.fireTimer -= dt;
      if (this.fireTimer <= 0 && distToPlayer < 70) {
        this.shoot(player);
      }

      // Secondary Homing Missile Barrage in Mech Mode
      if (this.isTransformed) {
        this.missileTimer -= dt;
        if (this.missileTimer <= 0 && distToPlayer < 75) {
          this.launchMissiles(player);
        }
      }
    }
  }

  shoot(player) {
    this.fireTimer = this.fireCooldown + (Math.random() * 0.3 - 0.15);

    // In Phase 2 War Mech mode, fire 5-way spread cannons! Otherwise triple spread
    const spreadAngles = this.isTransformed
      ? [-0.28, -0.14, 0, 0.14, 0.28]
      : [-0.18, 0, 0.18];

    for (let angle of spreadAngles) {
      const muzzleOffset = new THREE.Vector3(5.6, this.isTransformed ? 5.8 : 2.4, 0);
      if (this.turret) muzzleOffset.applyEuler(this.turret.rotation);
      muzzleOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);

      const origin = this.position.clone().add(muzzleOffset);
      const dir = muzzleOffset.clone().normalize();
      dir.y = 0;
      dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);

      this.bullets.fire(origin, dir, false, this.damage, 48, true);
    }

    this.sound.play('boss-shoot', { volume: 1.0 });
  }

  launchMissiles(player) {
    this.missileTimer = 3.6;

    // Launch heavy rockets from both shoulder pods
    for (let pz of [-1.9, 1.9]) {
      const podOffset = new THREE.Vector3(0.5, 6.2, pz);
      if (this.turret) podOffset.applyEuler(this.turret.rotation);
      podOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);

      const origin = this.position.clone().add(podOffset);
      const dir = podOffset.clone().normalize();
      dir.y = 0.4;

      this.bullets.fire(origin, dir, false, 28, 48, true, true);
    }

    this.sound.play('missile-launch', { volume: 0.9 });
  }

  takeDamage(amount, hitPos) {
    if (!this.alive) return;
    this.health = Math.max(0, this.health - amount);

    this.particles.emitSparks(hitPos, 16, { r: 1, g: 0.5, b: 0.1 });
    this.sound.play('boss-hit', { volume: 0.9 });

    if (this.health <= 0) {
      this.die();
    }
  }

  die() {
    this.alive = false;
    this.group.visible = true;

    // Giant catastrophic detonation
    this.particles.emitExplosion(this.position, 3.8);
    this.particles.emitImpactCrater(this.position, 3.2);
    this.sound.play('boss-explode', { volume: 1.3 });
  }
}
