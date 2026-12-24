/**
 * GlowLights.js - A fixed set of point lights shared by everything that glows.
 *
 * three.js rebuilds every shader when the number of visible lights changes, which
 * froze the game for seconds. So these lights are always in the scene, and each
 * frame they move to the glows nearest the player. Never add or hide a light
 * during play: call add() instead.
 */
import * as THREE from 'three';

const COUNT = 8;

export class GlowLights {
  constructor(scene) {
    this.requests = [];
    this.lights = [];
    for (let i = 0; i < COUNT; i++) {
      const light = new THREE.PointLight(0xffffff, 0, 8);
      scene.add(light);
      this.lights.push(light);
    }
  }

  // Ask for a light this frame. glow: { color, intensity, distance, priority }
  add(position, glow) {
    this.requests.push({ position, glow, rank: 0 });
  }

  addObject(object, visible) {
    if (visible) this.add(object.getWorldPosition(new THREE.Vector3()), object.userData.glow);
  }

  update(center) {
    for (const r of this.requests) {
      r.rank = r.glow.priority ? -1 : r.position.distanceToSquared(center);
    }
    this.requests.sort((a, b) => a.rank - b.rank);
    this.lights.forEach((light, i) => {
      const r = this.requests[i];
      light.intensity = r ? r.glow.intensity : 0;
      if (!r) return;
      light.position.copy(r.position);
      light.color.setHex(r.glow.color);
      light.distance = r.glow.distance;
    });
    this.requests.length = 0;
  }
}
