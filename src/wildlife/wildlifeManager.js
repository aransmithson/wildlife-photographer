import * as THREE from 'three';
import {
  getTerrainHeight,
  getClearingFactor,
  getGroveType,
  getStreamBlend,
  getStreamBankFactor,
  getStreamSignedDist,
  getStreamCenterZ,
  getStreamWaterY,
  getPathBlend,
  getHabitatAt,
} from '../world/terrain.js';
import { SPECIES_CATALOG, SPECIES_BY_ID, isSpeciesActiveNow } from './speciesCatalog.js';
import { createAnimalRig } from './animalMeshes.js';

// ---------------------------------------------------------------------------
// Habitat- & Schedule-Aware Woodland Wildlife Manager with Stealth AI
// ---------------------------------------------------------------------------
export class WildlifeManager {
  constructor(scene, world, onStartle) {
    this.scene = scene;
    this.world = world;
    this.onStartle = onStartle;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.animals = [];
    this.currentTimeWindow = 'midday';
    this.windDir = new THREE.Vector2(0.8, 0.6).normalize(); // direction wind blows TOWARD
    this.windAngle = Math.atan2(this.windDir.x, this.windDir.y);

    this._initPopulation();
  }

  _initPopulation() {
    let uid = 1;
    for (const species of SPECIES_CATALOG) {
      for (let i = 0; i < species.population; i++) {
        const rig = createAnimalRig(species.id);
        const scale = 0.94 + Math.random() * 0.14;
        rig.root.scale.setScalar(scale);
        rig.root.visible = false;
        this.group.add(rig.root);

        this.animals.push({
          uid: uid++,
          species,
          rig,
          scale,
          active: false,
          x: 0,
          y: 0,
          z: 0,
          yaw: Math.random() * Math.PI * 2,
          state: 'idle', // 'idle' | 'wander' | 'alert' | 'flee' | 'fly' | 'fleeToTree' | 'climbTree' | 'perched' | 'climbDown' | 'curled'
          behavior: 'foraging',
          alertness: 0, // 0..1 smooth buildup before spooking!
          stateTimer: 2 + Math.random() * 4,
          animPhase: Math.random() * Math.PI * 2,
          dirX: 0,
          dirZ: 1,
          currentSpeed: 0,
          flightAlt: 0,
          flightVelY: 0,
          startleCooldown: 0,
          targetTree: null,
          perchPos: null,
          climbHeight: 0,
          climbTargetHeight: 5.8,
          climbAngle: 0,
          climbSpiralDir: 1,
          streamBand: 0,
          streamDir: Math.random() > 0.5 ? 1 : -1,
        });
      }
    }
  }

