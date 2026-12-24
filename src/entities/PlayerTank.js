/**
 * PlayerTank.js - Cyber-Military Transformable Armor (Tank ⇄ Mech Warrior)
 * Features:
 * - Tank Mode: High-speed road cruiser, nitro drift, heavy AP cannon with recoil & brass ejection
 * - Mech Mode: Towering bipedal combat shifter, hydraulic walk cycle, rapid dual plasma buster,
 *   homing micro-missile salvo, kinetic defense shield (-35% damage), and seismic shockwave stomp!
 */
import * as THREE from 'three';
import { TextureFactory } from '../world/TextureFactory.js';

export class PlayerTank {
  constructor(scene, assetManager, particleSystem, soundManager, bulletSystem) {
    this.scene = scene;
    this.assets = assetManager;
    this.particles = particleSystem;
    this.sound = soundManager;
    this.bullets = bulletSystem;

    this.isPlayer = true;
    this.alive = true;
    this.hitRadius = 2.0;
    this.hitSound = 'player-hit';

    // Stats
    this.maxHealth = 300;
    this.health = 300;
    this.maxBoost = 100;
    this.boost = 100;
    this.boostDrainRate = 34;
    this.boostRechargeRate = 24;
    this.isBoosting = false;

    // Shifter Mode ('tank' | 'mech')
    this.mode = 'tank';
    this.transformProgress = 0.0;
    this.targetTransform = 0.0;
    this.walkCycle = 0.0;
    this.stepTimer = 0.0;

    // Jump / Stomp
    this.jumpHeight = 0.0;
    this.jumpVelocity = 0.0;

    // Invulnerability Shield
    this.shieldTimer = 8.0;

    // Weapons Cooldown
    this.fireCooldown = 0.32;
    this.fireTimer = 0;
    this.damage = 38;
    this.missileCooldown = 2.5;
    this.missileTimer = 0;

    // Movement Dynamics
    this.position = new THREE.Vector3(0, 0, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.yaw = 0; // hull rotation
    this.speed = 0;
    this.maxForwardSpeed = 18.0;
    this.maxReverseSpeed = 10.0;
    this.accel = 42.0;
    this.friction = 0.94;
    this.turnSpeed = 3.8;

    // Suspension tilt & gun recoil
    this.pitch = 0;
    this.roll = 0;
    this.chassisRecoil = 0;
    this.barrelRecoil = 0;

    // Turret & Barrel Aiming
    this.turretYaw = 0;
    this.muzzlePos = new THREE.Vector3();
    this.barrelOrigPos = new THREE.Vector3(1.23, 0.21, 0);

    // Timers
    this.trackMarkTimer = 0;
    this.engineSoundTimer = 0;

    // Build Mesh & Hierarchy
    this.setupMesh();
    this.setupShield();
  }

  setupMesh() {
    this.group = new THREE.Group();
    this.buildProceduralShifter();

    // Dual Forward Combat Headlights
    const headlightL = new THREE.SpotLight(0x55d6ff, 5.0, 45, Math.PI / 6, 0.4, 1.2);
    headlightL.position.set(1.6, 1.2, 0.7);
    headlightL.target.position.set(22, 0, 0.7);
    this.group.add(headlightL);
    this.group.add(headlightL.target);

    const headlightR = new THREE.SpotLight(0x55d6ff, 5.0, 45, Math.PI / 6, 0.4, 1.2);
    headlightR.position.set(1.6, 1.2, -0.7);
    headlightR.target.position.set(22, 0, -0.7);
    this.group.add(headlightR);
    this.group.add(headlightR.target);

    this.group.visible = true;
    this.scene.add(this.group);
  }

  setupShield() {
    const shieldGeo = new THREE.SphereGeometry(3.2, 24, 18);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      wireframe: true,
      transparent: true,
      opacity: 0.4
    });
    this.shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    this.shieldMesh.position.y = 1.4;

