/**
 * Engine.js - Realistic Golden-Hour Sunset City WebGL Engine & 4-Mode Camera System
 * Modes:
 * - 'isometric' : Tactical overhead view
 * - 'action'    : behind-the-vehicle dynamic chase camera
 * - 'interior'  : Playable First-Person Inside-the-Tank Cockpit (Driver/Gunner optics)
 * - 'inspect'   : 360° Free-Look Interior Detail Explorer inside the tank hull
 */
import * as THREE from 'three';

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    // 1. Scene - Bright Realistic Sunny Coastal Daylight (sunny beach)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7ec8f2);
    this.scene.fog = new THREE.FogExp2(0xa8ddf7, 0.0011);

    // 2. Camera
    this.camera = new THREE.PerspectiveCamera(54, this.width / this.height, 0.08, 900);
    this.camera.position.set(0, 22, 22);
    this.cameraTarget = new THREE.Vector3(0, 22, 22);
    this.cameraLookTarget = new THREE.Vector3(0, 0.5, 0);
    this.camera.lookAt(this.cameraLookTarget);

    // Camera modes: 'action' (default), 'isometric', 'interior', 'inspect'
    this.cameraMode = 'action';
    this.inspectYaw = 0;
    this.inspectPitch = -0.08;
    this.inspectStationIndex = 0;

    // Camera shake
    this.shakeIntensity = 0;
    this.shakeDecay = 4.2;

    // 3. Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.35;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // 4. Sky Dome & Lighting
    this.setupSkyDome();
    this.setupLighting();

    // 5. Performance tracking
    this.fps = 60;
    this.frameCount = 0;
    this.lastFpsUpdate = performance.now();

    window.addEventListener('resize', () => this.onResize());
  }

  setupSkyDome() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Realistic Sunny Coastal Sky Gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#1e69bd');  // Clear blue zenith
    grad.addColorStop(0.38, '#4ba3e3'); // Mid sky
    grad.addColorStop(0.62, '#8fd3f4'); // Bright horizon blue
    grad.addColorStop(0.78, '#d9f1fc'); // Sunlit coastal mist
    grad.addColorStop(1.0, '#789bb0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Sunlit white cumulus clouds
    for (let i = 0; i < 45; i++) {
      const cx = Math.random() * 512;
      const cy = 180 + Math.random() * 160;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 42 + Math.random() * 55, 10 + Math.random() * 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const skyTex = new THREE.CanvasTexture(canvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyGeo = new THREE.SphereGeometry(520, 32, 20);
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);
  }

  setupLighting() {
    const hemiLight = new THREE.HemisphereLight(0xdff4ff, 0x567d46, 1.85);
    this.scene.add(hemiLight);

    const ambLight = new THREE.AmbientLight(0xffffff, 0.72);
    this.scene.add(ambLight);

    // Bright Natural Sun Directional Light
    this.sunLight = new THREE.DirectionalLight(0xfff7e8, 3.6);
    this.sunLight.position.set(70, 85, -60);
    this.sunLight.castShadow = true;

    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;

    const d = 85;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;

    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
  }

  onResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  }

  toggleCameraMode() {
    // Keep [C] strictly between third-person Chase ('action') and third-person Tactical ('isometric')
    this.cameraMode = this.cameraMode === 'action' ? 'isometric' : 'action';
    return this.cameraMode;
  }

  setCameraMode(mode) {
    this.cameraMode = mode;
    return this.cameraMode;
  }

  addShake(amount = 0.4) {
    this.shakeIntensity = Math.min(1.8, this.shakeIntensity + amount);
  }

  update(dt, playerPos, playerAimPoint, playerYaw = 0, playerTank = null) {
    if (!playerPos) return;

    // Keep SkyDome & Sun centered on player for crisp shadows across the 600x600 open world
    this.skyDome.position.set(playerPos.x, 0, playerPos.z);
    this.sunLight.position.set(playerPos.x + 55, 52, playerPos.z - 65);
    this.sunLight.target.position.set(playerPos.x, playerPos.y, playerPos.z);
    this.sunLight.target.updateMatrixWorld();

    let desiredCamPos = new THREE.Vector3();
    let desiredLookPos = new THREE.Vector3();
    let instantSnap = false;

    if (this.cameraMode === 'interior' && playerTank) {
      // Playable First-Person Cockpit View INSIDE the tank!
      instantSnap = true;
      const worldOffset = playerTank.getCockpitCameraPos();
      const worldLook = playerTank.getCockpitLookTarget();
      desiredCamPos.copy(worldOffset);
      desiredLookPos.copy(worldLook);
      this.camera.fov = 72;
      this.camera.updateProjectionMatrix();
    } else if (this.cameraMode === 'inspect' && playerTank) {
      // 360° Free-Look Interior Detail Explorer
      instantSnap = true;
      const station = playerTank.getInspectStation(this.inspectStationIndex);
      desiredCamPos.copy(station.camPos);
      const lookDist = 2.0;
      desiredLookPos.set(
        station.camPos.x + Math.cos(this.inspectYaw) * Math.cos(this.inspectPitch) * lookDist,
        station.camPos.y + Math.sin(this.inspectPitch) * lookDist,
        station.camPos.z + Math.sin(this.inspectYaw) * Math.cos(this.inspectPitch) * lookDist
      );
      this.camera.fov = 75;
      this.camera.updateProjectionMatrix();
    } else {
      if (this.camera.fov !== 52) {
        this.camera.fov = 52;
        this.camera.updateProjectionMatrix();
      }

      if (this.cameraMode === 'isometric') {
        const lookAhead = new THREE.Vector3();
        if (playerAimPoint) {
          lookAhead.subVectors(playerAimPoint, playerPos).multiplyScalar(0.22);
          lookAhead.clampLength(0, 8);
        }
        desiredLookPos.set(playerPos.x + lookAhead.x, playerPos.y + 0.5, playerPos.z + lookAhead.z);
        desiredCamPos.set(
          playerPos.x + lookAhead.x,
          playerPos.y + 26,
          playerPos.z + lookAhead.z + 25
        );
      } else {
        // Action Chase Camera
        const isMech = playerTank && playerTank.mode === 'mech';
        const behindDist = isMech ? 14.5 : 11.5;
        const heightOffset = isMech ? 7.2 : 4.8;
        const fwdX = Math.cos(playerYaw);
        const fwdZ = -Math.sin(playerYaw);

        desiredCamPos.set(
          playerPos.x - fwdX * behindDist,
          Math.max(playerPos.y + heightOffset, 2.5),
          playerPos.z - fwdZ * behindDist
        );
        desiredLookPos.set(playerPos.x + fwdX * 10, playerPos.y + (isMech ? 2.4 : 1.4), playerPos.z + fwdZ * 10);
      }
    }

    if (instantSnap) {
      this.cameraTarget.copy(desiredCamPos);
      this.cameraLookTarget.copy(desiredLookPos);
    } else {
      const lerpRate = Math.min(1.0, dt * 8.0);
      this.cameraTarget.lerp(desiredCamPos, lerpRate);
      this.cameraLookTarget.lerp(desiredLookPos, lerpRate);
    }

    // Apply camera shake
    let shakeOffset = new THREE.Vector3();
    if (this.shakeIntensity > 0.001) {
      const scale = (this.cameraMode === 'interior' || this.cameraMode === 'inspect') ? 0.15 : 1.0;
      shakeOffset.set(
        (Math.random() * 2 - 1) * this.shakeIntensity * scale,
        (Math.random() * 2 - 1) * this.shakeIntensity * 0.5 * scale,
        (Math.random() * 2 - 1) * this.shakeIntensity * scale
      );
      this.shakeIntensity = Math.max(0, this.shakeIntensity - this.shakeDecay * dt);
    }

    this.camera.position.addVectors(this.cameraTarget, shakeOffset);
    this.camera.lookAt(this.cameraLookTarget);

    // FPS tracking
    this.frameCount++;
    const now = performance.now();
    if (now - this.lastFpsUpdate >= 500) {
      this.fps = Math.round((this.frameCount * 1000) / (now - this.lastFpsUpdate));
      this.frameCount = 0;
      this.lastFpsUpdate = now;
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