  /**
   * Finds an authentic world position matching the species' preferred habitat
   */
  _findHabitatSpawn(species, px, pz, fwdX, fwdZ, minDist = 17, maxDist = 66) {
    // 1. Owls prefer loaded Ruins / Hollow Oak perches!
    if (species.movementType === 'rooster') {
      const landmarks = this.world.getLoadedLandmarks();
      const perches = landmarks.filter(
        (l) => l.perch && Math.hypot(l.perch.x - px, l.perch.z - pz) > 12 && Math.hypot(l.perch.x - px, l.perch.z - pz) < 68
      );
      if (perches.length > 0) {
        const pick = perches[Math.floor(Math.random() * perches.length)];
        return { x: pick.perch.x, y: pick.perch.y, z: pick.perch.z, perchPos: { ...pick.perch }, habitat: 'ruins' };
      }
      // Fallback: perch on an oak trunk/bough
      const ang = Math.atan2(fwdX, fwdZ) + (Math.random() - 0.5) * Math.PI * 1.4;
      const d = 22 + Math.random() * 28;
      const tree = this.world.findNearestTree(px + Math.sin(ang) * d, pz + Math.cos(ang) * d, px, pz, { minRadius: 0.25 });
      if (tree) {
        const py = tree.y + Math.min(tree.height * 0.52, 4.4);
        const sideAng = Math.atan2(px - tree.x, pz - tree.z);
        const ox = tree.x + Math.sin(sideAng) * (tree.rBot + 0.35);
        const oz = tree.z + Math.cos(sideAng) * (tree.rBot + 0.35);
        return { x: ox, y: py, z: oz, perchPos: { x: ox, y: py, z: oz }, habitat: 'oakForest' };
      }
    }

    // 2. Stream Swimmers & Waders (Otter, Grey Heron)
    if (species.movementType === 'swimmer' || species.movementType === 'wader') {
      const nearestStream = getStreamSignedDist(px, pz);
      const band = nearestStream.band;
      for (let attempt = 0; attempt < 24; attempt++) {
        const sx = px + (Math.random() - 0.5) * 95;
        const sz = getStreamCenterZ(sx, band) + (Math.random() - 0.5) * 1.6;
        const d = Math.hypot(sx - px, sz - pz);
        if (d < 15 || d > 72) continue;
        const wy = species.movementType === 'swimmer' ? getStreamWaterY(sx, sz) - 0.04 : getStreamWaterY(sx, sz) - 0.16;
        return { x: sx, y: wy, z: sz, streamBand: band, habitat: 'stream' };
      }
    }

    // 3. Stream Bank Specialists (Kingfisher, Fire Salamander)
    if (species.habitats.includes('streamBank') && species.habitats.length === 1) {
      const nearestStream = getStreamSignedDist(px, pz);
      const band = nearestStream.band;
      for (let attempt = 0; attempt < 24; attempt++) {
        const sx = px + (Math.random() - 0.5) * 90;
        const side = Math.random() > 0.5 ? 1 : -1;
        const sz = getStreamCenterZ(sx, band) + side * (2.2 + Math.random() * 2.0);
        const d = Math.hypot(sx - px, sz - pz);
        if (d < 13 || d > 70) continue;
        const sy = getTerrainHeight(sx, sz) + (species.id === 'kingfisher' ? 0.25 : 0.02);
        return { x: sx, y: sy, z: sz, streamBand: band, habitat: 'streamBank' };
      }
    }

    // 4. General habitat-scored sampling across woodland (clearings, birch groves, oak forest, trails, ruins)
    let best = null;
    let bestScore = -Infinity;
    const baseFwdAng = Math.atan2(fwdX, fwdZ);

    for (let attempt = 0; attempt < 28; attempt++) {
      const spread = attempt < 18 ? Math.PI * 1.15 : Math.PI * 2;
      const ang = baseFwdAng + (Math.random() - 0.5) * spread;
      const dist = minDist + Math.random() * (maxDist - minDist);
      const tx = px + Math.sin(ang) * dist;
      const tz = pz + Math.cos(ang) * dist;

      // Keep dry-land animals out of deep stream water
      if (getStreamBlend(tx, tz) > 0.22) continue;

      const nl = this.world.getNearestLandmark(tx, tz);
      const hab = getHabitatAt(tx, tz, nl);
      let score = species.habitats.includes(hab) ? 5.0 : 0.0;

      if (species.habitats.includes('clearing')) score += getClearingFactor(tx, tz) * 3.0;
      if (species.habitats.includes('birchGrove')) score += Math.max(0, getGroveType(tx, tz) - 0.45) * 3.5;
      if (species.habitats.includes('oakForest')) score += Math.max(0, 0.55 - getGroveType(tx, tz)) * 3.0;
      if (species.habitats.includes('streamBank')) score += getStreamBankFactor(tx, tz) * 4.5;
      if (species.habitats.includes('trail')) score += getPathBlend(tx, tz) * 3.2;

      // Prefer moderate viewing distance (20..44m)
      score -= Math.abs(dist - 30) * 0.04;

      if (score > bestScore) {
        bestScore = score;
        best = { x: tx, y: getTerrainHeight(tx, tz), z: tz, habitat: hab };
      }
    }

    if (!best) {
      const ang = baseFwdAng + (Math.random() - 0.5) * 1.8;
      const dist = 24 + Math.random() * 20;
      const tx = px + Math.sin(ang) * dist;
      const tz = pz + Math.cos(ang) * dist;
      return { x: tx, y: getTerrainHeight(tx, tz), z: tz, habitat: 'oakForest' };
    }
    return best;
  }

  _activateAnimal(a, px, pz, fwdX, fwdZ, minDist = 17, maxDist = 62) {
    const spot = this._findHabitatSpawn(a.species, px, pz, fwdX, fwdZ, minDist, maxDist);
    a.active = true;
    a.x = spot.x;
    a.y = spot.y;
    a.z = spot.z;
    a.perchPos = spot.perchPos || null;
    a.streamBand = spot.streamBand ?? getStreamSignedDist(spot.x, spot.z).band;
    a.yaw = Math.random() * Math.PI * 2;
    a.state = a.species.movementType === 'rooster' ? 'perched' : 'idle';
    a.alertness = 0;
    a.stateTimer = 2.0 + Math.random() * 4.5;
    a.flightAlt = 0;
    a.flightVelY = 0;
    a.targetTree = null;
    a.climbHeight = 0;
    a.currentSpeed = 0;
    a.rig.bodyPivot.rotation.set(0, 0, 0);
    a.rig.root.position.set(a.x, a.y, a.z);
    a.rig.root.rotation.y = a.yaw;
    a.rig.root.visible = true;
  }

  /**
   * Populate active wildlife right after world spawn or time-of-day jump
   */
  syncScheduleImmediate(playerPos, fwdDir, timeWindow, rainWetness = 0) {
    this.currentTimeWindow = timeWindow;
    for (const a of this.animals) {
      const shouldBeActive = isSpeciesActiveNow(a.species, timeWindow, rainWetness);
      if (shouldBeActive) {
        if (!a.active || Math.hypot(a.x - playerPos.x, a.z - playerPos.z) > 76) {
          this._activateAnimal(a, playerPos.x, playerPos.z, fwdDir.x, fwdDir.z, 16, 54);
        }
      } else {
        a.active = false;
        a.rig.root.visible = false;
      }
    }
  }

