# 🚀 Battle Tanks: Aggressive Phonk Edition 🔥

[![Live Demo](https://img.shields.io/badge/Live%20Demo-playbattletanks.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://playbattletanks.vercel.app)
[![GitHub Repo](https://img.shields.io/badge/GitHub-shubhransh--gupta%2Fbattle--tanks-181717?style=for-the-badge&logo=github)](https://github.com/shubhransh-gupta/battle-tanks)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Three.js](https://img.shields.io/badge/Three.js-r187-black?logo=three.js)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![WebGL](https://img.shields.io/badge/WebGL-2.0-990000?logo=webgl&logoColor=white)](https://www.khronos.org/webgl/)
[![Deployment](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)](https://playbattletanks.vercel.app)
[![FPS](https://img.shields.io/badge/Performance-Locked%2060%20FPS-brightgreen)](#-features)

> 🎮 **Play Live Now:** **[https://playbattletanks.vercel.app](https://playbattletanks.vercel.app)**
>
> **High-Performance 3D Arcade Tank Combat Simulator built with Three.js, WebGL, Web Audio API, and Vite.**
> Fueled by an aggressive, adrenaline-pumping soundtrack of original phonk, generated live in your browser!

---

## 🌟 Overview

**Battle Tanks** reimagines 3D browser tank combat into a buttery-smooth, zero-lag experience. Engineered from the ground up to eliminate frame drops and geometry bottlenecks, it delivers locked 60+ FPS on both desktop and mobile browsers, paired with high-voltage Russian Drift Phonk sound design, dynamic lighting, articulated caterpillar tracks, and tactical wave combat.

---

## ✨ Features

### 🌴 Sunset Coast Open World (600x600)
- **Sunny Coastal Daylight & PBR Surfaces**: Clear coastal blue sky with sunlit clouds, procedural asphalt highways, neon-trimmed city skyscrapers, palm trees, and glowing crystal monoliths.
- **5-Star Threat Level (`★☆☆☆☆` → `★★★★★`)**: Escalating Heat spawns tougher patrols and shape-shifting adversaries.
- **True Terrain, Water & Bridge Physics**: Sculpted `-2.1m` riverbed where tanks physically sink with water drag & splashes, 3 elevated highway bridges with sloped approach ramps, and solid collision resolution against buildings, monoliths, trees, boulders, and vehicles.

### 👁️ Playable Tank Cockpit & 360° Interior Detail Inspector
- **Third-Person Default (`[C]`)**: Play in Third-Person Chase view or Tactical Isometric view.
- **Inside-the-Tank Cockpit (`[V]`)**: Drive and fire from inside the armored crew compartment with live-animating steering yoke, dual glowing MFD tactical screens, and a recoiling 120mm L/44 smoothbore breech.
- **360° Interior Detail Explorer (`[E]` / `1–5`)**: Inspect the Driver Station, 120mm Smoothbore Breech, Autoloader Ammo Carousel, Fire Control MFDs, and 1500HP Gas Turbine Firewall.

### 🤖 Shifter Enemies (Kestrel, Ironhaul & Kingbreaker)
- **Kestrel**: Fast teal/white interceptor car that transforms into an agile plasma-stinger mech.
- **Ironhaul**: Olive/orange heavy semi-rig with chrome exhausts that transforms into a heavy blaster mech.
- **Kingbreaker**: Charcoal & copper warlord boss unleashing a 3-way cannon barrage.

### 🤖 Transformation System (Tank ⇄ Mech Warrior)
- **Instant Dual-Form Transformation (`[T]`)**: Seamlessly morph between **High-Velocity Battle Tank** and **Bipedal Mech Warrior** with dynamic hydraulic sound effects, steam vents, and articulated skeletal animation.
- **Tank Form**: High top-speed cruising, nitro drift boost (`[Shift]`), lower profile, and heavy 120mm AP armor-piercing cannon.
- **Mech Warrior Form**:
  - Elevated bipedal walker chassis with articulated hip, knee, and ankle pistons.
  - Heavy seismic footstep stomps with ground shockwave dust rings (`emitMechStomp`).
  - **Rapid-Fire Dual Plasma Buster Blasters**: High-rate-of-fire cybernetic energy pulses (`[Space]` / `Left Click`).
  - **Homing Micro-Missile Pod**: Launch locked-on seeking micro-missile salvos that steer autonomously toward the nearest hostile targets (`[Right Click]` or `[Shift]`).
  - **Kinetic Energy Shield**: Active arm shield granting **-35% damage reduction** from all incoming enemy projectiles.

### 💥 Bigger Elite Enemies & Dynamic Boss Evolution
- **Goliath Behemoths**: 2.5x scale super-heavy siege tanks entering combat from Wave 2 onwards. Featuring 280 HP, twin alternating 155mm cannons, sloped reactive armor skirts, dual targeting laser sights, and custom high-contrast radar pings.
- **Titan War Mech (Boss Phase 2)**: At 55% HP, the Titan MK-IV Boss undergoes an emergency transformation sequence—elevating its command torso to a towering 12-meter combat walker, unleashing 5-way spread cannon volleys, homing shoulder missile pods, and seismic ground stomps.

### 🔬 Enhanced Combat Realism & Physics
- **3D Brass Shell Casing Physics**: Realistic brass artillery casings eject dynamically with physical velocity, gravity, ground restitution bounces, random spin, and metallic clink audio.
- **Persistent Scorch Impact Craters**: Heavy cannon and missile impacts leave scorched blast craters and charred rings across the dirt roads, grass, and riverbanks.
- **Chassis Recoil & Suspension Physics**: Firing heavy ordnance produces visible chassis kickback and suspension pitch/roll.
- **Synthetic Tactical Audio**: Custom procedural Web Audio synthesizers for hydraulic transformation servos, sub-bass seismic footstep punches, rocket thruster ignition hiss, and metallic brass pings.

### 🎮 High-Precision Tank Combat
- **Articulated 3D Armor**: Fully modeled tank hulls with dual caterpillar track assemblies, cylindrical road wheels, independent rotating turrets, dynamic cannon recoil, and forward combat spotlights.
- **Spawn Energy Shield**: 8-second holographic cyan invulnerability shield on deployment (`🛡️ SHIELD: 8s`) with energetic particle shells.
- **Permanent Battle Wrecks**: Destroyed tanks never simply vanish — they remain on the battlefield as smoking, charred armored wrecks with persistent fire and smoke particle emitters.
- **Flanking AI & Laser Sight**: Enemy scout tanks flank the player, communicate tactical formations, and project bright crimson targeting laser beams to telegraph shots.
- **Colossal Titan MK-IV Boss Mech**: Final wave encounter featuring a massive obsidian siege mech, rotating command superstructure, glowing crimson spotlight eye, enrage state, and triple-spread mortar barrage.

### 🌲 Expansive Natural Battlefield & River Network
- **Massive 6x Map Radius (540x540)**: Expansive mountain valley amphitheater surrounded by forested perimeter ridges and natural rolling terrain.
- **Winding Flowing River**: Dynamic translucent river carving through the battlefield with animated water shaders, pebble banks, and shallow ford crossings.
- **3 Strategic Military Bridges**: North Rapids Bridge, Central Grand Span, and Delta Outpost Bridge with heavy timber decks and log railings for tactical bridgehead defenses.
- **Hundreds of Instanced Trees & Foliage**: 280+ evergreen pine firs, 180+ broadleaf oak trees, and 260+ shrubs rendered via Three.js `InstancedMesh` for locked 60 FPS performance.
- **Natural Granite Rock Boulders**: 140+ low-poly stone boulders scattered across ridges and clearings providing physical bullet cover.
- **Tactical Outposts & Watchtowers**: 4 wooden observation watchtowers with military spotlights, sandbag bunkers, and supply camps.
- **Topographic Minimap Radar**: High-contrast tactical radar displaying the winding river ribbon, bridge crossings, and connecting dirt road paths in real time.

### 💀 Aggressive Phonk Combat Jukebox
- **Original Phonk Soundtrack**: Built-in Web Audio Jukebox with five original battle tracks:
  1. 🔥 **Iron Thunder**
  2. 💀 **Midnight Treads**
  3. 🩸 **Redline**
  4. ⚡ **Chrome Storm**
  5. 🚀 **Last Stand**
- **Dancing Equalizer Visualizer**: Real-time multi-band audio frequency analyzer driving animated dancing equalizer bars directly in the tactical HUD.
- **Interactive Controls**: Dropdown track selector, `⏭ NEXT` track button (`[N]`), `🎶 PLAY/PAUSE` toggle (`[P]`), and mute options.
- **Procedural 808 Phonk Synthesizer**: Every track is generated live, with distorted 808 sub-bass slides, Roland 808 square-wave cowbells, and snappy phonk hi-hats in real-time.
- **Combat Announcer**: High-adrenaline battle callouts on streaks, kills, and boss alerts (*"TARGET DEMOLISHED!"*, *"OBLITERATED!"*, *"NITRO OVERDRIVE!"*, *"WARNING: TITAN MK-IV BOSS DETECTED!"*).

### ⚡ Performance & Optimization
- **Locked 60 FPS**: Geometry instancing, memory-conscious particle pooling, optimized shadow camera frustums, and Draco mesh compression.
- **Dynamic Camera**: Toggle seamlessly between elevated tactical isometric view and close behind-the-hull action chase camera (`[C]`).
- **Interactive Battlefield**: Explosive fuel barrels, destructible concrete fences, heavy metal crates, and tactical field drops (Hull Repair kits, Dhoom Boost canisters, Gear tech points).
- **Mobile Twin Joysticks**: Full mobile touch support with on-screen virtual joysticks for simultaneous steering and independent turret raycast aiming.

---

## 🕹️ Controls

| Control | Action |
|:---|:---|
| <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> / Arrow Keys | Drive & Steer Tank Chassis / Mech Walker |
| <kbd>Mouse Move</kbd> | Aim Turret & Cannon / Mech Aim (3D Ground Raycast) |
| <kbd>Left Click</kbd> / <kbd>Space</kbd> | Fire Main Cannon (Tank) / Dual Rapid Plasma Busters (Mech) |
| <kbd>Right Click</kbd> | Fire Homing Micro-Missile Salvo (Mech Mode) |
| <kbd>T</kbd> / Click HUD Button | **Transform Mode (Tank ⇄ Bipedal Mech Warrior)** |
| <kbd>Shift</kbd> | Nitro Drift Boost (Tank) / Micro-Missile Salvo (Mech) |
| <kbd>R</kbd> | Quick Repair / Redeploy Tank |
| <kbd>N</kbd> | Next Aggressive Phonk Track |
| <kbd>P</kbd> | Play / Pause Music |
| <kbd>M</kbd> | Toggle SFX Sound |
| <kbd>C</kbd> | Toggle Camera Mode (Isometric / Action Chase) |
| <kbd>F</kbd> | Toggle Fullscreen Mode |

*On touch devices, dual on-screen virtual joysticks appear automatically for twin-stick arcade steering and aiming.*

---

## 🛠️ Tech Stack & Architecture

- **Renderer**: [Three.js](https://threejs.org/) (r187) with WebGLRenderer, ACES Filmic Tone Mapping, and PCF Soft Shadow Maps.
- **Asset Pipeline**: GLTF / GLB with Draco geometry compression, Basis / KTX2 texture transcoding, and PNG fallback atlases.
- **Audio Engine**: Web Audio API with `AudioContext`, real-time `AnalyserNode`, and procedural oscillator synthesis.
- **Build Tool**: [Vite](https://vitejs.dev/) 8.3 with ES modules and optimized production bundling.
- **Deployment**: [Vercel](https://vercel.com) Edge CDN.

### Project Structure
```text
better-tanks/
├── public/
│   ├── assets/
│   │   ├── audio/        # Combat SFX (cannon, boost, explosions, engine)
│   │   ├── models/       # 3D GLTF models (player, fodder, boss, arena props)
│   │   └── textures/     # Texture atlas & ground lightmaps
│   ├── basis/            # Basis Universal transcoder WASM
│   └── draco/            # Google Draco decoder WASM
├── src/
│   ├── audio/
│   │   └── BollywoodMusic.js   # Music synthesizer, EQ analyzer, dialogue engine
│   ├── core/
│   │   ├── Engine.js           # Three.js renderer, lighting, follow camera
│   │   └── Input.js            # WASD keyboard, mouse raycast, touch joysticks
│   ├── entities/
│   │   ├── PlayerTank.js       # Player chassis, dual tracks, shield, recoil
│   │   ├── FodderTank.js       # Flanking AI scout tanks with laser sights
│   │   ├── BossTank.js         # Titan MK-IV siege boss mech
│   │   ├── Bullet.js           # Bullet physics, trail particles, collision
│   │   ├── Prop.js             # Explosive barrels, concrete fences
│   │   └── Collectible.js      # Tools repair, fuel boost, gear collectibles
│   ├── managers/
│   │   ├── AssetManager.js     # Draco/KTX2 loader, collider filtering
│   │   └── SoundManager.js     # Spatial 3D sound effects attenuator
│   ├── ui/
│   │   └── HUD.js              # Cyber-military tactical HUD, minimap, jukebox
│   ├── world/
│   │   ├── Arena.js            # Ground terrain, military grid, boundary rings
│   │   └── Particles.js        # GPU smoke, sparks, fire & explosion VFX
│   ├── main.js                 # Wave combat loop & game director
│   └── style.css               # HUD styling, responsive glassmorphism UI
├── index.html
├── package.json
└── vite.config.js
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- `npm` or `pnpm` or `yarn`

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/shubhransh-gupta/battle-tanks.git
   cd battle-tanks
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Launch the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```

### Production Build
To create an optimized production build:
```bash
npm run build
npm run preview
```

---

## 🚢 Direct Deployment to Vercel

Deploying **Better Tanks** to Vercel takes seconds with the [Vercel CLI](https://vercel.com/cli):

```bash
# Login to your Vercel account
vercel login

# Deploy directly to production
vercel --prod --yes
```

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!
Feel free to check the [issues page](https://github.com/shubhransh-gupta/better-tanks/issues) if you want to contribute.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the **MIT License**. See [LICENSE](LICENSE) for more information.

---

<p align="center">
  Crafted with ❤️ and 💥 <b>DHAMAKA</b> by <a href="https://github.com/shubhransh-gupta">Shubhransh Gupta</a>
</p>