    const innerGeo = new THREE.SphereGeometry(3.0, 20, 16);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x0088ff,
      transparent: true,
      opacity: 0.15,
      side: THREE.BackSide
    });
    this.shieldInner = new THREE.Mesh(innerGeo, innerMat);
    this.shieldMesh.add(this.shieldInner);

    this.group.add(this.shieldMesh);
  }

  buildProceduralShifter() {
    const mainMat = new THREE.MeshStandardMaterial({
      color: 0x45634a, // Bright Realistic Military Olive
      roughness: 0.42,
      metalness: 0.45
    });
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x5c7c61,
      roughness: 0.36,
      metalness: 0.55
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x353b45, // Gunmetal titanium
      roughness: 0.55,
      metalness: 0.72
    });
    const treadMat = new THREE.MeshStandardMaterial({
      color: 0x111317,
      roughness: 0.85,
      metalness: 0.2
    });
    const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const orangeRocketMat = new THREE.MeshBasicMaterial({ color: 0xff6600 });

    // 1. Master Mech Body Root
    this.body = new THREE.Group();
    this.body.position.y = 0.55;

    // --- Torso & Chest ---
    this.torsoGroup = new THREE.Group();
    this.torsoGroup.position.set(0, 0, 0);

    const chestGeo = new THREE.BoxGeometry(3.0, 1.1, 2.3);
    this.chestMesh = new THREE.Mesh(chestGeo, mainMat);
    this.chestMesh.castShadow = true;
    this.chestMesh.receiveShadow = true;
    this.torsoGroup.add(this.chestMesh);

    // Glacis sloped armor front
    const slopeGeo = new THREE.BoxGeometry(1.2, 0.7, 2.26);
    this.slopeMesh = new THREE.Mesh(slopeGeo, armorMat);
    this.slopeMesh.rotation.z = -Math.PI / 6;
    this.slopeMesh.position.set(1.3, 0.15, 0);
    this.slopeMesh.castShadow = true;
    this.torsoGroup.add(this.slopeMesh);

    this.buildTankInterior();

    // Crystal Glowing Power Core (Chest Reactor)
    const reactorGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.2, 8);
    reactorGeo.rotateZ(Math.PI / 2);
    this.reactorMesh = new THREE.Mesh(reactorGeo, cyanGlowMat);
    this.reactorMesh.position.set(1.52, 0.2, 0);
    this.torsoGroup.add(this.reactorMesh);

    this.reactorLight = new THREE.PointLight(0x00f0ff, 1.8, 10);
    this.reactorLight.position.set(1.6, 0.2, 0);
    this.torsoGroup.add(this.reactorLight);

    // Shifter Head (retracts in tank, elevates in mech)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0.1, 0.2, 0);
    this.headGroup.scale.setScalar(0.01); // hidden in tank mode initially

    const headGeo = new THREE.BoxGeometry(0.7, 0.65, 0.65);
    const headMesh = new THREE.Mesh(headGeo, armorMat);
    headMesh.castShadow = true;
    this.headGroup.add(headMesh);

    // Glowing Optic Visor
    const visorGeo = new THREE.BoxGeometry(0.15, 0.16, 0.52);
    const visorMesh = new THREE.Mesh(visorGeo, cyanGlowMat);
    visorMesh.position.set(0.32, 0.05, 0);
    this.headGroup.add(visorMesh);

    // Helmet Crest & Antennas
    const crestGeo = new THREE.ConeGeometry(0.15, 0.45, 4);
    crestGeo.rotateZ(-Math.PI / 10);
    const crest = new THREE.Mesh(crestGeo, frameMat);
    crest.position.set(0, 0.45, 0);
    this.headGroup.add(crest);

    this.torsoGroup.add(this.headGroup);

    // Dual Dorsal Jump-Jet Thrusters (on back of torso)
    this.backpack = new THREE.Group();
    this.backpack.position.set(-1.45, 0.25, 0);
    for (let tz of [-0.6, 0.6]) {
      const nozzleGeo = new THREE.CylinderGeometry(0.22, 0.3, 0.55, 10);
      nozzleGeo.rotateZ(Math.PI / 2);
      const nozzle = new THREE.Mesh(nozzleGeo, frameMat);
      nozzle.position.set(0, 0, tz);
      this.backpack.add(nozzle);

      const flameGeo = new THREE.CylinderGeometry(0.05, 0.2, 0.4, 8);
      flameGeo.rotateZ(Math.PI / 2);
      const flame = new THREE.Mesh(flameGeo, cyanGlowMat);
      flame.position.set(-0.35, 0, tz);
      this.backpack.add(flame);
    }
    this.torsoGroup.add(this.backpack);

    this.body.add(this.torsoGroup);

    // 2. Articulated Legs / Treads Assemblies
    this.legs = [];
    for (let side of [-1.35, 1.35]) {
      const legRoot = new THREE.Group();
      legRoot.position.set(0, 0, side);

      // Hip Joint
      const hipGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.45, 12);
      hipGeo.rotateX(Math.PI / 2);
      const hip = new THREE.Mesh(hipGeo, frameMat);
      legRoot.add(hip);

      // Thigh Piston
      const thighGeo = new THREE.BoxGeometry(0.7, 1.2, 0.5);
      const thigh = new THREE.Mesh(thighGeo, frameMat);
      thigh.position.set(0, -0.6, 0);
      thigh.castShadow = true;
      legRoot.add(thigh);

      // Lower Leg Greave & Tank Treads
      const greaveGroup = new THREE.Group();
      greaveGroup.position.set(0, -1.2, 0);

      const trackGeo = new THREE.BoxGeometry(3.6, 0.75, 0.45);
      const trackMesh = new THREE.Mesh(trackGeo, treadMat);
      trackMesh.position.set(0, 0, 0);
      trackMesh.castShadow = true;
      trackMesh.receiveShadow = true;
      greaveGroup.add(trackMesh);

      // Road Wheels
      for (let wx = -1.3; wx <= 1.3; wx += 0.65) {
        const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.48, 12);
        wheelGeo.rotateX(Math.PI / 2);
        const wheel = new THREE.Mesh(wheelGeo, armorMat);
        wheel.position.set(wx, 0, 0);
        greaveGroup.add(wheel);
      }

      // Foot Claw Stabilizers
      const footGeo = new THREE.BoxGeometry(0.8, 0.25, 0.65);
      const foot = new THREE.Mesh(footGeo, armorMat);
      foot.position.set(0.9, -0.35, 0);
      greaveGroup.add(foot);

      legRoot.add(greaveGroup);

      this.body.add(legRoot);
      this.legs.push({ root: legRoot, thigh, greave: greaveGroup, side });
    }

    this.group.add(this.body);

    // 3. Rotating Turret & Arms System
    this.turret = new THREE.Group();
    this.turret.position.set(0.1, 1.15, 0);

    const turretBaseGeo = new THREE.CylinderGeometry(0.9, 1.0, 0.65, 12);
    this.turretBaseMesh = new THREE.Mesh(turretBaseGeo, armorMat);
    this.turretBaseMesh.castShadow = true;
    this.turret.add(this.turretBaseMesh);

    // Right Arm: Heavy Plasma Buster Cannon
    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.5, 0.1, -0.6);

    const rShoulderGeo = new THREE.BoxGeometry(0.65, 0.7, 0.7);
    const rShoulder = new THREE.Mesh(rShoulderGeo, armorMat);
    rShoulder.castShadow = true;
    this.rightArm.add(rShoulder);

    // Cannon Barrel
    this.barrel = new THREE.Group();
    this.barrel.position.set(0.5, 0, 0);
    this.barrelOrigPos.copy(this.barrel.position);

    const barrelGeo = new THREE.CylinderGeometry(0.14, 0.16, 2.7, 12);
    barrelGeo.rotateZ(-Math.PI / 2);
    const barrelMesh = new THREE.Mesh(barrelGeo, mainMat);
    barrelMesh.position.set(1.3, 0, 0);
    barrelMesh.castShadow = true;
    this.barrel.add(barrelMesh);

    // Twin Plasma Rail Fins
    for (let rz of [-0.18, 0.18]) {
      const railGeo = new THREE.BoxGeometry(1.8, 0.08, 0.08);
      const rail = new THREE.Mesh(railGeo, cyanGlowMat);
      rail.position.set(1.2, 0.15, rz);
      this.barrel.add(rail);
    }

    const muzzleBrakeGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.5, 12);
    muzzleBrakeGeo.rotateZ(-Math.PI / 2);
    const muzzleBrake = new THREE.Mesh(muzzleBrakeGeo, frameMat);
    muzzleBrake.position.set(2.65, 0, 0);
    this.barrel.add(muzzleBrake);

    this.rightArm.add(this.barrel);
    this.turret.add(this.rightArm);

    // Left Arm: Kinetic Shield & Quad Micro-Missile Pod
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(0.5, 0.1, 0.6);

    const lShoulderGeo = new THREE.BoxGeometry(0.65, 0.7, 0.7);
    const lShoulder = new THREE.Mesh(lShoulderGeo, armorMat);
    lShoulder.castShadow = true;
    this.leftArm.add(lShoulder);

    // Quad Rocket Pod Block
    const podGeo = new THREE.BoxGeometry(1.1, 0.8, 0.85);
    const podMesh = new THREE.Mesh(podGeo, frameMat);
    podMesh.position.set(0.6, 0.15, 0.1);
    this.leftArm.add(podMesh);

    // 4 Rocket Silos with glowing orange tips
    for (let rx of [-0.2, 0.2]) {
      for (let ry of [-0.18, 0.18]) {
        const siloGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.3, 8);
        siloGeo.rotateZ(Math.PI / 2);
        const silo = new THREE.Mesh(siloGeo, orangeRocketMat);
        silo.position.set(1.18, 0.15 + ry, 0.1 + rx);
        this.leftArm.add(silo);
      }
    }

    this.turret.add(this.leftArm);
    this.group.add(this.turret);
  }

  /**
   * Builds a hyper-detailed 3D Tank Crew Compartment (Driver, Gunner Breech, Ammo Rack, MFDs, Engine Bay)
   * Visible when playing from inside ('interior') or exploring details ('inspect').
   */
  buildTankInterior() {
    this.interiorGroup = new THREE.Group();
    this.interiorGroup.visible = false;

    const steelTex = TextureFactory.createBrushedMetalTexture('#4e5866');
    const wallMat = new THREE.MeshStandardMaterial({
      map: steelTex,
      roughness: 0.45,
      metalness: 0.55,
      side: THREE.DoubleSide
    });
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x323944,
      roughness: 0.5,
      metalness: 0.65
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a437,
      roughness: 0.25,
      metalness: 0.9
    });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x111215, roughness: 0.9 });

    // 1. Floor Grating & Crew Compartment Bulkheads
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 2.1), darkSteelMat);
    floor.position.set(0, -0.45, 0);
    this.interiorGroup.add(floor);

    for (let zSide of [-1.02, 1.02]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 0.06), wallMat);
      sideWall.position.set(0, 0.05, zSide);
      this.interiorGroup.add(sideWall);
    }

    // Rear Engine Firewall
    const firewall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 2.1), wallMat);
    firewall.position.set(-1.35, 0.05, 0);
    this.interiorGroup.add(firewall);

    // Turbine Cooling Pipes & Warning Stripes on Firewall
    for (let pz of [-0.55, 0, 0.55]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 8), brassMat);
      pipe.position.set(-1.26, 0.05, pz);
      this.interiorGroup.add(pipe);
    }

    // Front Armored Glacis Frame with Wide Clear Panoramic Windshield
    const lowerDash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 2.05), darkSteelMat);
    lowerDash.position.set(1.25, -0.38, 0);
    this.interiorGroup.add(lowerDash);

    const upperVisor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 2.05), darkSteelMat);
    upperVisor.position.set(1.25, 0.70, 0);
    this.interiorGroup.add(upperVisor);

    // Armored Periscope Window Mullions (far sides so center view is crystal clear!)
    for (let mz of [-0.94, 0.94]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.98, 0.08), darkSteelMat);
      mullion.position.set(1.25, 0.16, mz);
      this.interiorGroup.add(mullion);
    }

    // 2. Driver Steering Yoke & Foot Pedals
    this.steeringYoke = new THREE.Group();
    this.steeringYoke.position.set(0.95, 0.02, 0.35);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.35, 8), darkSteelMat);
    col.rotation.z = Math.PI / 3;
    this.steeringYoke.add(col);

    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.42), rubberMat);
    bar.position.set(-0.12, 0.08, 0);
    this.steeringYoke.add(bar);

    for (let hz of [-0.19, 0.19]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8), rubberMat);
      grip.position.set(-0.12, 0.14, hz);
      this.steeringYoke.add(grip);
    }
    this.interiorGroup.add(this.steeringYoke);

    this.throttlePedal = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.08), darkSteelMat);
    this.throttlePedal.position.set(1.02, -0.35, 0.24);
    this.interiorGroup.add(this.throttlePedal);

    // 3. Dual Glowing MFD Tactical Screens
    const mfdFireTex = TextureFactory.createCockpitMFDTexture('FIRE CONTROL // FLIR', '#00f0ff');
    const mfdEngTex = TextureFactory.createCockpitMFDTexture('TURBINE // ARMOR', '#ffaa00');

    const mfd1 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.38, 0.28),
      new THREE.MeshBasicMaterial({ map: mfdFireTex })
    );
    mfd1.position.set(1.06, 0.06, -0.25);
    mfd1.rotation.y = -Math.PI / 2 - 0.18;
    this.interiorGroup.add(mfd1);

    const mfd2 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.25),
      new THREE.MeshBasicMaterial({ map: mfdEngTex })
    );
    mfd2.position.set(1.06, 0.05, 0.72);
    mfd2.rotation.y = -Math.PI / 2 + 0.22;
    this.interiorGroup.add(mfd2);

    // 4. 120mm L/44 Smoothbore Cannon Breech (Recoils when firing!)
    this.breechGroup = new THREE.Group();
    this.breechGroup.position.set(0.35, 0.18, -0.45);
    this.breechOrigX = 0.35;

    const breechBlock = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 0.34), darkSteelMat);
    this.breechGroup.add(breechBlock);

    const recoilCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.65, 10), brassMat);
    recoilCyl.rotation.z = Math.PI / 2;
    recoilCyl.position.set(0.1, 0.18, 0);
    this.breechGroup.add(recoilCyl);

    this.interiorGroup.add(this.breechGroup);

    // 5. Autoloader Ammo Rack (6 120mm APFSDS Brass/Steel Shells)
    for (let i = 0; i < 6; i++) {
      const shell = new THREE.Group();
      const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.38, 8), brassMat);
      casing.rotation.z = Math.PI / 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 8), darkSteelMat);
      tip.rotation.z = -Math.PI / 2;
      tip.position.x = 0.26;
      shell.add(casing);
      shell.add(tip);

      shell.position.set(-0.65, -0.22 + Math.floor(i / 3) * 0.15, -0.78 + (i % 3) * 0.14);
      this.interiorGroup.add(shell);
    }

    // 6. Red Fire Extinguisher & Radio Phonk Deck
    const ext = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: 0xcc2222, roughness: 0.4 })
    );
    ext.position.set(-0.15, -0.26, 0.88);
    this.interiorGroup.add(ext);

    // Bright Realistic Interior Lighting (so every minute detail is clearly visible!)
    this.interiorLight = new THREE.Object3D();
    this.interiorLight.userData.glow = { color: 0xfff2dd, intensity: 6.5, distance: 8, priority: true };
    this.interiorLight.position.set(0.2, 0.5, 0);
    this.interiorGroup.add(this.interiorLight);

    this.dashGlow = new THREE.Object3D();
    this.dashGlow.userData.glow = { color: 0x00e5ff, intensity: 2.4, distance: 4, priority: true };
    this.dashGlow.position.set(0.9, 0.15, 0);
    this.interiorGroup.add(this.dashGlow);

    this.torsoGroup.add(this.interiorGroup);
  }

  setInteriorView(active) {
    if (this.interiorGroup) this.interiorGroup.visible = active;
    if (this.chestMesh) this.chestMesh.visible = !active;
    if (this.slopeMesh) this.slopeMesh.visible = !active;
    if (this.reactorMesh) this.reactorMesh.visible = !active;
    if (this.turretBaseMesh) this.turretBaseMesh.visible = !active;
    if (this.shieldMesh && active) this.shieldMesh.visible = false;
  }

  getCockpitCameraPos() {
    // Driver/Gunner eye position inside the cockpit looking cleanly out the panoramic windshield
    const localEye = new THREE.Vector3(0.50, this.torsoGroup.position.y + 0.34, 0.06);
    return localEye.applyMatrix4(this.group.matrixWorld);
  }

  getCockpitLookTarget() {
    const localTarget = new THREE.Vector3(18.0, this.torsoGroup.position.y + 0.28, 0.04);
    return localTarget.applyMatrix4(this.group.matrixWorld);
  }

  getInspectStation(index) {
    const stations = [
      {
        name: 'DRIVER STATION & STEERING YOKE',
        desc: 'Dual-handle digital steering yoke, throttle/brake pedals, and forward armored periscope slit.',
        localPos: new THREE.Vector3(0.25, 0.22, 0.32)
      },
      {
        name: '120MM L/44 SMOOTHBORE BREECH',
        desc: 'Hydro-pneumatic recoil breech block with brass casing extractor & thermal bore evacuator.',
        localPos: new THREE.Vector3(-0.35, 0.24, -0.05)
      },
      {
        name: 'AUTOLOADER AMMO CAROUSEL',
        desc: 'Armored bulkhead rack housing 120mm APFSDS depleted-uranium sabot rounds & brass casings.',
        localPos: new THREE.Vector3(0.0, 0.05, -0.15)
      },
      {
        name: 'FIRE CONTROL & FLIR MFDs',
        desc: 'Dual ruggedized tactical monitors displaying ballistic windage, radar contacts, and turbine RPM.',
        localPos: new THREE.Vector3(0.32, 0.16, -0.1)
      },
      {
        name: '1500HP GAS TURBINE FIREWALL',
        desc: 'Armored engine bulkhead with brass hydraulic cooling lines and halon fire suppression.',
        localPos: new THREE.Vector3(-0.3, 0.14, 0.2)
      }
    ];
    const st = stations[((index % stations.length) + stations.length) % stations.length];
    const worldPos = st.localPos.clone();
    worldPos.y += this.torsoGroup.position.y;
    worldPos.applyMatrix4(this.group.matrixWorld);
    return { name: st.name, desc: st.desc, camPos: worldPos };
  }

  toggleTransform() {
    this.mode = this.mode === 'tank' ? 'mech' : 'tank';
    this.targetTransform = this.mode === 'mech' ? 1.0 : 0.0;

    // Steam & sparks blast from transformation joints
    this.particles.emitSmoke(this.position, 6, 1.4, 0x446688);
    this.particles.emitSparks(
      new THREE.Vector3(this.position.x, 1.5, this.position.z),
      25,
      { r: 0.2, g: 0.85, b: 1.0 },
      1.2
    );
    this.sound.play('player-transform', { volume: 0.9 });
    return this.mode;
  }

  spawn(x, z, yaw = 0) {
    this.position.set(x, 0, z);
    this.yaw = yaw;
    this.turretYaw = yaw;
    this.speed = 0;
    this.health = this.maxHealth;
    this.boost = this.maxBoost;
    this.alive = true;
    this.mode = 'tank';
    this.transformProgress = 0.0;
    this.targetTransform = 0.0;
    this.shieldTimer = 8.0;

    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
    this.group.visible = true;

    // Restore original materials if charred
    this.group.traverse((c) => {
      if (c.isMesh && c !== this.shieldMesh && c !== this.shieldInner) {
        if (c.userData.origMaterial) {
          c.material = c.userData.origMaterial;
        }
      }
    });
  }

  update(dt, input, surfaceInfo = { height: 0, waterDepth: 0, onBridge: false }) {
    const inWater = surfaceInfo.waterDepth > 0.15;
    // 0. Update Shield Visuals
    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
      this.shieldMesh.visible = true;
      this.shieldMesh.rotation.y += dt * 2.0;
      this.shieldMesh.rotation.x += dt * 1.2;
      const pulse = 0.3 + 0.15 * Math.sin(performance.now() * 0.008);
      this.shieldMesh.material.opacity = pulse;
    } else {
      this.shieldMesh.visible = false;
    }

    if (!this.alive) {
      if (Math.random() < 0.4) {
        this.particles.emitSmoke(
          new THREE.Vector3(this.position.x, 1.2, this.position.z),
          1,
          0.8,
          0x111111
        );
      }
      return;
    }

    // 1. Smooth Dynamic Transformation Interpolation
    this.transformProgress = THREE.MathUtils.lerp(this.transformProgress, this.targetTransform, dt * 5.0);
    const t = this.transformProgress;

    // Morph torso height: tank sits low (y=0.55), mech stands tall (y=2.2)
    this.torsoGroup.position.y = THREE.MathUtils.lerp(0.55, 2.2, t);
    this.turret.position.y = THREE.MathUtils.lerp(1.15, 2.9, t);

    // Morph head elevation & scale
    this.headGroup.position.y = THREE.MathUtils.lerp(0.2, 1.25, t);
    const headScale = Math.max(0.01, t);
    this.headGroup.scale.setScalar(headScale);

    // Pulse reactor core
    const reactorPulse = 1.0 + 0.3 * Math.sin(performance.now() * 0.009);
    this.reactorLight.intensity = (0.5 + 2.5 * t) * reactorPulse;

    // Morph legs from folded treads to upright walking bipedal limbs
    for (let leg of this.legs) {
      if (t > 0.05) {
        // Legs unfold downwards
        leg.thigh.position.y = THREE.MathUtils.lerp(0, -0.65, t);
        leg.greave.position.y = THREE.MathUtils.lerp(0, -1.25, t);
      } else {
        leg.thigh.position.y = 0;
        leg.greave.position.y = -0.15;
      }
    }

    // Morph arms: In Mech mode, arms spread outwards and raise ready
    this.rightArm.position.z = THREE.MathUtils.lerp(-0.6, -1.2, t);
    this.leftArm.position.z = THREE.MathUtils.lerp(0.6, 1.2, t);
    this.leftArm.rotation.x = THREE.MathUtils.lerp(0, 0.3, t);

    // 2. Boost & Jump-Jet Logic
    if (input.isBoosting && this.boost > 5) {
      this.isBoosting = true;
      this.boost = Math.max(0, this.boost - this.boostDrainRate * dt);
      if (Math.random() < 0.6) {
        this.sound.play('player-boost', { volume: 0.35, pitchVar: 0.04 });
      }

      // Mech Jump-Jet Thruster Flames
      if (t > 0.5) {
        const jetPos = this.position.clone().add(new THREE.Vector3(-1.2, 2.0, 0));
        this.particles.emitSparks(jetPos, 4, { r: 0.2, g: 0.7, b: 1.0 }, 1.5);
      }
    } else {
      this.isBoosting = false;
      this.boost = Math.min(this.maxBoost, this.boost + this.boostRechargeRate * dt);
    }

    // 3. Throttle & Steering (real water drag based on actual waterDepth)
    const waterDamp = inWater ? Math.max(0.45, 1.0 - surfaceInfo.waterDepth * 0.26) : 1.0;
    const topSpeed = (this.isBoosting ? this.maxForwardSpeed * 1.5 : this.maxForwardSpeed) * waterDamp;
    const accelRate = (this.isBoosting ? this.accel * 1.6 : this.accel) * (inWater ? 0.72 : 1.0);

    if (input.moveY > 0) {
      this.speed = Math.min(topSpeed, this.speed + accelRate * dt * input.moveY);
    } else if (input.moveY < 0) {
      this.speed = Math.max(-this.maxReverseSpeed * waterDamp, this.speed + accelRate * dt * input.moveY);
    } else {
      this.speed *= Math.pow(this.friction, dt * 60);
      if (Math.abs(this.speed) < 0.05) this.speed = 0;
    }

    // Turn
    if (input.moveX !== 0) {
      const turnDir = (this.speed < -0.1) ? input.moveX : -input.moveX;
      this.yaw += turnDir * this.turnSpeed * dt;
    }

    // 4. Position update & Arena Boundaries
    const forwardX = Math.cos(this.yaw);
    const forwardZ = -Math.sin(this.yaw);

    this.position.x += forwardX * this.speed * dt;
    this.position.z += forwardZ * this.speed * dt;

    // Clamp inside expanded open-world boundary ring (radius ~245)
    const distFromCenter = Math.hypot(this.position.x, this.position.z);
    if (distFromCenter > 245) {
      const angle = Math.atan2(this.position.z, this.position.x);
      this.position.x = Math.cos(angle) * 245;
      this.position.z = Math.sin(angle) * 245;
      this.speed *= 0.5;
    }

    // Real vertical terrain / bridge / riverbed height tracking (no hovering!)
    this.position.y = THREE.MathUtils.lerp(this.position.y, surfaceInfo.height, Math.min(1, dt * 14));

    // Animate Steering Yoke & Throttle Pedal inside cockpit
    if (this.steeringYoke) {
      this.steeringYoke.rotation.x = THREE.MathUtils.lerp(this.steeringYoke.rotation.x, input.moveX * 0.55, dt * 12);
    }
    if (this.throttlePedal) {
      this.throttlePedal.rotation.z = input.moveY > 0 ? -0.35 : 0;
    }

    // 5. Walking Animation in Mech Mode
    if (t > 0.4 && Math.abs(this.speed) > 0.5) {
      this.walkCycle += dt * 8.0 * (Math.abs(this.speed) / topSpeed);
      const stride = Math.sin(this.walkCycle) * 0.45 * t;

      this.legs[0].root.rotation.z = stride;
      this.legs[1].root.rotation.z = -stride;

      // Leg step impact sounds & stomps
      this.stepTimer += dt;
      if (this.stepTimer > 0.35) {
        this.stepTimer = 0;
        const footPos = this.position.clone();
        this.particles.emitMechStomp(footPos, 0.7);
        this.sound.play('mech-stomp', { volume: 0.45, pitchVar: 0.05 });
      }
    } else if (t <= 0.4) {
      // Reset leg rotation in Tank mode
      for (let leg of this.legs) {
        leg.root.rotation.z = 0;
      }
    }

    // 6. Dynamic Suspension Pitch & Roll
    const targetPitch = (this.speed / topSpeed) * 0.08;
    this.pitch = THREE.MathUtils.lerp(this.pitch, targetPitch, dt * 10);

    const targetRoll = input.moveX * (this.speed / topSpeed) * 0.1;
    this.roll = THREE.MathUtils.lerp(this.roll, targetRoll, dt * 8);

    // Chassis recoil recovery
    if (this.chassisRecoil > 0) {
      this.chassisRecoil = Math.max(0, this.chassisRecoil - dt * 3.5);
    }

    // Update group transform (real ground/water/bridge elevation + jumpHeight)
    this.group.position.set(this.position.x, this.position.y + this.jumpHeight, this.position.z);
    this.group.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ');

    // 7. Track Marks & Exhaust VFX
    if (Math.abs(this.speed) > 1.2 || (input.moveX !== 0 && Math.abs(this.speed) < 0.5)) {
      this.trackMarkTimer += dt;
      if (this.trackMarkTimer > 0.08) {
        this.trackMarkTimer = 0;
        const exhaust = new THREE.Vector3(
          this.position.x - forwardX * 1.5,
          0.6,
          this.position.z - forwardZ * 1.5
        );
        this.particles.emitSmoke(exhaust, 1, 0.45, this.isBoosting ? 0x1166aa : 0x222933);
      }
    }

    // Engine sound
    this.engineSoundTimer += dt;
    if (this.engineSoundTimer > 0.28) {
      this.engineSoundTimer = 0;
      if (Math.abs(this.speed) > 0.5 || input.moveX !== 0) {
        this.sound.play('player-move', { volume: 0.18 + Math.abs(this.speed) * 0.015, pitchVar: 0.05 });
      }
    }

    // Low HP warning smoke
    if (this.health < 80 && Math.random() < 0.25) {
      this.particles.emitSmoke(
        new THREE.Vector3(this.position.x, 1.2, this.position.z),
        1,
        0.8,
        0x111111
      );
    }

    // 8. Turret Aiming (tracks mouse in full 3D)
    if (input.hasAimPoint) {
      const dx = input.aimPoint.x - this.position.x;
      const dz = input.aimPoint.z - this.position.z;
      const targetAimYaw = Math.atan2(-dz, dx);
      let relativeYaw = targetAimYaw - this.yaw;
      relativeYaw = Math.atan2(Math.sin(relativeYaw), Math.cos(relativeYaw));

      if (this.turret) {
        this.turret.rotation.y = THREE.MathUtils.lerp(this.turret.rotation.y, relativeYaw, dt * 16);
      }
    }

    // 9. Barrel & Interior Breech Recoil
    if (this.barrelRecoil > 0) {
      this.barrelRecoil = Math.max(0, this.barrelRecoil - dt * 3.5);
      if (this.barrel) {
        this.barrel.position.x = this.barrelOrigPos.x - this.barrelRecoil * 0.35;
      }
      if (this.breechGroup) {
        this.breechGroup.position.x = this.breechOrigX - this.barrelRecoil * 0.38;
      }
    }

    // 10. Weapons Firing
    this.fireTimer -= dt;
    this.missileTimer -= dt;

    if ((input.isShooting || input.consumeFire()) && this.fireTimer <= 0) {
      this.shoot();
    }

    // Secondary Weapon: Mech Homing Missiles (right click, Shift or the BOOST button)
    const wantsMissiles = input.consumeMissile() || input.isFiringMissiles || input.isBoosting;
    if (this.mode === 'mech' && wantsMissiles && this.missileTimer <= 0) {
      this.launchMissiles();
    }
  }

  shoot() {
    this.barrelRecoil = 1.0;
    this.chassisRecoil = 0.8;

    if (this.mode === 'mech') {
      // Rapid-Fire Dual Cyber Buster Plasma Bolts
      this.fireTimer = 0.16; // high rate of fire in mech mode!

      const muzzleOffsetR = new THREE.Vector3(3.2, 2.9, -1.2);
      if (this.turret) muzzleOffsetR.applyEuler(this.turret.rotation);
      muzzleOffsetR.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);

      const firePos = this.position.clone().add(muzzleOffsetR);
      const fireDir = muzzleOffsetR.clone().normalize();
      fireDir.y = 0;

      this.bullets.fire(firePos, fireDir, true, 26, 85, false);
      this.sound.play('plasma-shoot', { volume: 0.85, pitchVar: 0.08 });
    } else {
      // Heavy Tank Mode Armor-Piercing Cannon
      this.fireTimer = this.fireCooldown;

      const muzzleOffset = new THREE.Vector3(3.4, 1.3, 0);
      if (this.turret) muzzleOffset.applyEuler(this.turret.rotation);
      muzzleOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);

      this.muzzlePos.copy(this.position).add(muzzleOffset);
      const fireDir = muzzleOffset.clone().normalize();
      fireDir.y = 0;

      this.bullets.fire(this.muzzlePos, fireDir, true, this.damage, 70, false);
      this.sound.play('player-shoot', { volume: 0.9, pitchVar: 0.06 });
    }
  }

  launchMissiles() {
    this.missileTimer = this.missileCooldown;

    // Launch dual homing rockets from left shoulder pod
    for (let rz of [-0.3, 0.3]) {
      const podOffset = new THREE.Vector3(1.8, 3.2, 1.2 + rz);
      if (this.turret) podOffset.applyEuler(this.turret.rotation);
      podOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);

      const origin = this.position.clone().add(podOffset);
      const dir = podOffset.clone().normalize();
      dir.y = 0.35; // launch with upward trajectory

      this.bullets.fire(origin, dir, true, 45, 55, false, true);
    }

    this.sound.play('missile-launch', { volume: 0.95 });
  }

  takeDamage(amount, hitPos) {
    if (!this.alive) return;
    if (this.shieldTimer > 0) {
      this.particles.emitSparks(hitPos, 10, { r: 0.2, g: 0.8, b: 1.0 });
      return;
    }

    // Mech Kinetic Shield absorbs 35% incoming kinetic damage
    const finalDmg = this.mode === 'mech' ? Math.round(amount * 0.65) : amount;
    this.health = Math.max(0, this.health - finalDmg);

    if (this.mode === 'mech') {
      this.particles.emitSparks(hitPos, 14, { r: 0.2, g: 0.8, b: 1.0 });
    } else {
      this.particles.emitSparks(hitPos, 14, { r: 1, g: 0.4, b: 0.1 });
    }
    this.sound.play('player-hit', { volume: 0.9 });

    if (this.health <= 0) {
      this.die();
    }
  }

  repair(amount = 60) {
    this.health = Math.min(this.maxHealth, this.health + amount);
    this.sound.play('player-landing', { volume: 0.8 });
  }

  refillBoost() {
    this.boost = this.maxBoost;
    this.sound.play('player-boost', { volume: 0.6 });
  }

  die() {
    this.alive = false;
    this.group.visible = true;

    // Convert mesh materials to charred battle wreck
    const charredMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.95,
      metalness: 0.1
    });

    this.group.traverse((c) => {
      if (c.isMesh && c !== this.shieldMesh && c !== this.shieldInner) {
        if (!c.userData.origMaterial) c.userData.origMaterial = c.material;
        c.material = charredMat;
      }
    });

    this.particles.emitExplosion(this.position, 2.8);
    this.sound.play('player-explode', { volume: 1.0 });
  }
}