  /**
   * Called when player fires the camera shutter!
   * Mechanical click or Night Flash can startle nearby wildlife.
   */
  notifyShutterEvent(playerPos, { silent = false, flash = false } = {}) {
    if (silent && !flash) return;
    const noiseRange = flash ? 22.0 : 12.5;
    for (const a of this.animals) {
      if (!a.active) continue;
      const dist = Math.hypot(a.x - playerPos.x, a.z - playerPos.z);
      if (dist > noiseRange) continue;
      const impact = (1 - dist / noiseRange) * (flash ? 1.15 : 0.72) * a.species.noiseSensitivity;
      a.alertness = Math.min(1.0, a.alertness + impact);
      if (a.alertness >= 0.92 && a.state !== 'flee' && a.state !== 'fly') {
        this._triggerEscape(a, playerPos.x, playerPos.z, dist);
      } else if (a.alertness >= 0.4 && a.state !== 'flee' && a.state !== 'fly') {
        a.state = 'alert';
        a.stateTimer = 2.0;
      }
    }
  }

  _triggerEscape(a, px, pz, dist) {
    const dx = a.x - px;
    const dz = a.z - pz;
    const inv = dist > 0.01 ? 1 / dist : 1;
    const awayAng = Math.atan2(dx * inv, dz * inv) + (Math.random() - 0.5) * 0.5;
    a.dirX = Math.sin(awayAng);
    a.dirZ = Math.cos(awayAng);

    if (a.species.movementType === 'curler') {
      // Hedgehog curls into a defensive spiny ball!
      a.state = 'curled';
      a.behavior = 'curled';
      a.stateTimer = 6.5 + Math.random() * 3.5;
      return;
    }

    if (
      a.species.movementType === 'flier' ||
      a.species.movementType === 'streamPercher' ||
      a.species.movementType === 'wader' ||
      a.species.movementType === 'rooster'
    ) {
      a.state = 'fly';
      a.behavior = 'inFlight';
      a.stateTimer = 4.6 + Math.random() * 2.4;
      a.flightVelY = 3.0 + Math.random() * 1.4;
      a.perchPos = null;
    } else if (a.species.movementType === 'climber') {
      const tree = this.world.findNearestTree(a.x, a.z, px, pz);
      if (tree) {
        a.targetTree = tree;
        a.state = 'fleeToTree';
        a.behavior = 'climbing';
        a.stateTimer = 6.0;
        a.climbHeight = 0;
        a.climbTargetHeight = Math.min(tree.height * 0.72, 5.8 + Math.random() * 2.6);
        a.climbSpiralDir = Math.random() > 0.5 ? 1 : -1;
      } else {
        a.state = 'flee';
        a.behavior = 'fleeing';
        a.stateTimer = 3.8 + Math.random() * 2.0;
      }
    } else {
      a.state = 'flee';
      a.behavior = 'fleeing';
      a.stateTimer = 4.2 + Math.random() * 2.5;
    }

    if (a.startleCooldown <= 0 && this.onStartle) {
      a.startleCooldown = 5.5;
      this.onStartle(a.species.id, dist);
    }
  }

