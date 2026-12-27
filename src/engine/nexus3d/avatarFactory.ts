import * as THREE from 'three';
import type {
  AvatarActivityPose,
  AvatarConfig,
  Direction,
} from '../../types/nexus';
import { applyHabboOutlines } from './habboStyle';
import { getContactShadowTexture } from './textures';

export interface AvatarRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  coffeeCup: THREE.Group;
  shadow: THREE.Mesh;
  hitBox: THREE.Mesh;
  faceMat: THREE.MeshLambertMaterial;
  faceOpenTex: THREE.CanvasTexture;
  faceBlinkTex: THREE.CanvasTexture;
  blinkOffset: number;
}

/**
 * Converts our 4-way logical Direction (0:+z, 1:-x, 2:-z, 3:+x) into Three.js Y rotation.
 */
export function directionToYaw(dir: Direction): number {
  switch (dir) {
    case 0:
      return 0; // Facing +Z (SE)
    case 1:
      return -Math.PI / 2; // Facing -X (SW)
    case 2:
      return Math.PI; // Facing -Z (NW)
    case 3:
      return Math.PI / 2; // Facing +X (NE)
  }
}

/**
 * Snaps an arbitrary world movement vector (dx, dz) to the nearest of 8 Habbo orientations (45° steps).
 */
export function vectorToFacing8Angle(dx: number, dz: number): number {
  if (Math.hypot(dx, dz) < 0.0001) return 0;
  const raw = Math.atan2(dx, dz); // 0 = +Z, PI/2 = +X, PI = -Z, -PI/2 = -X
  const step = Math.PI / 4;
  return Math.round(raw / step) * step;
}

/**
 * Smoothly interpolates shortest angular distance between two yaw angles.
 */
export function dampAngle(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function makePixelCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

function createFaceTexture(
  config: AvatarConfig,
  withBeard: boolean,
  blinking: boolean
): THREE.CanvasTexture {
  return makePixelCanvasTexture(32, 32, (ctx) => {
    const skin = config.skin;
    const skinDark = shadeHex(skin, -18);
    const skinLight = shadeHex(skin, 12);
    const hair = config.hairColor;
    const beard = shadeHex(hair, -8);

    // Base skin
    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, 32, 32);

    // Subtle pixel highlight on forehead & cheeks
    ctx.fillStyle = skinLight;
    ctx.fillRect(9, 4, 14, 5);
    ctx.fillRect(6, 15, 4, 3);
    ctx.fillRect(22, 15, 4, 3);

    // Nose shadow & bridge
    ctx.fillStyle = skinDark;
    ctx.fillRect(15, 14, 2, 4);
    ctx.fillRect(14, 17, 4, 1);

    // Side temple hairline fade
    ctx.fillStyle = shadeHex(skin, -24);
    ctx.fillRect(0, 0, 2, 14);
    ctx.fillRect(30, 0, 2, 14);
    ctx.fillStyle = hair;
    ctx.fillRect(0, 0, 2, 8);
    ctx.fillRect(30, 0, 2, 8);
    ctx.fillRect(0, 0, 32, 3);

    // Thick expressive eyebrows
    ctx.fillStyle = beard;
    ctx.fillRect(6, 9, 7, 2);
    ctx.fillRect(19, 9, 7, 2);

    // Eyes (open or blinking)
    if (blinking) {
      ctx.fillStyle = '#1D1816';
      ctx.fillRect(7, 14, 5, 1);
      ctx.fillRect(20, 14, 5, 1);
      ctx.fillStyle = skinDark;
      ctx.fillRect(7, 13, 5, 1);
      ctx.fillRect(20, 13, 5, 1);
    } else {
      // Eye whites
      ctx.fillStyle = '#FBF9F5';
      ctx.fillRect(7, 12, 5, 4);
      ctx.fillRect(20, 12, 5, 4);
      // Dark expressive iris/pupil
      ctx.fillStyle = '#1B1614';
      ctx.fillRect(8, 12, 4, 4);
      ctx.fillRect(20, 12, 4, 4);
      // Warm eye catchlights
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(8, 12, 1, 1);
      ctx.fillRect(20, 12, 1, 1);
      // Lower eyelid tint
      ctx.fillStyle = skinDark;
      ctx.fillRect(7, 16, 5, 1);
      ctx.fillRect(20, 16, 5, 1);
    }

    if (withBeard) {
      // Full, well-defined dark beard & mustache matching Matheus reference
      ctx.fillStyle = beard;
      // Sideburns connecting to jaw
      ctx.fillRect(0, 14, 4, 18);
      ctx.fillRect(28, 14, 4, 18);
      // Jaw & chin fullness
      ctx.fillRect(2, 20, 28, 12);
      ctx.fillRect(4, 24, 24, 8);
      // Mustache arch above warm smile
      ctx.fillRect(9, 19, 14, 3);
      ctx.fillRect(8, 20, 3, 4);
      ctx.fillRect(21, 20, 3, 4);

      // Subtle beard texture pixels
      ctx.fillStyle = shadeHex(hair, 10);
      ctx.fillRect(5, 25, 2, 2);
      ctx.fillRect(10, 28, 3, 1);
      ctx.fillRect(20, 27, 3, 1);
      ctx.fillRect(25, 24, 2, 2);

      // Warm friendly smile inside beard
      ctx.fillStyle = '#9D5748';
      ctx.fillRect(11, 22, 10, 4);
      ctx.fillStyle = '#FAF7F2';
      ctx.fillRect(12, 22, 8, 2);
      ctx.fillStyle = '#D48A78';
      ctx.fillRect(13, 24, 6, 1);
    } else {
      // Clean friendly mouth for NPCs / non-bearded presets
      ctx.fillStyle = '#9B5E4C';
      ctx.fillRect(12, 22, 8, 2);
      ctx.fillStyle = '#FAF7F2';
      ctx.fillRect(13, 22, 6, 1);
    }
  });
}

