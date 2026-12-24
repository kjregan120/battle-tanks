/**
 * Arena.js - Open-World Sunset Coast + Crystal Battlefield (600x600)
 * Features:
 * - Sculpted 3D terrain mesh with real riverbed depression (-2.1m) & rolling coastal hills
 * - Realistic Sunset City Downtown District (paved asphalt avenues, neon skyscrapers, streetlamps, palm trees)
 * - 3 Elevated Steel/Concrete Highway Bridges with smooth sloped approach ramps (y = 0 -> +1.8m)
 * - Crystal Crash Sector with glowing Crystal Monoliths & Shifter Barricades
 * - True `getSurfaceInfo(x, z)` physics query so tanks sink in water, climb bridges/ramps, and never hover!
 */
import * as THREE from 'three';
import { TextureFactory } from './TextureFactory.js';

export class Arena {
  constructor(scene, assetManager, propManager) {
    this.scene = scene;
    this.assets = assetManager;
    this.props = propManager;

    this.mapRadius = 250;
    this.groundSize = 600;

    // Winding Coastal River / Lake Channel
    this.riverPoints = [
      new THREE.Vector2(-260, -155),
      new THREE.Vector2(-180, -110),
      new THREE.Vector2(-105, -60), // North Bridge
      new THREE.Vector2(-45, -22),
      new THREE.Vector2(-12, -2),   // Central Grand Bridge
      new THREE.Vector2(38, 28),
      new THREE.Vector2(88, 65),    // South Bridge
      new THREE.Vector2(155, 122),
      new THREE.Vector2(260, 195)
    ];
    this.riverCurve = new THREE.SplineCurve(this.riverPoints);
    this.riverSamples = [];
    for (let i = 0; i <= 80; i++) {
      const pt = this.riverCurve.getPoint(i / 80);
      this.riverSamples.push({ x: pt.x, z: pt.y });
    }
    this.riverWidth = 26;

    // 3 Elevated Bridges with Sloped Ramps
    this.bridges = [
      {
        id: 'north-bridge',
        name: 'NORTH BAY OVERPASS',
        pos: new THREE.Vector3(-105, 1.75, -60),
        angle: -0.58,
        length: 44,
        deckLength: 26,
        width: 13.0
      },
      {
        id: 'central-bridge',
        name: 'GRAND BAY SPAN',
        pos: new THREE.Vector3(-12, 1.85, -2),
        angle: -0.51,
        length: 48,
        deckLength: 28,
        width: 15.0
      },
      {
        id: 'south-bridge',
        name: 'CRYSTAL CAUSEWAY',
        pos: new THREE.Vector3(88, 1.75, 65),
        angle: -0.66,
        length: 44,
        deckLength: 26,
        width: 13.0
      }
    ];

    // Sunset City Paved Highway Grid
    this.roadSegments = [
      // Main East-West Boulevard (West Sunset Downtown -> Central Bridge -> East Crystal Sector)
      [
        new THREE.Vector2(-220, -12),
        new THREE.Vector2(-140, -8),
        new THREE.Vector2(-60, -4),
        new THREE.Vector2(-12, -2),
        new THREE.Vector2(50, 2),
        new THREE.Vector2(130, 14),
        new THREE.Vector2(215, 28)
      ],
      // Sunset Downtown North-South Avenue
      [
        new THREE.Vector2(-130, -180),
        new THREE.Vector2(-135, -90),
        new THREE.Vector2(-140, -8),
        new THREE.Vector2(-140, 80),
        new THREE.Vector2(-125, 175)
      ],
      // North Overpass Highway
      [
        new THREE.Vector2(-12, -2),
        new THREE.Vector2(-60, -32),
        new THREE.Vector2(-105, -60),
        new THREE.Vector2(-135, -90),
        new THREE.Vector2(-75, -160),
        new THREE.Vector2(20, -165),
        new THREE.Vector2(110, -135)
      ],
      // South Crystal Causeway
      [
        new THREE.Vector2(-12, -2),
        new THREE.Vector2(35, 30),
        new THREE.Vector2(88, 65),
        new THREE.Vector2(138, 102),
        new THREE.Vector2(125, 175),
        new THREE.Vector2(10, 185),
        new THREE.Vector2(-125, 175)
      ]
    ];

    this.waterTime = 0;

    this.buildSculptedTerrain();
    this.buildWaterSurface();
    this.buildBridges();
    this.buildAsphaltRoads();
    this.buildSunsetCityDistrict();
    this.buildCrystalSector();
    this.buildInstancedFoliage();
    this.buildInstancedBoulders();
    this.populateStrategicProps();
  }