  /**
   * Computes player's instantaneous stealth/visibility & returns active alertness summary for HUD
   */
  update(dt, elapsed, playerPos, fwdDir, { posture, playerSpeed, isSprinting, timeWindow, rainWetness, isPlaying }) {
    this.currentTimeWindow = timeWindow;

    // Gentle slowly shifting woodland breeze direction
    this.windAngle += Math.sin(elapsed * 0.045) * dt * 0.035;
    this.windDir.set(Math.sin(this.windAngle), Math.cos(this.windAngle));

    const px = playerPos.x;
    const pz = playerPos.z;
    const fernCover = this.world.getFernCoverFactor(px, pz);

    // Posture & speed detection multipliers
    const postureVis = posture === 'prone' ? 0.34 : posture === 'crouch' ? 0.58 : 1.0;
    const coverMult = posture === 'stand' ? 1.0 - fernCover * 0.12 : 1.0 - fernCover * 0.48;
    const speedNoise = isSprinting ? 1.75 : playerSpeed > 0.25 ? 1.0 + playerSpeed * 0.14 : 0.72;
    const playerNoiseLevel = THREE.MathUtils.clamp((speedNoise * postureVis - 0.22) / 1.4, 0.05, 1.0);

    let maxAlertness = 0;
    let alertSpeciesName = null;
    let nearestActiveDist = Infinity;

    for (const a of this.animals) {
      const shouldBeActive = isSpeciesActiveNow(a.species, timeWindow, rainWetness);

      if (!a.active) {
        if (shouldBeActive && Math.random() < dt * 0.45) {
          this._activateAnimal(a, px, pz, fwdDir.x, fwdDir.z, 24, 62);
        }
        continue;
      }

      if (a.startleCooldown > 0) a.startleCooldown -= dt;

      const dx = a.x - px;
      const dz = a.z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist < nearestActiveDist) nearestActiveDist = dist;

      // Recycle far-off wildlife or retire out-of-schedule animals once distant
      if (dist > 82) {
        if (shouldBeActive) {
          this._activateAnimal(a, px, pz, fwdDir.x, fwdDir.z, 34, 66);
        } else {
          a.active = false;
          a.rig.root.visible = false;
        }
        continue;
      }

      // Wind scent alignment: > 0 means wind carries player's scent TOWARD animal (upwind of animal!)
      const invD = dist > 0.01 ? 1 / dist : 1;
      const toAnimalX = dx * invD;
      const toAnimalZ = dz * invD;
      const scentAlign = Math.max(0, toAnimalX * this.windDir.x + toAnimalZ * this.windDir.y);
      const scentMult = 1.0 + scentAlign * 0.42 * a.species.scentSensitivity;

      const effectiveSpookR = a.species.spookDist * postureVis * coverMult * speedNoise * scentMult;
      const effectiveAlertR = a.species.alertDist * postureVis * coverMult * speedNoise * scentMult;

      const isEscaping =
        a.state === 'flee' ||
        a.state === 'fly' ||
        a.state === 'fleeToTree' ||
        a.state === 'climbTree' ||
        a.state === 'curled';

      // Smooth alertness accumulation / decay so careful stalking gives clear visual warnings!
      if (isPlaying && !isEscaping) {
        if (dist < effectiveSpookR) {
          const proximityRate = (1 - dist / Math.max(0.5, effectiveSpookR)) * 2.1 + 0.55;
          a.alertness = Math.min(1, a.alertness + dt * proximityRate * (isSprinting ? 2.6 : 1.0));
        } else if (dist < effectiveAlertR) {
          const t = 1 - (dist - effectiveSpookR) / Math.max(1, effectiveAlertR - effectiveSpookR);
          const targetAlert = THREE.MathUtils.clamp(t * 0.72, 0.15, 0.78);
          if (a.alertness < targetAlert) {
            a.alertness = Math.min(targetAlert, a.alertness + dt * 0.55);
          } else {
            a.alertness = Math.max(targetAlert, a.alertness - dt * 0.25);
          }
        } else {
          a.alertness = Math.max(0, a.alertness - dt * 0.35);
        }

        if (a.alertness >= 0.96) {
          this._triggerEscape(a, px, pz, dist);
        } else if (a.alertness >= 0.36 && a.state !== 'perched' && a.state !== 'climbDown') {
          a.state = 'alert';
          a.behavior = 'alert';
          a.stateTimer = Math.max(a.stateTimer, 0.8);
        }
      } else if (!isPlaying) {
        a.alertness = Math.max(0, a.alertness - dt * 0.5);
      }

      if (dist < 32 && a.alertness > maxAlertness) {
        maxAlertness = a.alertness;
        alertSpeciesName = a.species.name;
      }

      // Squirrel dedicated tree-climb escape
      if (
        a.species.movementType === 'climber' &&
        (a.state === 'fleeToTree' || a.state === 'climbTree' || a.state === 'perched' || a.state === 'climbDown')
      ) {
        this._updateSquirrelTreeEscape(a, dt, elapsed, px, pz, effectiveSpookR);
        continue;
      }

      // Owl roosting behavior (stays perched & swivels head unless spooked into flight)
      if (a.species.movementType === 'rooster' && a.state === 'perched' && a.perchPos) {
        a.x = a.perchPos.x;
        a.y = a.perchPos.y;
        a.z = a.perchPos.z;
        a.currentSpeed = 0;
        a.behavior = 'perched';
        const targetHeadYaw =
          a.alertness > 0.25
            ? Math.atan2(px - a.x, pz - a.z) - a.yaw
            : Math.sin(elapsed * 0.55 + a.animPhase) * 1.15;
        let hDiff = targetHeadYaw;
        while (hDiff > Math.PI) hDiff -= Math.PI * 2;
        while (hDiff < -Math.PI) hDiff += Math.PI * 2;
        hDiff = THREE.MathUtils.clamp(hDiff, -2.2, 2.2);
        a.rig.headPivot.rotation.y = THREE.MathUtils.lerp(a.rig.headPivot.rotation.y, hDiff, dt * 4.5);
        a.rig.wings[0].rotation.z = THREE.MathUtils.lerp(a.rig.wings[0].rotation.z, 1.35, dt * 6);
        a.rig.wings[1].rotation.z = THREE.MathUtils.lerp(a.rig.wings[1].rotation.z, -1.35, dt * 6);
        a.rig.root.position.set(a.x, a.y, a.z);
        a.rig.root.rotation.y = a.yaw;
        continue;
      }

      // Curled hedgehog behavior
      if (a.state === 'curled') {
        a.currentSpeed = 0;
        a.behavior = 'curled';
        a.rig.headPivot.position.z = THREE.MathUtils.lerp(a.rig.headPivot.position.z, 0.04, dt * 7);
        a.rig.bodyPivot.scale.setScalar(THREE.MathUtils.lerp(a.rig.bodyPivot.scale.x, 0.92, dt * 6));
        a.stateTimer -= dt;
        if (a.stateTimer <= 0 && dist > effectiveSpookR * 1.35) {
          a.state = 'idle';
          a.alertness = 0.2;
          a.stateTimer = 2.5;
        }
        a.rig.root.position.set(a.x, a.y, a.z);
        continue;
      } else if (a.species.movementType === 'curler') {
        a.rig.headPivot.position.z = THREE.MathUtils.lerp(a.rig.headPivot.position.z, 0.14, dt * 5);
        a.rig.bodyPivot.scale.setScalar(THREE.MathUtils.lerp(a.rig.bodyPivot.scale.x, 1.0, dt * 5));
      }

      // State transitions
      a.stateTimer -= dt;
      if (a.stateTimer <= 0) {
        if (a.state === 'flee') {
          if (dist < effectiveSpookR * 1.3) {
            a.stateTimer = 1.8;
          } else {
            a.state = 'idle';
            a.alertness = 0.2;
            a.stateTimer = 2.5 + Math.random() * 4.0;
          }
        } else if (a.state === 'fly') {
          if (a.flightAlt <= 0.06) {
            a.flightAlt = 0;
            a.state = 'idle';
            a.alertness = 0.15;
            a.stateTimer = 2.5 + Math.random() * 3.5;
          }
        } else if (a.state === 'idle' || a.state === 'alert') {
          if (a.species.movementType === 'streamPercher' || a.species.movementType === 'wader') {
            a.state = Math.random() < 0.7 ? 'idle' : 'wander';
            a.stateTimer = 3.0 + Math.random() * 4.5;
          } else {
            a.state = 'wander';
            a.stateTimer = 3.0 + Math.random() * 4.5;
          }
          const randAng = a.yaw + (Math.random() - 0.5) * 1.8;
          a.dirX = Math.sin(randAng);
          a.dirZ = Math.cos(randAng);
        } else {
          a.state = 'idle';
          a.stateTimer = 2.6 + Math.random() * 5.0;
        }
      }

      // Compute velocity & habitat-hugging steering
      let speed = 0;
      let targetYaw = a.yaw;

      if (a.state === 'flee') {
        speed = a.species.fleeSpeed;
        a.behavior = 'fleeing';
        if (dist < effectiveSpookR * 1.2 && dist > 0.01) {
          a.dirX = THREE.MathUtils.lerp(a.dirX, toAnimalX, dt * 2.5);
          a.dirZ = THREE.MathUtils.lerp(a.dirZ, toAnimalZ, dt * 2.5);
          const l = Math.hypot(a.dirX, a.dirZ) || 1;
          a.dirX /= l;
          a.dirZ /= l;
        }
        targetYaw = Math.atan2(a.dirX, a.dirZ);
      } else if (a.state === 'fly') {
        speed = a.species.fleeSpeed;
        a.behavior = 'inFlight';
        const bank = Math.sin(elapsed * 0.9 + a.animPhase) * 0.35 * dt;
        const curAng = Math.atan2(a.dirX, a.dirZ) + bank;
        a.dirX = Math.sin(curAng);
        a.dirZ = Math.cos(curAng);
        targetYaw = curAng;
        if (a.stateTimer > 1.2) {
          a.flightAlt = Math.min(8.0, a.flightAlt + a.flightVelY * dt);
          a.flightVelY = Math.max(0.4, a.flightVelY - dt * 0.7);
        } else {
          a.flightAlt = Math.max(0, a.flightAlt - dt * 3.2);
        }
      } else if (a.state === 'wander') {
        speed = a.species.walkSpeed;
        if (a.species.movementType === 'swimmer') {
          // Otter glides smoothly along the meandering stream centerline!
          const nextX = a.x + a.streamDir * speed * dt;
          const cz = getStreamCenterZ(nextX, a.streamBand);
          const dzStream = cz - a.z;
          const stepLen = Math.hypot(a.streamDir * speed * dt, dzStream) || 1;
          a.dirX = (a.streamDir * speed * dt) / stepLen;
          a.dirZ = dzStream / stepLen;
          a.behavior = 'swimming';
        } else if (a.species.movementType === 'wader') {
          // Heron steps delicately along shallow water
          const nextX = a.x + a.streamDir * speed * dt;
          const cz = getStreamCenterZ(nextX, a.streamBand) + Math.sin(elapsed * 0.3) * 0.6;
          const dzStream = cz - a.z;
          const stepLen = Math.hypot(a.streamDir * speed * dt, dzStream) || 1;
          a.dirX = (a.streamDir * speed * dt) / stepLen;
          a.dirZ = dzStream / stepLen;
          a.behavior = 'wading';
        } else if (a.species.movementType === 'streamPercher') {
          // Kingfisher hops along the mossy stream bank
          const nextX = a.x + a.streamDir * speed * dt;
          const cz = getStreamCenterZ(nextX, a.streamBand) + 2.6;
          const dzStream = cz - a.z;
          const stepLen = Math.hypot(a.streamDir * speed * dt, dzStream) || 1;
          a.dirX = (a.streamDir * speed * dt) / stepLen;
          a.dirZ = dzStream / stepLen;
          a.behavior = 'perched';
        } else {
          // Dry-land animals gently steer away from deep water
          const probeX = a.x + a.dirX * 2.2;
          const probeZ = a.z + a.dirZ * 2.2;
          if (getStreamBlend(probeX, probeZ) > 0.3) {
            const turn = a.yaw + Math.PI * 0.65;
            a.dirX = Math.sin(turn);
            a.dirZ = Math.cos(turn);
          }
          a.behavior = 'roaming';
        }
        targetYaw = Math.atan2(a.dirX, a.dirZ);
      } else if (a.state === 'alert') {
        targetYaw = Math.atan2(-dx, -dz);
        a.behavior = 'alert';
      } else {
        // Idle natural behaviors!
        if (a.species.id === 'stag' || a.species.id === 'doe') {
          a.behavior = getStreamBankFactor(a.x, a.z) > 0.25 ? 'drinking' : 'grazing';
        } else if (a.species.movementType === 'wader') {
          a.behavior = 'wading';
        } else if (a.species.movementType === 'swimmer') {
          a.behavior = 'swimming';
        } else if (a.species.movementType === 'streamPercher') {
          a.behavior = 'perched';
        } else {
          a.behavior = 'foraging';
        }
      }

      a.currentSpeed = speed;

      let diff = targetYaw - a.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      a.yaw += diff * Math.min(1, dt * (a.state === 'flee' || a.state === 'fly' ? 10 : 4.2));

      a.x += a.dirX * speed * dt;
      a.z += a.dirZ * speed * dt;

      if (a.species.movementType === 'swimmer' && a.flightAlt <= 0.01) {
        a.y = getStreamWaterY(a.x, a.z) - 0.04 + Math.sin(elapsed * 3.8 + a.animPhase) * 0.025;
      } else if (a.species.movementType === 'wader' && a.flightAlt <= 0.01) {
        a.y = getStreamWaterY(a.x, a.z) - 0.16;
      } else {
        a.y = getTerrainHeight(a.x, a.z) + a.flightAlt + (a.species.id === 'kingfisher' && a.flightAlt <= 0.01 ? 0.18 : 0);
      }

      this._animateAnimal(a, dt, elapsed, speed);

      a.rig.root.position.set(a.x, a.y, a.z);
      a.rig.root.rotation.y = a.yaw;
    }