function createSideHeadTexture(
  config: AvatarConfig,
  withBeard: boolean
): THREE.CanvasTexture {
  return makePixelCanvasTexture(32, 32, (ctx) => {
    const skin = config.skin;
    const hair = config.hairColor;
    const fade1 = shadeHex(hair, 24);
    const fade2 = shadeHex(skin, -26);

    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, 32, 32);

    // Classic faded short sides / undercut gradient from reference
    ctx.fillStyle = hair;
    ctx.fillRect(0, 0, 32, 10);
    ctx.fillStyle = fade1;
    ctx.fillRect(0, 10, 32, 4);
    ctx.fillStyle = fade2;
    ctx.fillRect(0, 14, 32, 3);

    // Back nape hair
    ctx.fillStyle = hair;
    ctx.fillRect(0, 10, 10, 14);

    // Ear pixel detail
    ctx.fillStyle = shadeHex(skin, -14);
    ctx.fillRect(13, 15, 5, 6);
    ctx.fillStyle = skin;
    ctx.fillRect(14, 16, 3, 4);

    if (withBeard) {
      ctx.fillStyle = shadeHex(hair, -8);
      ctx.fillRect(18, 17, 14, 15);
      ctx.fillRect(14, 23, 18, 9);
    }
  });
}

function createShirtFrontTexture(config: AvatarConfig): THREE.CanvasTexture {
  return makePixelCanvasTexture(32, 32, (ctx) => {
    const base = config.outfitColor;
    const dark = shadeHex(base, -18);
    const light = shadeHex(base, 14);

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 32, 32);

    // Subtle vertical pixel cloth folds
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, 3, 32);
    ctx.fillRect(29, 0, 3, 32);
    ctx.fillRect(7, 10, 2, 18);
    ctx.fillRect(23, 12, 2, 16);

    ctx.fillStyle = light;
    ctx.fillRect(9, 8, 2, 16);
    ctx.fillRect(20, 10, 2, 14);

    if (config.outfitStyle === 'casual') {
      // Open button-up shirt collar + neck triangle + crisp buttons (Matheus reference!)
      ctx.fillStyle = config.skin;
      ctx.fillRect(12, 0, 8, 6);
      ctx.fillRect(14, 6, 4, 3);

      // Collar lapels
      ctx.fillStyle = dark;
      ctx.fillRect(8, 0, 4, 7);
      ctx.fillRect(20, 0, 4, 7);
      ctx.fillStyle = light;
      ctx.fillRect(9, 1, 3, 4);
      ctx.fillRect(20, 1, 3, 4);

      // Center button placket
      ctx.fillStyle = dark;
      ctx.fillRect(15, 9, 2, 23);
      // 3 crisp subtle buttons
      ctx.fillStyle = '#57524F';
      ctx.fillRect(15, 12, 2, 2);
      ctx.fillRect(15, 19, 2, 2);
      ctx.fillRect(15, 26, 2, 2);
    } else if (config.outfitStyle === 'blazer' || config.outfitStyle === 'labcoat') {
      ctx.fillStyle = '#F4F1EA';
      ctx.fillRect(11, 0, 10, 26);
      ctx.fillStyle = dark;
      ctx.fillRect(9, 0, 3, 28);
      ctx.fillRect(20, 0, 3, 28);
    } else if (config.outfitStyle === 'sweater') {
      ctx.fillStyle = '#F4F1EA';
      ctx.fillRect(10, 0, 12, 4);
      ctx.fillStyle = dark;
      ctx.fillRect(0, 28, 32, 4);
    }
  });
}