  /**
   * Fast distance to river centerline
   */
  getDistToRiver(x, z) {
    let minDist = Infinity;
    for (let i = 0; i < this.riverSamples.length; i++) {
      const s = this.riverSamples[i];
      const d = Math.hypot(x - s.x, z - s.z);
      if (d < minDist) minDist = d;
    }
    return minDist;
  }

  /**
   * Base terrain height (without bridges) - includes real carved riverbed & rolling hills
   */
  getTerrainBaseHeight(x, z) {
    // 1. Riverbed depression
    const rDist = this.getDistToRiver(x, z);
    const halfW = this.riverWidth * 0.5;
    let riverDip = 0;
    if (rDist < halfW + 5) {
      const t = Math.max(0, Math.min(1, (rDist - (halfW - 4)) / 9));
      // Smoothstep from -2.1m riverbed up to 0m bank
      const smooth = t * t * (3 - 2 * t);
      riverDip = -2.1 * (1 - smooth);
    }

    // 2. Gentle natural hills outside roads & downtown
    let hill = 0;
    const distFromCenter = Math.hypot(x, z);
    if (distFromCenter > 225) {
      hill += (distFromCenter - 225) * 0.25;
    } else if (!this.isPointOnRoad(x, z, 9) && x > -80) {
      hill += Math.sin(x * 0.032) * Math.cos(z * 0.032) * 0.85;
      if (rDist < halfW + 9) hill *= 0.1; // Keep banks level with water
    }

    return riverDip + hill;
  }

  /**
   * True Physics Surface Query used by PlayerTank, Enemies, Shifters & Bullets
   */
  getSurfaceInfo(x, z) {
    // 1. Check Bridges & Sloped Approach Ramps first
    for (let b of this.bridges) {
      const dx = x - b.pos.x;
      const dz = z - b.pos.z;
      const cos = Math.cos(-b.angle);
      const sin = Math.sin(-b.angle);
      const localX = dx * cos - dz * sin;
      const localZ = dx * sin + dz * cos;

      const halfWidth = b.width * 0.5 + 0.3;
      const halfTotalLen = b.length * 0.5 + 2.0;
      const halfDeckLen = b.deckLength * 0.5;

      if (Math.abs(localX) <= halfWidth && Math.abs(localZ) <= halfTotalLen) {
        let deckHeight = b.pos.y;
        if (Math.abs(localZ) > halfDeckLen) {
          const rampLen = halfTotalLen - halfDeckLen;
          const t = 1 - Math.max(0, Math.min(1, (Math.abs(localZ) - halfDeckLen) / rampLen));
          deckHeight = b.pos.y * t;
        }
        return {
          height: deckHeight,
          waterDepth: 0,
          onBridge: true,
          onRoad: true,
          surfaceType: 'bridge'
        };
      }
    }

    // 2. Terrain & Water Depth
    const height = this.getTerrainBaseHeight(x, z);
    const waterLevel = -0.15;
    const waterDepth = height < waterLevel ? waterLevel - height : 0;
    const onRoad = waterDepth <= 0 && this.isPointOnRoad(x, z, 6.5);

    return {
      height,
      waterDepth,
      onBridge: false,
      onRoad,
      surfaceType: waterDepth > 0.15 ? 'water' : (onRoad ? 'asphalt' : 'terrain')
    };
  }