    return {
      fernCover,
      noiseLevel: playerNoiseLevel,
      windAngle: this.windAngle,
      maxAlertness,
      alertSpeciesName,
      nearestActiveDist,
    };
  }

  _animateAnimal(a, dt, elapsed, speed) {
    const { rig, species } = a;
    const id = species.id;

    if (id === 'stag' || id === 'doe' || id === 'fox' || id === 'badger') {
      const strideFreq = a.state === 'flee' ? 13.5 : speed > 0.1 ? 6.4 : 0;
      if (strideFreq > 0) a.animPhase += dt * strideFreq;

      const swing = a.state === 'flee' ? 0.68 : speed > 0.1 ? 0.34 : 0;
      if (rig.legs) {
        rig.legs[0].rotation.x = Math.sin(a.animPhase) * swing;
        rig.legs[1].rotation.x = Math.sin(a.animPhase + Math.PI) * swing;
        rig.legs[2].rotation.x = Math.sin(a.animPhase + Math.PI) * swing;
        rig.legs[3].rotation.x = Math.sin(a.animPhase) * swing;
      }

      if ((id === 'stag' || id === 'doe') && rig.lowerLegs) {
        const flex = a.state === 'flee' ? 0.72 : speed > 0.1 ? 0.28 : 0;
        rig.lowerLegs[0].rotation.x = Math.max(0, -Math.cos(a.animPhase)) * flex;
        rig.lowerLegs[1].rotation.x = Math.max(0, -Math.cos(a.animPhase + Math.PI)) * flex;
        rig.lowerLegs[2].rotation.x = -Math.max(0, Math.cos(a.animPhase + Math.PI)) * flex * 0.65;
        rig.lowerLegs[3].rotation.x = -Math.max(0, Math.cos(a.animPhase)) * flex * 0.65;
        if (rig.ears) {
          const ea = a.state === 'alert' ? 0.24 : 0;
          const flick = Math.sin(elapsed * 3.2 + a.animPhase) * 0.08;
          rig.ears[0].rotation.y = -0.28 - ea + flick;
          rig.ears[1].rotation.y = 0.28 + ea - flick * 0.7;
        }
        const targetNeckX =
          a.state === 'idle' ? 0.78 + Math.sin(elapsed * 2.1 + a.animPhase) * 0.08 : a.state === 'alert' ? -0.14 : 0.08;
        rig.neckPivot.rotation.x = THREE.MathUtils.lerp(rig.neckPivot.rotation.x, targetNeckX, dt * 5.5);
        rig.tailPivot.rotation.x = THREE.MathUtils.lerp(rig.tailPivot.rotation.x, a.state === 'flee' ? 1.2 : 0.0, dt * 8);
      } else if (rig.neckPivot) {
        rig.neckPivot.rotation.x = THREE.MathUtils.lerp(rig.neckPivot.rotation.x, a.state === 'idle' ? 0.3 : 0.0, dt * 6);
        if (rig.tailPivot) rig.tailPivot.rotation.y = Math.sin(elapsed * 4.5 + a.animPhase) * 0.25;
      } else if (rig.headPivot) {
        rig.headPivot.rotation.x = a.state === 'idle' ? 0.22 + Math.sin(elapsed * 3.5 + a.animPhase) * 0.1 : -0.05;
      }
    } else if (id === 'rabbit') {
      if (speed > 0.1) {
        a.animPhase += dt * (a.state === 'flee' ? 14.5 : 8.2);
        const hop = Math.abs(Math.sin(a.animPhase));
        rig.bodyPivot.position.y = 0.16 + hop * (a.state === 'flee' ? 0.3 : 0.13);
        rig.bodyPivot.rotation.x = (0.5 - hop) * 0.36;
      } else {
        rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, 0.16, dt * 10);
        rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, a.state === 'alert' ? -0.25 : 0, dt * 8);
      }
      const et = Math.sin(elapsed * 5.0 + a.animPhase) * 0.12;
      rig.ears[0].rotation.x = -0.22 + et;
      rig.ears[1].rotation.x = -0.22 - et * 0.7;
    } else if (id === 'squirrel') {
      if (speed > 0.1) {
        a.animPhase += dt * 12.5;
        const hop = Math.abs(Math.sin(a.animPhase));
        rig.bodyPivot.position.y = 0.14 + hop * 0.1;
        rig.bodyPivot.rotation.x = (0.45 - hop) * 0.32;
      } else {
        rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, 0.14, dt * 10);
        rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, a.state === 'alert' ? -0.35 : 0, dt * 8);
      }
      rig.tailPivot.rotation.x = Math.sin(elapsed * (a.state === 'alert' ? 14 : 4.5) + a.animPhase) * 0.2;
      rig.headPivot.rotation.y = Math.sin(elapsed * 2.5 + a.animPhase) * 0.25;
    } else if (id === 'robin' || id === 'kingfisher' || id === 'heron' || id === 'owl') {
      if (a.state === 'fly') {
        a.animPhase += dt * (id === 'heron' || id === 'owl' ? 11.5 : 25.0);
        const flap = Math.sin(a.animPhase) * (id === 'heron' || id === 'owl' ? 0.65 : 0.85);
        rig.wings[0].rotation.z = flap;
        rig.wings[1].rotation.z = -flap;
        rig.bodyPivot.rotation.x = -0.18;
      } else {
        const restZ = id === 'heron' ? -1.18 : id === 'owl' ? -1.35 : -0.35;
        rig.wings[0].rotation.z = THREE.MathUtils.lerp(rig.wings[0].rotation.z, restZ, dt * 8);
        rig.wings[1].rotation.z = THREE.MathUtils.lerp(rig.wings[1].rotation.z, -restZ, dt * 8);
        if (id === 'heron') {
          if (speed > 0.08) {
            a.animPhase += dt * 4.2;
            rig.legs[0].rotation.x = Math.sin(a.animPhase) * 0.28;
            rig.legs[1].rotation.x = -Math.sin(a.animPhase) * 0.28;
          } else {
            // Subtle fishing poise bob
            rig.neckPivot.rotation.x = 0.08 + Math.pow(Math.max(0, Math.sin(elapsed * 0.7 + a.animPhase)), 10) * 0.55;
          }
        } else if (id === 'kingfisher') {
          rig.bodyPivot.rotation.x = Math.sin(elapsed * 2.4 + a.animPhase) * 0.08;
          rig.headPivot.rotation.y = Math.sin(elapsed * 1.4 + a.animPhase) * 0.35;
        } else if (id === 'robin') {
          if (speed > 0.1) {
            a.animPhase += dt * 12;
            rig.bodyPivot.position.y = 0.11 + Math.abs(Math.sin(a.animPhase)) * 0.07;
          } else {
            rig.bodyPivot.rotation.x = Math.pow(Math.max(0, Math.sin(elapsed * 3.1 + a.animPhase)), 6) * 0.52;
          }
        }
      }
    } else if (id === 'otter') {
      a.animPhase += dt * (speed > 0.1 ? 8.5 : 2.5);
      rig.bodyPivot.rotation.z = Math.sin(a.animPhase * 0.6) * 0.08;
      rig.tailPivot.rotation.y = Math.sin(a.animPhase) * 0.38;
      rig.headPivot.rotation.y = Math.sin(elapsed * 1.8 + a.animPhase) * 0.3;
    } else if (id === 'salamander') {
      if (speed > 0.05) {
        a.animPhase += dt * 7.5;
        rig.tailPivot.rotation.y = Math.sin(a.animPhase) * 0.35;
        rig.bodyPivot.rotation.y = Math.sin(a.animPhase) * 0.12;
      }
    } else if (id === 'hedgehog') {
      if (speed > 0.05) {
        a.animPhase += dt * 9.0;
        rig.bodyPivot.position.y = 0.11 + Math.abs(Math.sin(a.animPhase)) * 0.018;
      }
    }
  }

  _updateSquirrelTreeEscape(a, dt, elapsed, px, pz, spookR) {
    const { rig } = a;
    const tree = a.targetTree;
    if (!tree) {
      a.state = 'idle';
      a.stateTimer = 2.0;
      return;
    }

    if (a.state === 'fleeToTree') {
      const dx = tree.x - a.x;
      const dz = tree.z - a.z;
      const d = Math.hypot(dx, dz);
      const stopDist = tree.rBot + 0.14;
      if (d <= stopDist + 0.18 || a.stateTimer <= 0) {
        a.climbAngle = Math.atan2(a.x - tree.x, a.z - tree.z);
        a.climbHeight = 0.25;
        a.state = 'climbTree';
        a.stateTimer = 5.0;
      } else {
        const step = Math.min(d - stopDist, a.species.fleeSpeed * dt);
        a.x += (dx / d) * step;
        a.z += (dz / d) * step;
        a.y = getTerrainHeight(a.x, a.z);
        a.yaw = Math.atan2(dx, dz);
        a.currentSpeed = a.species.fleeSpeed;
        a.animPhase += dt * 19;
        rig.bodyPivot.position.y = 0.14 + Math.abs(Math.sin(a.animPhase)) * 0.18;
        rig.root.position.set(a.x, a.y, a.z);
        rig.root.rotation.y = a.yaw;
        a.stateTimer -= dt;
      }
      return;
    }

    const placeOnTrunk = (h, ang) => {
      const t = THREE.MathUtils.clamp(h / Math.max(1, tree.height), 0, 0.92);
      const cx = tree.x + Math.sin(t * Math.PI * 0.85) * tree.leanX;
      const cz = tree.z + Math.sin(t * Math.PI * 0.9) * tree.leanZ;
      const r = THREE.MathUtils.lerp(tree.rBot, tree.rTop, t) + 0.095;
      a.x = cx + Math.sin(ang) * r;
      a.z = cz + Math.cos(ang) * r;
      a.y = tree.y + h;
      a.yaw = Math.atan2(cx - a.x, cz - a.z);
    };

    if (a.state === 'climbTree') {
      a.climbHeight += (a.species.climbSpeed || 4.8) * dt;
      a.climbAngle += a.climbSpiralDir * dt * 1.45;
      placeOnTrunk(a.climbHeight, a.climbAngle);
      a.currentSpeed = 4.5;
      a.behavior = 'climbing';
      rig.bodyPivot.position.y = 0.02;
      rig.bodyPivot.rotation.x = -Math.PI * 0.46;
      rig.root.position.set(a.x, a.y, a.z);
      rig.root.rotation.y = a.yaw;
      if (a.climbHeight >= a.climbTargetHeight) {
        a.state = 'perched';
        a.stateTimer = 7.5 + Math.random() * 4.5;
      }
      return;
    }

    if (a.state === 'perched') {
      placeOnTrunk(a.climbHeight, a.climbAngle);
      a.currentSpeed = 0;
      a.behavior = 'perched';
      rig.bodyPivot.rotation.x = -Math.PI * 0.34;
      rig.tailPivot.rotation.x = -0.1 + Math.sin(elapsed * 9 + a.animPhase) * 0.25;
      rig.headPivot.rotation.y = Math.sin(elapsed * 2.8 + a.animPhase) * 0.45;
      rig.root.position.set(a.x, a.y, a.z);
      rig.root.rotation.y = a.yaw;
      a.stateTimer -= dt;
      if (a.stateTimer <= 0 && Math.hypot(a.x - px, a.z - pz) > spookR * 1.4) {
        a.state = 'climbDown';
      }
      return;
    }

    if (a.state === 'climbDown') {
      a.climbHeight -= 3.8 * dt;
      if (a.climbHeight <= 0.18) {
        a.targetTree = null;
        a.state = 'idle';
        a.alertness = 0.15;
        a.stateTimer = 2.0;
        rig.bodyPivot.position.y = 0.14;
        rig.bodyPivot.rotation.x = 0;
        return;
      }
      placeOnTrunk(a.climbHeight, a.climbAngle);
      rig.bodyPivot.rotation.x = Math.PI * 0.42;
      rig.root.position.set(a.x, a.y, a.z);
      rig.root.rotation.y = a.yaw;
    }
  }

  /**
   * Smart Center-Weighted Autofocus (AF-S):
   * Prefers any active animal inside the center AF zone; falls back to terrain/tree raycast distance!
   */
  computeAutofocusTarget(camera, occlusionMeshes) {
    const camPos = camera.position;
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);

    let bestAnimal = null;
    let bestScore = Infinity;
    let bestDist = 12.0;

    const toPos = new THREE.Vector3();
    for (const a of this.animals) {
      if (!a.active) continue;
      toPos.set(a.x, a.y + a.species.headHeight * 0.72, a.z).sub(camPos);
      const dist = toPos.length();
      if (dist < 0.8 || dist > 78) continue;
      const dot = toPos.dot(camDir) / dist;
      const angDeg = THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(dot, -1, 1)));
      // Animal within center AF reticle cone (scales gently with camera FOV)
      const coneDeg = Math.max(2.6, camera.fov * 0.16);
      if (angDeg <= coneDeg) {
        const score = angDeg * 2.5 + dist * 0.08;
        if (score < bestScore) {
          bestScore = score;
          bestAnimal = a;
          bestDist = dist;
        }
      }
    }

    if (bestAnimal) {
      return { distance: bestDist, targetName: bestAnimal.species.name, lockedAnimal: bestAnimal };
    }

    // Fallback: raycast center of viewfinder against terrain/trees
    const raycaster = new THREE.Raycaster(camPos, camDir, 0.8, 78);
    const hits = raycaster.intersectObjects(occlusionMeshes, false);
    if (hits.length > 0) {
      return { distance: hits[0].distance, targetName: null, lockedAnimal: null };
    }
    return { distance: 25.0, targetName: null, lockedAnimal: null };
  }
}