function createForearmTexture(
  skin: string,
  hasTattooAndWatch: boolean
): THREE.CanvasTexture {
  return makePixelCanvasTexture(16, 24, (ctx) => {
    const darkSkin = shadeHex(skin, -16);
    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, 16, 24);
    ctx.fillStyle = darkSkin;
    ctx.fillRect(0, 0, 2, 24);
    ctx.fillRect(14, 0, 2, 24);

    if (hasTattooAndWatch) {
      // Subtle geometric pixel-art forearm tattoo (exclusively on Matheus's left forearm!)
      ctx.fillStyle = '#4B4540';
      ctx.fillRect(4, 3, 8, 1);
      ctx.fillRect(6, 4, 4, 1);
      ctx.fillRect(5, 5, 1, 4);
      ctx.fillRect(10, 5, 1, 4);
      ctx.fillRect(7, 6, 2, 2);
      ctx.fillRect(4, 9, 8, 1);

      // Silver wristwatch strap & polished bezel at wrist
      ctx.fillStyle = '#8E979D';
      ctx.fillRect(0, 14, 16, 4);
      ctx.fillStyle = '#DFE5E9';
      ctx.fillRect(3, 13, 10, 6);
      ctx.fillStyle = '#2B3236';
      ctx.fillRect(5, 14, 6, 4);
      ctx.fillStyle = '#F5F7F8';
      ctx.fillRect(6, 15, 4, 2);
    }
  });
}

function createPantsTexture(color: string): THREE.CanvasTexture {
  return makePixelCanvasTexture(16, 24, (ctx) => {
    const dark = shadeHex(color, -18);
    const light = shadeHex(color, 12);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 16, 24);
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, 2, 24);
    ctx.fillRect(14, 0, 2, 24);
    ctx.fillRect(4, 11, 8, 2); // subtle knee crease
    ctx.fillStyle = light;
    ctx.fillRect(5, 3, 4, 7);
    ctx.fillRect(5, 14, 4, 7);
  });
}

function createSneakerTexture(isWhiteSneaker: boolean): THREE.CanvasTexture {
  return makePixelCanvasTexture(16, 16, (ctx) => {
    const upper = isWhiteSneaker ? '#F2EFEA' : '#2A2F31';
    const sole = isWhiteSneaker ? '#D8D2C8' : '#181B1A';
    const lace = isWhiteSneaker ? '#B9B2A8' : '#586064';

    ctx.fillStyle = upper;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = sole;
    ctx.fillRect(0, 12, 16, 4);
    ctx.fillStyle = lace;
    ctx.fillRect(4, 4, 8, 2);
    ctx.fillRect(4, 8, 8, 2);
  });
}

/**
 * Builds a high-craft Habbo-proportioned 3D pixel-textured avatar.
 * When `isMainAvatar` is true (Matheus), renders his exact reference identity:
 * - Voluminous side-swept dark brown hair with faded temples
 * - Full dark beard & mustache with warm smile & blinking eyes
 * - Rounded browline glasses (dark upper rim + thin silver lower rim)
 * - Black button-up shirt with open collar, buttons & rolled-up sleeves
 * - Asymmetric anatomical LEFT forearm geometric tattoo + metallic silver wristwatch
 * - Casual beige chinos + crisp white sneakers with laces
 */