  // --- 1. Sculpted 3D Terrain Mesh (Carved Riverbed + Sandy Banks + Grass) ---
  buildSculptedTerrain() {
    const grassTex = TextureFactory.createGrassTerrainTexture();
    const segs = 128;
    const geo = new THREE.PlaneGeometry(this.groundSize, this.groundSize, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const h = this.getTerrainBaseHeight(vx, vz);
      pos.setY(i, h);

      // Vertex color blending: sandy beach near water, urban concrete in Sunset Downtown, lush grass elsewhere
      const rDist = this.getDistToRiver(vx, vz);
      if (rDist < this.riverWidth * 0.5 + 5) {
        // Sandy shoreline / dark riverbed
        const sandFactor = h < -0.5 ? 0.45 : 0.85;
        colors[i * 3] = 0.82 * sandFactor;
        colors[i * 3 + 1] = 0.72 * sandFactor;
        colors[i * 3 + 2] = 0.52 * sandFactor;
      } else if (vx < -95 && Math.abs(vz) < 160) {
        // Urban Sunset City ground tint
        colors[i * 3] = 0.55;
        colors[i * 3 + 1] = 0.57;
        colors[i * 3 + 2] = 0.62;
      } else {
        colors[i * 3] = 0.95;
        colors[i * 3 + 1] = 1.0;
        colors[i * 3 + 2] = 0.92;
      }
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      map: grassTex,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.04
    });

    const ground = new THREE.Mesh(geo, mat);
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  // --- 2. Realistic Animated Coastal Water Surface ---
  buildWaterSurface() {
    const wCanvas = document.createElement('canvas');
    wCanvas.width = 512;
    wCanvas.height = 512;
    const ctx = wCanvas.getContext('2d');

    ctx.fillStyle = '#0e6d82';
    ctx.fillRect(0, 0, 512, 512);

    // Caustic & wave shimmer bands
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() < 0.5 ? 'rgba(90, 225, 245, 0.16)' : 'rgba(10, 65, 85, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x, y, 22 + Math.random() * 35, 3 + Math.random() * 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    this.waterTexture = new THREE.CanvasTexture(wCanvas);
    this.waterTexture.wrapS = THREE.RepeatWrapping;
    this.waterTexture.wrapT = THREE.RepeatWrapping;
    this.waterTexture.repeat.set(6, 22);

    const ribbonGeo = new THREE.PlaneGeometry(this.riverWidth + 8, 620, 12, 70);
    ribbonGeo.rotateX(-Math.PI / 2);
    const pos = ribbonGeo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const t = Math.max(0, Math.min(1, (lz + 310) / 620));
      const pt = this.riverCurve.getPoint(t);
      const tan = this.riverCurve.getTangent(t);
      const nx = -tan.y;
      const nz = tan.x;
      pos.setXYZ(i, pt.x + nx * lx, -0.15, pt.y + nz * lx);
    }
    ribbonGeo.computeVertexNormals();

    const waterMat = new THREE.MeshStandardMaterial({
      map: this.waterTexture,
      color: 0x22b5cf,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.84
    });