export function createAvatarRig(
  config: AvatarConfig,
  options?: { isMainAvatar?: boolean }
): AvatarRig {
  const isMainAvatar = Boolean(options?.isMainAvatar);
  const withBeard = isMainAvatar;
  const rolledSleeves = isMainAvatar || config.outfitStyle === 'casual';
  const whiteSneakers = isMainAvatar || config.outfitStyle === 'casual';

  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const skinMat = new THREE.MeshLambertMaterial({ color: config.skin });
  const hairMat = new THREE.MeshLambertMaterial({ color: config.hairColor });
  const hairHighlightMat = new THREE.MeshLambertMaterial({
    color: shadeHex(config.hairColor, 18),
  });
  const outfitMat = new THREE.MeshLambertMaterial({ color: config.outfitColor });
  const outfitDarkMat = new THREE.MeshLambertMaterial({
    color: shadeHex(config.outfitColor, -18),
  });

  const shirtFrontTex = createShirtFrontTexture(config);
  const shirtFrontMat = new THREE.MeshLambertMaterial({ map: shirtFrontTex });
  const pantsTex = createPantsTexture(config.pantsColor);
  const pantsMat = new THREE.MeshLambertMaterial({ map: pantsTex });
  const sneakerTex = createSneakerTexture(whiteSneakers);
  const shoeMat = new THREE.MeshLambertMaterial({ map: sneakerTex });
  const soleMat = new THREE.MeshLambertMaterial({
    color: whiteSneakers ? '#DCD6CC' : '#1A1D1E',
  });

  // Ground contact shadow directly beneath feet
  const shadowGeo = new THREE.PlaneGeometry(0.76, 0.76);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.74,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.014;
  group.add(shadow);

  // ==================== ARTICULATED LEGS (HIP + KNEE + WHITE SNEAKERS) ====================
  const buildLeg = (hipX: number): { leg: THREE.Group; shin: THREE.Group } => {
    const legGroup = new THREE.Group();
    legGroup.position.set(hipX, 0.48, 0);

    // Upper leg (thigh): extends down 0.22m from hip pivot (0 -> -0.22)
    const thighMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.145, 0.22, 0.165),
      pantsMat
    );
    thighMesh.position.set(0, -0.11, 0);
    thighMesh.castShadow = true;
    thighMesh.receiveShadow = true;
    legGroup.add(thighMesh);

    // Knee pivot slightly overlapped (y = -0.20) so bending 90° while seated never shows a seam gap
    const shinGroup = new THREE.Group();
    shinGroup.position.set(0, -0.2, 0);
    legGroup.add(shinGroup);

    const shinMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.215, 0.155),
      pantsMat
    );
    shinMesh.position.set(0, -0.1075, 0);
    shinMesh.castShadow = true;
    shinMesh.receiveShadow = true;
    shinGroup.add(shinMesh);

    // Sneaker bottom rests flush at y = 0.48 - 0.20 - (0.2375 + 0.0425) = 0.00
    const shoeMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.155, 0.085, 0.23),
      [shoeMat, shoeMat, shoeMat, soleMat, shoeMat, shoeMat]
    );
    shoeMesh.position.set(0, -0.2375, 0.032);
    shoeMesh.castShadow = true;
    shinGroup.add(shoeMesh);

    return { leg: legGroup, shin: shinGroup };
  };

  // In +Z forward coordinates: anatomical RIGHT is -X, anatomical LEFT is +X
  const rightLegParts = buildLeg(-0.098);
  const leftLegParts = buildLeg(0.098);
  const rightLeg = rightLegParts.leg;
  const leftLeg = leftLegParts.leg;
  const rightShin = rightLegParts.shin;
  const leftShin = leftLegParts.shin;
  bodyGroup.add(rightLeg, leftLeg);

  // ==================== TORSO (BUTTON-UP SHIRT) ====================
  const torsoMats = [
    outfitMat,
    outfitMat,
    outfitDarkMat,
    outfitDarkMat,
    shirtFrontMat, // +Z front
    outfitMat,
  ];
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.45, 0.22), torsoMats);
  torso.position.set(0, 0.705, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  if (config.outfitStyle === 'labcoat') {
    const coatSkirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.2, 0.24),
      outfitMat
    );
    coatSkirt.position.set(0, 0.43, 0);
    coatSkirt.castShadow = true;
    bodyGroup.add(coatSkirt);
  }

  // ==================== ARMS (ASYMMETRIC LEFT FOREARM TATTOO + SILVER WRISTWATCH) ====================
  const buildArm = (shoulderX: number, isAnatomicalLeft: boolean): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(shoulderX, 0.89, 0);

    if (rolledSleeves) {
      // Rolled-up upper sleeve
      const upperSleeve = new THREE.Mesh(
        new THREE.BoxGeometry(0.118, 0.21, 0.13),
        outfitMat
      );
      upperSleeve.position.set(0, -0.1, 0);
      upperSleeve.castShadow = true;
      armGroup.add(upperSleeve);

      // Thick folded cuff roll
      const cuff = new THREE.Mesh(
        new THREE.BoxGeometry(0.132, 0.05, 0.144),
        outfitDarkMat
      );
      cuff.position.set(0, -0.205, 0);
      cuff.castShadow = true;
      armGroup.add(cuff);

      // Exposed forearm (tattoo + wristwatch ONLY on Matheus's anatomical LEFT arm!)
      const hasLeftDetail = isMainAvatar && isAnatomicalLeft;
      const forearmTex = createForearmTexture(config.skin, hasLeftDetail);
      const forearmMat = new THREE.MeshLambertMaterial({ map: forearmTex });
      const forearm = new THREE.Mesh(
        new THREE.BoxGeometry(0.102, 0.16, 0.108),
        forearmMat
      );
      forearm.position.set(0, -0.3, 0);
      forearm.castShadow = true;
      armGroup.add(forearm);

      // Crisp 3D metallic silver wristwatch bezel exclusively on Matheus's left wrist
      if (hasLeftDetail) {
        const silverMat = new THREE.MeshLambertMaterial({ color: '#D2DBE0' });
        const dialMat = new THREE.MeshLambertMaterial({ color: '#262E33' });
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(0.116, 0.036, 0.122),
          silverMat
        );
        band.position.set(0, -0.34, 0);
        armGroup.add(band);

        const watchFace = new THREE.Mesh(
          new THREE.BoxGeometry(0.055, 0.044, 0.055),
          dialMat
        );
        watchFace.position.set(0.042, -0.34, 0.025);
        armGroup.add(watchFace);
      }

      // Hand
      const hand = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 0.085, 0.095),
        skinMat
      );
      hand.position.set(0, -0.4, 0);
      armGroup.add(hand);
    } else {
      const sleeve = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.36, 0.12),
        outfitMat
      );
      sleeve.position.set(0, -0.17, 0);
      sleeve.castShadow = true;
      armGroup.add(sleeve);

      const hand = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 0.095, 0.095),
        skinMat
      );
      hand.position.set(0, -0.37, 0);
      armGroup.add(hand);
    }

    return armGroup;
  };

  // Anatomical RIGHT arm at -X (clean forearm), Anatomical LEFT arm at +X (tattoo + silver watch)
  const rightArm = buildArm(-0.245, false);
  const leftArm = buildArm(0.245, true);
  bodyGroup.add(rightArm, leftArm);
  const coffeeCup = new THREE.Group();
  coffeeCup.position.set(0, -0.39, 0.12);
  const cupMat = new THREE.MeshLambertMaterial({color:'#F5F0E5'});
  const espressoMat = new THREE.MeshLambertMaterial({color:'#543626'});
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.12, 10, 1, true), cupMat);
  cup.position.y = 0.06;
  coffeeCup.add(cup);
  const coffeeSurface = new THREE.Mesh(new THREE.CircleGeometry(0.055, 10), espressoMat);
  coffeeSurface.rotation.x = -Math.PI / 2;
  coffeeSurface.position.y = 0.118;
  coffeeCup.add(coffeeSurface);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 5, 10, Math.PI * 1.5), cupMat);
  handle.position.set(0.065, 0.07, 0);
  coffeeCup.add(handle);
  coffeeCup.visible = false;
  rightArm.add(coffeeCup);

  // Badge accessory
  if (config.accessory === 'badge') {
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.11, 0.02),
      new THREE.MeshLambertMaterial({ color: '#F4F1EA' })
    );
    badge.position.set(0.1, 0.77, 0.12);
    bodyGroup.add(badge);
  }

  // ==================== STYLIZED HEAD, HAIR, BEARD & BROWLINE GLASSES ====================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.94, 0);
  bodyGroup.add(headGroup);

  const faceOpenTex = createFaceTexture(config, withBeard, false);
  const faceBlinkTex = createFaceTexture(config, withBeard, true);
  const sideHeadTex = createSideHeadTexture(config, withBeard);

  const faceMat = new THREE.MeshLambertMaterial({ map: faceOpenTex });
  const sideHeadMat = new THREE.MeshLambertMaterial({ map: sideHeadTex });
  const headBackMat = new THREE.MeshLambertMaterial({ color: config.hairColor });

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.4, 0.36), [
    sideHeadMat, // +X
    sideHeadMat, // -X
    hairMat, // +Y
    skinMat, // -Y
    faceMat, // +Z front
    headBackMat, // -Z back
  ]);
  head.position.set(0, 0.2, 0);
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);

  // Subtle sculpted chin/beard depth for Matheus
  if (withBeard) {
    const beardMat = new THREE.MeshLambertMaterial({
      color: shadeHex(config.hairColor, -8),
    });
    const beardChin = new THREE.Mesh(
      new THREE.BoxGeometry(0.398, 0.105, 0.16),
      beardMat
    );
    beardChin.position.set(0, 0.048, 0.105);
    headGroup.add(beardChin);
  }

  // Voluminous layered hair matching reference silhouette
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.125, 0.4), hairMat);
  hairTop.position.set(0, 0.425, -0.005);
  hairTop.castShadow = true;
  headGroup.add(hairTop);

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.26, 0.1), hairMat);
  hairBack.position.set(0, 0.25, -0.155);
  headGroup.add(hairBack);

  if (config.hairStyle === 'parted' || isMainAvatar) {
    // Swept voluminous quiff / layered side-swept top strands
    const quiffMain = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.085, 0.34),
      hairMat
    );
    quiffMain.position.set(0.03, 0.5, 0.02);
    quiffMain.rotation.z = -0.08;
    quiffMain.castShadow = true;
    headGroup.add(quiffMain);

    const quiffCrest = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.045, 0.24),
      hairHighlightMat
    );
    quiffCrest.position.set(0.05, 0.545, 0.04);
    headGroup.add(quiffCrest);

    const frontSweep = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.055, 0.07),
      hairMat
    );
    frontSweep.position.set(0.07, 0.405, 0.185);
    headGroup.add(frontSweep);
  } else if (config.hairStyle === 'wavy') {
    const leftSide = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.26), hairMat);
    leftSide.position.set(-0.2, 0.22, -0.02);
    headGroup.add(leftSide);
    const rightSide = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.26), hairMat);
    rightSide.position.set(0.2, 0.22, -0.02);
    headGroup.add(rightSide);
  } else if (config.hairStyle === 'curly') {
    const puffs = [
      [-0.14, 0.47, 0.05],
      [0, 0.49, 0.02],
      [0.14, 0.47, 0.05],
      [-0.16, 0.41, -0.1],
      [0.16, 0.41, -0.1],
    ];
    for (const [px, py, pz] of puffs) {
      const puff = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), hairMat);
      puff.position.set(px, py, pz);
      headGroup.add(puff);
    }
  } else if (config.hairStyle === 'bun') {
    const bun = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.16), hairMat);
    bun.position.set(0, 0.48, -0.16);
    bun.castShadow = true;
    headGroup.add(bun);
  }

  // Browline Glasses (dark charcoal upper brow + thin silver lower wire rim!)
  if (config.accessory === 'glasses') {
    const browMat = new THREE.MeshLambertMaterial({ color: '#1B1D1E' });
    const silverWireMat = new THREE.MeshLambertMaterial({ color: '#DCE2E6' });
    const lensMat = new THREE.MeshBasicMaterial({
      color: '#D8EAF5',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });

    const buildEyeGlass = (cx: number) => {
      // Thick dark top brow bar
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.026, 0.024), browMat);
      topBar.position.set(cx, 0.258, 0.192);
      headGroup.add(topBar);
      // Thin silver lower & side rims
      const botWire = new THREE.Mesh(
        new THREE.BoxGeometry(0.115, 0.014, 0.02),
        silverWireMat
      );
      botWire.position.set(cx, 0.168, 0.192);
      headGroup.add(botWire);

      const outerWire = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.088, 0.02),
        silverWireMat
      );
      outerWire.position.set(cx + (cx > 0 ? 0.06 : -0.06), 0.214, 0.192);
      headGroup.add(outerWire);

      const innerWire = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.088, 0.02),
        silverWireMat
      );
      innerWire.position.set(cx + (cx > 0 ? -0.056 : 0.056), 0.214, 0.192);
      headGroup.add(innerWire);

      // Subtle translucent lens
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.108, 0.082), lensMat);
      lens.position.set(cx, 0.214, 0.196);
      headGroup.add(lens);
    };

    buildEyeGlass(-0.095);
    buildEyeGlass(0.095);

    // Silver nose bridge + dark temples
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.016, 0.022),
      silverWireMat
    );
    bridge.position.set(0, 0.238, 0.193);
    headGroup.add(bridge);

    const templeL = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.02, 0.24), browMat);
    templeL.position.set(0.2, 0.248, 0.08);
    headGroup.add(templeL);

    const templeR = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.02, 0.24), browMat);
    templeR.position.set(-0.2, 0.248, 0.08);
    headGroup.add(templeR);
  }

  // Headphones accessory
  if (config.accessory === 'headphones') {
    const hpMat = new THREE.MeshLambertMaterial({ color: '#2B3230' });
    const accentMat = new THREE.MeshLambertMaterial({ color: '#D99B52' });
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.07), hpMat);
    band.position.set(0, 0.48, 0);
    headGroup.add(band);
    const cupL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.14), hpMat);
    cupL.position.set(-0.225, 0.21, 0);
    headGroup.add(cupL);
    const cupR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.14), hpMat);
    cupR.position.set(0.225, 0.21, 0);
    headGroup.add(cupR);
    const dotL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.06), accentMat);
    dotL.position.set(-0.23, 0.21, 0);
    headGroup.add(dotL);
    const dotR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.06), accentMat);
    dotR.position.set(0.23, 0.21, 0);
    headGroup.add(dotR);
  }

  // Crisp Habbo ink outlines on avatar silhouette
  applyHabboOutlines(bodyGroup, false, 36);

  // Invisible raycast proxy hitbox
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 1.54, 0.68),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.set(0, 0.77, 0);
  group.add(hitBox);

  return {
    group,
    bodyGroup,
    headGroup,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    leftArm,
    rightArm,
    coffeeCup,
    shadow,
    hitBox,
    faceMat,
    faceOpenTex,
    faceBlinkTex,
    blinkOffset: Math.random() * 5,
  };
}

/**
 * Updates avatar articulation (idle breathing, periodic natural blinking,
 * walking cycle, articulated 90° knee sitting, typing, reading, observing, and emote wave).
 */
export function updateAvatarPose(
  rig: AvatarRig,
  isWalking: boolean,
  walkPhase: number,
  isSitting: boolean,
  seatHeight: number,
  time: number,
  hasEmote: boolean,
  activityPose: AvatarActivityPose = 'idle',
  seatForward = 0,
  coffeeProgress = -1
): void {
  // Periodic natural eye blink (~140ms every 4.2s)
  const blinkCycle = (time + rig.blinkOffset) % 4.2;
  const shouldBlink = blinkCycle > 4.06;
  const desiredTex = shouldBlink ? rig.faceBlinkTex : rig.faceOpenTex;
  if (rig.faceMat.map !== desiredTex) {
    rig.faceMat.map = desiredTex;
    rig.faceMat.needsUpdate = true;
  }

  // Reset head & limb lateral angles
  rig.headGroup.rotation.x = 0;
  rig.headGroup.rotation.y = 0;
  rig.leftArm.rotation.z = 0;
  rig.rightArm.rotation.z = 0;
  rig.leftLeg.rotation.y = 0;
  rig.rightLeg.rotation.y = 0;
  rig.shadow.visible = !isSitting;
  rig.coffeeCup.visible = coffeeProgress >= 0 && coffeeProgress < 1;

  if (isSitting) {
    // Bottom of horizontal thigh (thickness 0.165 around hip y=0.48) sits at y=0.3975 in bodyGroup;
    // offsetting bodyGroup.y by (seatHeight - 0.398) seats the avatar flush on every cushion/chair top!
    rig.bodyGroup.position.y = seatHeight - 0.398;
    rig.bodyGroup.position.z = seatForward;

    // Thighs extend cleanly forward along +Z, knees bend naturally downward (~86°) in front of seat edge
    rig.leftLeg.position.z = 0.06;
    rig.rightLeg.position.z = 0.06;
    rig.leftLeg.rotation.x = -Math.PI / 2;
    rig.rightLeg.rotation.x = -Math.PI / 2;
    rig.leftLeg.rotation.y = 0.06;
    rig.rightLeg.rotation.y = -0.06;
    rig.leftShin.rotation.x = Math.PI / 2 - 0.06;
    rig.rightShin.rotation.x = Math.PI / 2 - 0.06;

    if (hasEmote) {
      rig.rightArm.rotation.x = -2.1 + Math.sin(time * 10) * 0.28;
      rig.leftArm.rotation.x = -0.52;
      rig.leftArm.rotation.z = -0.08;
    } else if (activityPose === 'typing') {
      rig.leftArm.rotation.x = -1.05 + Math.sin(time * 14) * 0.08;
      rig.rightArm.rotation.x = -1.05 + Math.cos(time * 14) * 0.08;
      rig.headGroup.rotation.x = 0.12;
    } else if (activityPose === 'reading') {
      rig.leftArm.rotation.x = -0.82;
      rig.rightArm.rotation.x = -0.82;
      rig.headGroup.rotation.x = 0.2;
    } else {
      // Relaxed seated hands resting forward toward lap / armrests
      rig.leftArm.rotation.x = -0.58;
      rig.rightArm.rotation.x = -0.58;
      rig.leftArm.rotation.z = -0.08;
      rig.rightArm.rotation.z = 0.08;
    }
    rig.headGroup.position.y = 0.94 + Math.sin(time * 2.1) * 0.01;
  } else if (isWalking) {
    const swing = Math.sin(walkPhase) * 0.62;
    rig.bodyGroup.position.y = Math.abs(Math.cos(walkPhase)) * 0.046;
    rig.bodyGroup.position.z = 0;
    rig.leftLeg.position.z = 0;
    rig.rightLeg.position.z = 0;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    // Subtle natural knee bend during stride back-swing
    rig.leftShin.rotation.x = Math.max(0, swing * 0.55);
    rig.rightShin.rotation.x = Math.max(0, -swing * 0.55);
    rig.leftArm.rotation.x = -swing * 0.72;
    rig.rightArm.rotation.x = swing * 0.72;
    rig.headGroup.position.y = 0.94 + Math.abs(Math.sin(walkPhase)) * 0.01;
  } else {
    // Subtle organic idle breathing
    const breath = Math.sin(time * 2.2);
    rig.bodyGroup.position.y = breath * 0.008;
    rig.bodyGroup.position.z = 0;
    rig.leftLeg.position.z = 0;
    rig.rightLeg.position.z = 0;
    rig.leftLeg.rotation.x = 0;
    rig.rightLeg.rotation.x = 0;
    rig.leftShin.rotation.x = 0;
    rig.rightShin.rotation.x = 0;

    if (hasEmote) {
      rig.rightArm.rotation.x = -2.25 + Math.sin(time * 10) * 0.32;
      rig.leftArm.rotation.x = -0.15;
    } else if (activityPose === 'reading') {
      rig.leftArm.rotation.x = -0.78;
      rig.rightArm.rotation.x = -0.78;
      rig.headGroup.rotation.x = 0.18;
    } else if (activityPose === 'observing') {
      rig.leftArm.rotation.x = -0.65;
      rig.rightArm.rotation.x = -0.35;
      rig.headGroup.rotation.x = -0.12;
    } else if (activityPose === 'typing') {
      rig.leftArm.rotation.x = -0.95 + Math.sin(time * 13) * 0.07;
      rig.rightArm.rotation.x = -0.95 + Math.cos(time * 13) * 0.07;
      rig.headGroup.rotation.x = 0.1;
    } else {
      rig.leftArm.rotation.x = breath * 0.04;
      rig.rightArm.rotation.x = -breath * 0.04;
    }
    rig.headGroup.position.y = 0.94 + breath * 0.012;
  }
  if (rig.coffeeCup.visible) {
    const sip = Math.pow(Math.max(0, Math.sin(coffeeProgress * Math.PI * 12)), 2);
    rig.rightArm.rotation.x = -0.7 - sip * 1.55;
    rig.headGroup.rotation.x = sip * 0.1;
  }
}