    const waterMesh = new THREE.Mesh(ribbonGeo, waterMat);
    waterMesh.receiveShadow = true;
    this.scene.add(waterMesh);
  }

  // --- 3. Elevated Highway Bridges with Sloped Ramps ---
  buildBridges() {
    const asphaltTex = TextureFactory.createAsphaltTexture();
    asphaltTex.repeat.set(1, 3);

    const deckMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.72,
      metalness: 0.12
    });
    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0x6f757d,
      roughness: 0.85,
      metalness: 0.1
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x2a313a,
      roughness: 0.45,
      metalness: 0.75
    });

    for (let b of this.bridges) {
      const group = new THREE.Group();
      group.position.set(b.pos.x, 0, b.pos.z);
      group.rotation.y = b.angle;

      // Center elevated span
      const deckGeo = new THREE.BoxGeometry(b.width, 0.5, b.deckLength);
      const deck = new THREE.Mesh(deckGeo, deckMat);
      deck.position.y = b.pos.y - 0.25;
      deck.castShadow = true;
      deck.receiveShadow = true;
      group.add(deck);

      // Sloped approach ramps on both ends
      const rampLen = (b.length - b.deckLength) * 0.5 + 2.0;
      const rampAngle = Math.atan2(b.pos.y, rampLen);
      const hypLen = Math.hypot(b.pos.y, rampLen);

      for (let side of [-1, 1]) {
        const rampGeo = new THREE.BoxGeometry(b.width, 0.4, hypLen);
        const ramp = new THREE.Mesh(rampGeo, deckMat);
        ramp.position.set(0, b.pos.y * 0.5 - 0.2, side * (b.deckLength * 0.5 + rampLen * 0.5));
        ramp.rotation.x = side * rampAngle;
        ramp.receiveShadow = true;
        ramp.castShadow = true;
        group.add(ramp);
      }

      // Guardrails
      for (let side of [-1, 1]) {
        const railGeo = new THREE.BoxGeometry(0.45, 0.85, b.deckLength);
        const rail = new THREE.Mesh(railGeo, concreteMat);
        rail.position.set(side * (b.width * 0.5 - 0.25), b.pos.y + 0.4, 0);
        rail.castShadow = true;
        group.add(rail);

        // Bridge pylons into riverbed
        for (let pz of [-b.deckLength * 0.35, b.deckLength * 0.35]) {
          const pylonGeo = new THREE.CylinderGeometry(0.65, 0.8, 4.5, 10);
          const pylon = new THREE.Mesh(pylonGeo, steelMat);
          pylon.position.set(side * (b.width * 0.42), b.pos.y - 2.3, pz);
          group.add(pylon);
        }
      }

      this.scene.add(group);
    }
  }

  // --- 4. Paved Asphalt Road Network ---
  buildAsphaltRoads() {
    const asphaltTex = TextureFactory.createAsphaltTexture();
    asphaltTex.repeat.set(1, 20);

    const roadMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.78,
      metalness: 0.08
    });

    for (let seg of this.roadSegments) {
      const curve = new THREE.CatmullRomCurve3(seg.map((p) => new THREE.Vector3(p.x, 0.04, p.y)));
      const samples = 55;
      const roadW = 12.5;
      const geo = new THREE.PlaneGeometry(roadW, 1, 2, samples);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;

      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i);
        const t = Math.max(0, Math.min(1, lz + 0.5));
        const pt = curve.getPoint(t);
        const tan = curve.getTangent(t);
        const nx = -tan.z;
        const nz = tan.x;
        const wx = pt.x + nx * lx;
        const wz = pt.z + nz * lx;

        // Avoid Z-fighting over river/bridges
        const sInfo = this.getSurfaceInfo(wx, wz);
        const wy = sInfo.onBridge ? -5 : Math.max(0.05, sInfo.height + 0.05);
        pos.setXYZ(i, wx, wy, wz);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, roadMat);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    }
  }

  // --- 5. Sunset City Downtown District (Skyscrapers, Neon & Streetlamps) ---
  buildSunsetCityDistrict() {
    const neonColors = ['#00e5ff', '#ff2e93', '#ffaa00', '#a855f7'];
    const buildings = [
      { x: -175, z: -45, w: 22, d: 22, h: 42 },
      { x: -175, z: 30, w: 24, d: 20, h: 52 },
      { x: -175, z: 85, w: 20, d: 24, h: 34 },
      { x: -102, z: 38, w: 18, d: 18, h: 30 },
      { x: -102, z: 95, w: 20, d: 22, h: 46 },
      { x: -62, z: 58, w: 18, d: 18, h: 28 },
      { x: -175, z: -105, w: 22, d: 20, h: 36 },
      { x: -65, z: -98, w: 18, d: 18, h: 26 }
    ];

    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const accent = neonColors[i % neonColors.length];
      const facadeTex = TextureFactory.createBuildingFacadeTexture(accent);
      facadeTex.repeat.set(1, Math.max(1, Math.round(b.h / 18)));

      const mat = new THREE.MeshStandardMaterial({
        map: facadeTex,
        roughness: 0.45,
        metalness: 0.35
      });

      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
      mesh.position.set(b.x, b.h * 0.5, b.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      // Glowing Rooftop Neon Strip
      const roofTrim = new THREE.Mesh(
        new THREE.BoxGeometry(b.w + 0.4, 0.6, b.d + 0.4),
        new THREE.MeshBasicMaterial({ color: accent })
      );
      roofTrim.position.set(b.x, b.h + 0.2, b.z);
      this.scene.add(roofTrim);

      // Register solid AABB collision so tanks NEVER hover or clip through buildings!
      this.props.addBuildingBox(b.x, b.z, b.w, b.d, b.h, 'building');
    }

    // Highway Streetlamps along Sunset Boulevard
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x333842, metalness: 0.8, roughness: 0.3 });
    const lampGlow = new THREE.MeshBasicMaterial({ color: 0xffd27d });
    for (let x = -200; x <= 180; x += 42) {
      if (this.getDistToRiver(x, -12) < 22) continue;
      for (let side of [-8.5, 8.5]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 6.5, 6), poleMat);
        pole.position.set(x, 3.25, -4 + side);
        pole.castShadow = true;
        this.scene.add(pole);

        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.4), lampGlow);
        bulb.position.set(x, 6.5, -4 + side * 0.85);
        this.scene.add(bulb);
      }
    }
  }

  // --- 6. Crystal Crash Sector & Shifter-Type Obstacles ---
  buildCrystalSector() {
    const metalTex = TextureFactory.createBrushedMetalTexture('#202630');
    const cyberMat = new THREE.MeshStandardMaterial({
      map: metalTex,
      roughness: 0.32,
      metalness: 0.85
    });
    const crystalBlue = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const crystalPurple = new THREE.MeshBasicMaterial({ color: 0xb933ff });

    const cyberLocations = [
      { x: 62, z: -42, color: crystalBlue },
      { x: 115, z: -55, color: crystalPurple },
      { x: 145, z: 32, color: crystalBlue },
      { x: 55, z: 110, color: crystalPurple },
      { x: -35, z: -125, color: crystalBlue },
      { x: 160, z: -10, color: crystalPurple }
    ];

    for (let loc of cyberLocations) {
      const group = new THREE.Group();
      const surf = this.getSurfaceInfo(loc.x, loc.z);
      group.position.set(loc.x, surf.height, loc.z);

      // Angled Crystal Armor Pylon
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.1, 1.4, 6), cyberMat);
      base.position.y = 0.7;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      const spire = new THREE.Mesh(new THREE.OctahedronGeometry(1.8, 0), loc.color);
      spire.scale.set(0.85, 2.6, 0.85);
      spire.position.y = 4.2;
      group.add(spire);

      // Flanking Shifter Shield Fins
      for (let s of [-1, 1]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.2, 1.8), cyberMat);
        fin.position.set(s * 2.1, 2.3, 0);
        fin.rotation.z = s * 0.25;
        fin.castShadow = true;
        group.add(fin);
      }

      this.scene.add(group);
      this.props.addCrystalObstacle(loc.x, loc.z, 3.0);
    }
  }

  // --- 7. Instanced Palm Trees & Pine/Oak Forest ---
  buildInstancedFoliage() {
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.45, 5.0, 6);
    trunkGeo.translate(0, 2.5, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.9 });

    const palmCanopyGeo = new THREE.ConeGeometry(3.2, 1.6, 6);
    palmCanopyGeo.translate(0, 5.2, 0);
    const palmMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.75 });

    const treePositions = [];
    for (let i = 0; i < 240; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rad = 28 + Math.random() * 200;
      const tx = Math.cos(angle) * rad;
      const tz = Math.sin(angle) * rad;

      const s = this.getSurfaceInfo(tx, tz);
      if (s.waterDepth > 0 || s.onBridge || s.onRoad) continue;
      // Avoid downtown buildings
      if (tx < -55 && tx > -195 && Math.abs(tz) < 120) continue;

      treePositions.push({ x: tx, y: s.height, z: tz, scale: 0.85 + Math.random() * 0.65 });
    }

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const canopies = new THREE.InstancedMesh(palmCanopyGeo, palmMat, treePositions.length);
    trunks.castShadow = true;
    canopies.castShadow = true;
    canopies.receiveShadow = true;

    const dummy = new THREE.Object3D();
    treePositions.forEach((tp, idx) => {
      dummy.position.set(tp.x, tp.y, tp.z);
      dummy.rotation.y = Math.random() * Math.PI * 2;
      dummy.scale.setScalar(tp.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      canopies.setMatrixAt(idx, dummy.matrix);

      this.props.addTreeObstacle(tp.x, tp.z, 0.9 * tp.scale);
    });

    this.scene.add(trunks);
    this.scene.add(canopies);
  }

  // --- 8. Instanced Natural Granite Boulders ---
  buildInstancedBoulders() {
    const rockGeo = new THREE.DodecahedronGeometry(1.6, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c6166, roughness: 0.92, metalness: 0.08 });

    const rocks = [];
    for (let i = 0; i < 95; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rad = 32 + Math.random() * 190;
      const rx = Math.cos(angle) * rad;
      const rz = Math.sin(angle) * rad;
      const s = this.getSurfaceInfo(rx, rz);
      if (s.waterDepth > 0.1 || s.onBridge || s.onRoad) continue;
      rocks.push({ x: rx, y: s.height, z: rz, scale: 0.8 + Math.random() * 1.1 });
    }

    const mesh = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const dummy = new THREE.Object3D();
    rocks.forEach((rk, i) => {
      dummy.position.set(rk.x, rk.y + 0.55 * rk.scale, rk.z);
      dummy.rotation.set(Math.random(), Math.random(), Math.random());
      dummy.scale.set(rk.scale * 1.1, rk.scale * 0.75, rk.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      this.props.addRockBoulder(rk.x, rk.z, 1.55 * rk.scale);
    });
    this.scene.add(mesh);
  }

  populateStrategicProps() {
    const barrels = [
      { x: -26, z: -10 }, { x: 10, z: 6 }, { x: -95, z: -52 },
      { x: 74, z: 58 }, { x: -130, z: -20 }, { x: 95, z: -25 }
    ];
    for (let bp of barrels) {
      const s = this.getSurfaceInfo(bp.x, bp.z);
      this.props.addExplosiveBarrel(bp.x, bp.z, s.height);
    }

    const coverBoxes = [
      { x: -55, z: -15 }, { x: 28, z: -14 }, { x: -118, z: 18 }
    ];
    for (let cb of coverBoxes) {
      const s = this.getSurfaceInfo(cb.x, cb.z);
      this.props.addHeavyCover('metal-box', cb.x, cb.z, 0.3, s.height);
    }
  }

  // --- Spatial Helpers ---
  isPointInRiver(x, z, extraMargin = 0) {
    return this.getDistToRiver(x, z) < this.riverWidth * 0.5 + extraMargin;
  }

  isPointOnBridge(x, z) {
    return this.getSurfaceInfo(x, z).onBridge;
  }

  isPointOnRoad(x, z, tolerance = 5.5) {
    for (let seg of this.roadSegments) {
      for (let i = 0; i < seg.length - 1; i++) {
        const p1 = seg[i];
        const p2 = seg[i + 1];
        if (this.distToSegment(x, z, p1.x, p1.y, p2.x, p2.y) < tolerance) return true;
      }
    }
    return false;
  }

  distToSegment(px, pz, x1, z1, x2, z2) {
    const l2 = (x2 - x1) ** 2 + (z2 - z1) ** 2;
    if (l2 === 0) return Math.hypot(px - x1, pz - z1);
    let t = ((px - x1) * (x2 - x1) + (pz - z1) * (z2 - z1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * (x2 - x1)), pz - (z1 + t * (z2 - z1)));
  }

  update(dt) {
    this.waterTime += dt;
    if (this.waterTexture) {
      this.waterTexture.offset.y = (this.waterTime * 0.1) % 1.0;
      this.waterTexture.offset.x = Math.sin(this.waterTime * 0.5) * 0.025;
    }
  }

  drawMinimapTopology(ctx, cx, cy, scale) {
    ctx.fillStyle = '#15251a';
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
    ctx.fill();

    // Sunset City Blocks
    ctx.fillStyle = '#2d3544';
    ctx.fillRect(cx - 190 * scale, cy - 120 * scale, 105 * scale, 220 * scale);

    // Asphalt Roads
    ctx.strokeStyle = '#555b66';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let seg of this.roadSegments) {
      ctx.beginPath();
      for (let i = 0; i < seg.length; i++) {
        const sx = cx + seg[i].x * scale;
        const sy = cy + seg[i].y * scale;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // River
    ctx.strokeStyle = '#149bb8';
    ctx.lineWidth = this.riverWidth * scale;
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) {
      const pt = this.riverCurve.getPoint(i / 30);
      const rx = cx + pt.x * scale;
      const ry = cy + pt.y * scale;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.stroke();

    // Bridges
    for (let b of this.bridges) {
      const bx = cx + b.pos.x * scale;
      const by = cy + b.pos.z * scale;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(b.angle);
      ctx.fillStyle = '#ffaa00';
      const bw = b.width * scale * 1.1;
      const bl = b.length * scale;
      ctx.fillRect(-bw / 2, -bl / 2, bw, bl);
      ctx.restore();
    }
  }
}
