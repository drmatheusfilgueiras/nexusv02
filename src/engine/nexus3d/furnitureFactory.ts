import * as THREE from 'three';
import { CATALOG_MAP } from '../../data/catalog';
import {
  getContactShadowTexture,
  getGraphicTexture,
  getRugTexture,
} from './textures';

import { applyHabboOutlines } from './habboStyle';
import { buildExpansionModel } from './expansionFactory';

export interface FurnitureMeshHandle {
  group: THREE.Group;
  hitBox: THREE.Mesh;
  animate?: (time: number, lightsOn: boolean) => void;
}

function mat(
  color: string | number,
  _roughness = 0.72,
  _metalness = 0.05,
  extra?: Partial<THREE.MeshStandardMaterialParameters>
): THREE.MeshLambertMaterial {
  const params: THREE.MeshLambertMaterialParameters = { color };
  if (extra?.map) params.map = extra.map;
  if (extra?.emissive) params.emissive = extra.emissive;
  if (extra?.emissiveIntensity !== undefined) params.emissiveIntensity = extra.emissiveIntensity;
  if (extra?.transparent !== undefined) params.transparent = extra.transparent;
  if (extra?.opacity !== undefined) params.opacity = extra.opacity;
  return new THREE.MeshLambertMaterial(params);
}

function box(
  w: number,
  h: number,
  d: number,
  material: THREE.Material | THREE.Material[],
  x = 0,
  y = 0,
  z = 0,
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  return m;
}

function cyl(
  rTop: number,
  rBot: number,
  h: number,
  seg: number,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(rTop, rBot, h, seg),
    material
  );
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  return m;
}

function addContactShadow(group: THREE.Group, w: number, d: number, opacity = 0.55) {
  const s = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.06, d * 1.06),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity,
    })
  );
  s.rotation.x = -Math.PI / 2;
  s.position.y = 0.012;
  group.add(s);
}

/**
 * Builds a complete, composite 3–12 part grounded 3D furniture model centered at (0, 0, 0)
 * where bottom rests flush on Y = 0 and forward faces +Z.
 */
export function createFurnitureMesh(
  catalogId: string,
  toggled = false,
  colorVariant?: string,
  materialParts?: Record<string,string>,
  galleryImage?: string
): FurnitureMeshHandle {
  const cat = CATALOG_MAP[catalogId];
  const group = new THREE.Group();
  const accent = colorVariant || cat?.accentColor || '#6B8074';
  const w = cat?.width ?? 1;
  const d = cat?.depth ?? 1;
  const h = cat?.height ?? 1;

  const expansion=buildExpansionModel(catalogId,toggled,colorVariant,materialParts,galleryImage);
  if(expansion){
    if(cat&&!cat.tabletop&&!cat.walkable&&!cat.placementKind)addContactShadow(expansion.group,w*.85,d*.85,.4);
    applyHabboOutlines(expansion.group,false,34);
    const hitH=Math.max(.22,h);
    const wallMounted=cat?.placementKind==='wallOpening'||cat?.placementKind==='wallMounted';
    const hitBox=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.65,w*.92),hitH,wallMounted ? 0.26 : Math.max(.65,d*.92)),new THREE.MeshBasicMaterial({visible:false}));
    hitBox.position.set(0,hitH/2,0);hitBox.userData={kind:'furniture'};expansion.group.add(hitBox);
    return {group:expansion.group,hitBox,animate:expansion.animate};
  }

  const darkMetal = mat('#2A312F', 0.35, 0.72);
  const brushedSteel = mat('#9DA8AE', 0.28, 0.78);
  const warmWood = mat('#A27D5B', 0.68, 0.04);
  const oakWood = mat('#B9926A', 0.65, 0.04);
  const darkWood = mat('#6E4E37', 0.66, 0.05);
  const ivoryStone = mat('#EAE4D8', 0.55, 0.05);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#B6D0DC',
    transparent: true,
    opacity: 0.36,
    roughness: 0.12,
    metalness: 0.08,
    depthWrite: false,
  });

  let animate: ((time: number, lightsOn: boolean) => void) | undefined;

  if (!cat?.isRug && !cat?.tabletop) {
    addContactShadow(group, w * 0.92, d * 0.92, 0.52);
  }

  switch (catalogId) {
    // ==================== ASSENTOS ====================
    case 'curved_sofa':
    case 'cinema_sofa': {
      const span = catalogId === 'cinema_sofa' ? 2.75 : 1.82;
      const fabric = mat(accent, 0.88, 0.02);
      const cushionMat = mat(
        new THREE.Color(accent).offsetHSL(0, 0.02, 0.06).getStyle(),
        0.9,
        0.01
      );
      const pillowMat = mat('#F2EADF', 0.85, 0.01);

      // 4 tapered wooden legs
      const lx = span / 2 - 0.14;
      for (const sx of [-lx, lx]) {
        for (const sz of [-0.34, 0.34]) {
          group.add(cyl(0.035, 0.024, 0.16, 8, darkWood, sx, 0.08, sz));
        }
      }
      // Base frame
      group.add(box(span, 0.16, 0.82, fabric, 0, 0.24, 0));
      // Backrest
      group.add(box(span, 0.54, 0.18, fabric, 0, 0.57, -0.32));
      // Armrests
      group.add(box(0.16, 0.38, 0.82, fabric, -span / 2 + 0.08, 0.45, 0));
      group.add(box(0.16, 0.38, 0.82, fabric, span / 2 - 0.08, 0.45, 0));
      // Seat cushions
      const count = catalogId === 'cinema_sofa' ? 3 : 2;
      const cw = (span - 0.36) / count - 0.03;
      for (let i = 0; i < count; i++) {
        const cx = -((count - 1) / 2) * (cw + 0.03) + i * (cw + 0.03);
        group.add(box(cw, 0.13, 0.62, cushionMat, cx, 0.38, 0.08));
      }
      // Throw pillows
      const p1 = box(0.26, 0.24, 0.1, pillowMat, -span / 2 + 0.32, 0.56, -0.15);
      p1.rotation.y = 0.25;
      p1.rotation.x = -0.18;
      group.add(p1);
      const p2 = box(0.24, 0.22, 0.1, mat('#D99B52', 0.85, 0.02), span / 2 - 0.32, 0.55, -0.15);
      p2.rotation.y = -0.22;
      p2.rotation.x = -0.15;
      group.add(p2);
      break;
    }

    case 'office_chair': {
      const seatMat = mat(accent, 0.78, 0.05);
      // 5-star caster base
      group.add(cyl(0.04, 0.04, 0.34, 8, darkMetal, 0, 0.24, 0));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spoke = box(0.05, 0.04, 0.32, darkMetal, Math.sin(a) * 0.15, 0.07, Math.cos(a) * 0.15);
        spoke.rotation.y = a;
        group.add(spoke);
        group.add(cyl(0.035, 0.035, 0.04, 8, mat('#181B1A', 0.5, 0.3), Math.sin(a) * 0.28, 0.03, Math.cos(a) * 0.28));
      }
      // Seat pan + lumbar backrest + armrests
      group.add(box(0.52, 0.09, 0.5, seatMat, 0, 0.46, 0.02));
      group.add(box(0.48, 0.52, 0.08, seatMat, 0, 0.76, -0.22));
      group.add(box(0.05, 0.24, 0.32, darkMetal, -0.27, 0.58, 0));
      group.add(box(0.05, 0.24, 0.32, darkMetal, 0.27, 0.58, 0));
      break;
    }

    case 'wood_chair': {
      const wood = mat(accent, 0.65, 0.04);
      const cushion = mat('#EAE4D8', 0.85, 0.01);
      for (const sx of [-0.21, 0.21]) {
        for (const sz of [-0.21, 0.21]) {
          group.add(cyl(0.026, 0.02, 0.44, 8, wood, sx, 0.22, sz));
        }
      }
      group.add(box(0.48, 0.05, 0.48, wood, 0, 0.44, 0));
      group.add(box(0.42, 0.05, 0.42, cushion, 0, 0.48, 0.01));
      // Back posts + curved-feel horizontal slats
      group.add(box(0.045, 0.46, 0.045, wood, -0.21, 0.67, -0.21));
      group.add(box(0.045, 0.46, 0.045, wood, 0.21, 0.67, -0.21));
      group.add(box(0.46, 0.14, 0.04, wood, 0, 0.82, -0.21));
      group.add(box(0.42, 0.06, 0.035, wood, 0, 0.64, -0.21));
      break;
    }

    case 'lounge_chair': {
      const fabric = mat(accent, 0.88, 0.02);
      for (const sx of [-0.32, 0.32]) {
        for (const sz of [-0.3, 0.3]) {
          group.add(cyl(0.03, 0.022, 0.2, 8, darkWood, sx, 0.1, sz));
        }
      }
      group.add(box(0.76, 0.18, 0.72, fabric, 0, 0.29, 0));
      const back = box(0.76, 0.56, 0.16, fabric, 0, 0.62, -0.28);
      back.rotation.x = -0.12;
      group.add(back);
      group.add(box(0.11, 0.34, 0.7, warmWood, -0.35, 0.46, 0));
      group.add(box(0.11, 0.34, 0.7, warmWood, 0.35, 0.46, 0));
      group.add(box(0.56, 0.11, 0.56, mat(new THREE.Color(accent).offsetHSL(0, 0, 0.07).getStyle(), 0.9, 0.01), 0, 0.42, 0.04));
      break;
    }

    case 'puff_seat': {
      const fabric = mat(accent, 0.88, 0.01);
      group.add(cyl(0.32, 0.34, 0.08, 16, darkWood, 0, 0.04, 0));
      group.add(cyl(0.36, 0.35, 0.34, 18, fabric, 0, 0.25, 0));
      group.add(cyl(0.33, 0.36, 0.06, 18, mat(new THREE.Color(accent).offsetHSL(0, 0, 0.06).getStyle(), 0.9), 0, 0.44, 0));
      break;
    }

    case 'garden_bench': {
      const wood = mat(accent, 0.68, 0.04);
      group.add(box(0.12, 0.42, 0.56, darkMetal, -0.74, 0.21, 0));
      group.add(box(0.12, 0.42, 0.56, darkMetal, 0.74, 0.21, 0));
      for (let i = 0; i < 4; i++) {
        group.add(box(1.82, 0.055, 0.12, wood, 0, 0.44, -0.21 + i * 0.14));
      }
      break;
    }

    // ==================== MESAS ====================
    case 'work_desk': {
      const topMat = mat(accent, 0.58, 0.06);
      // Metal U-legs
      group.add(box(0.06, 0.74, 0.78, darkMetal, -0.84, 0.37, 0));
      group.add(box(0.06, 0.74, 0.78, darkMetal, 0.84, 0.37, 0));
      group.add(box(1.66, 0.05, 0.06, darkMetal, 0, 0.22, -0.32));
      // Thick beveled-look oak tabletop
      group.add(box(1.88, 0.06, 0.86, topMat, 0, 0.75, 0));
      // Under-desk drawer cabinet (slides out slightly when toggled!)
      const drawerZ = toggled ? 0.18 : 0.02;
      group.add(box(0.46, 0.24, 0.62, darkMetal, 0.52, 0.58, 0));
      group.add(box(0.42, 0.16, 0.58, mat('#6B8074', 0.6, 0.1), 0.52, 0.58, drawerZ));
      group.add(box(0.12, 0.02, 0.03, brushedSteel, 0.52, 0.58, drawerZ + 0.3));
      break;
    }

    case 'meeting_table': {
      const topMat = mat(accent, 0.55, 0.05);
      // Architectural trestle legs
      for (const sx of [-0.68, 0.68]) {
        for (const sz of [-0.68, 0.68]) {
          group.add(box(0.08, 0.72, 0.08, darkMetal, sx, 0.36, sz));
        }
      }
      group.add(box(1.4, 0.06, 1.4, darkMetal, 0, 0.68, 0));
      group.add(box(1.84, 0.07, 1.84, topMat, 0, 0.73, 0));
      // Center cable tray + notebooks
      group.add(box(0.54, 0.015, 0.18, darkMetal, 0, 0.77, 0));
      group.add(box(0.28, 0.025, 0.22, ivoryStone, -0.45, 0.78, 0.42));
      group.add(box(0.24, 0.025, 0.18, mat('#6D86A3', 0.7), 0.48, 0.78, -0.36));
      break;
    }

    case 'reading_table': {
      const wood = mat(accent, 0.62, 0.05);
      for (const sx of [-0.78, 0.78]) {
        for (const sz of [-0.34, 0.34]) {
          group.add(box(0.07, 0.72, 0.07, darkWood, sx, 0.36, sz));
        }
      }
      group.add(box(1.82, 0.07, 0.86, wood, 0, 0.73, 0));
      // Open book & stack of books
      group.add(box(0.32, 0.03, 0.24, ivoryStone, -0.32, 0.78, 0.05));
      group.add(box(0.22, 0.05, 0.16, mat('#6B8074', 0.75), 0.35, 0.79, -0.1));
      group.add(box(0.2, 0.04, 0.15, mat('#9C7A5B', 0.75), 0.36, 0.835, -0.1));
      break;
    }

    case 'coffee_table': {
      const wood = mat(accent, 0.6, 0.05);
      for (const sx of [-0.72, 0.72]) {
        for (const sz of [-0.3, 0.3]) {
          group.add(cyl(0.03, 0.022, 0.4, 8, darkWood, sx, 0.2, sz));
        }
      }
      group.add(box(1.66, 0.06, 0.78, wood, 0, 0.41, 0));
      group.add(box(1.4, 0.03, 0.56, oakWood, 0, 0.18, 0));
      // Two coffee mugs + tray
      group.add(box(0.36, 0.02, 0.26, darkWood, -0.36, 0.45, 0.04));
      group.add(cyl(0.045, 0.04, 0.09, 10, ivoryStone, -0.43, 0.5, 0.04));
      group.add(cyl(0.045, 0.04, 0.09, 10, mat('#6B8074', 0.5), -0.29, 0.5, 0.06));
      break;
    }

    case 'coffee_bar':
    case 'kitchen_island': {
      const bodyWood = mat(accent, 0.66, 0.05);
      group.add(box(1.86, 0.88, 0.82, bodyWood, 0, 0.44, 0));
      // Vertical slat detailing on front
      for (let i = -7; i <= 7; i++) {
        group.add(box(0.05, 0.78, 0.03, darkWood, i * 0.115, 0.44, 0.42));
      }
      // Stone countertop
      group.add(box(1.94, 0.08, 0.9, ivoryStone, 0, 0.92, 0));
      if (catalogId === 'coffee_bar') {
        // Espresso machine
        group.add(box(0.42, 0.34, 0.32, darkMetal, -0.46, 1.13, -0.1));
        group.add(box(0.36, 0.08, 0.24, brushedSteel, -0.46, 1.32, -0.1));
        group.add(cyl(0.04, 0.035, 0.09, 10, ivoryStone, -0.46, 1.01, 0.02));
        // Pastry dome
        group.add(cyl(0.16, 0.16, 0.03, 12, oakWood, 0.38, 0.97, 0.05));
        group.add(cyl(0.12, 0.14, 0.16, 12, glassMat, 0.38, 1.07, 0.05, false));
      } else {
        // Ceramic kettle + fruit bowl
        group.add(cyl(0.14, 0.1, 0.1, 12, mat('#6B8074', 0.5), 0.42, 1.01, 0));
        group.add(cyl(0.08, 0.1, 0.18, 10, brushedSteel, -0.42, 1.05, -0.05));
      }
      break;
    }

    case 'reception_desk': {
      const wood = mat(accent, 0.64, 0.05);
      group.add(box(1.88, 0.96, 0.84, wood, 0, 0.48, 0));
      group.add(box(1.94, 0.08, 0.9, ivoryStone, 0, 0.98, 0));
      // NEXUS branded front panel
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 0.52),
        new THREE.MeshStandardMaterial({
          map: getGraphicTexture('nexus_reception'),
          roughness: 0.4,
        })
      );
      sign.position.set(0, 0.52, 0.43);
      group.add(sign);
      // Warm front accent strip
      group.add(box(1.86, 0.05, 0.04, mat('#6B8074', 0.5), 0, 0.05, 0.42));
      break;
    }

    // ==================== ARMAZENAMENTO ====================
    case 'bookshelf':
    case 'secret_bookshelf': {
      const wood = mat(accent, 0.66, 0.05);
      // Outer carcass
      group.add(box(1.88, 2.1, 0.52, wood, 0, 1.05, -0.14));
      // Recessed shelves & colorful architectural books (completely natural, zero spoilers)
      const bookColors = ['#6B8074', '#6D86A3', '#9C7A5B', '#B86A54', '#384643', '#D9CBB5', '#7E6B94'];
      for (let shelf = 0; shelf < 4; shelf++) {
        const sy = 0.25 + shelf * 0.46;
        group.add(box(1.76, 0.04, 0.44, darkWood, 0, sy, 0.02));
        for (let b = 0; b < 9; b++) {
          const bh = 0.22 + ((shelf * 5 + b * 3) % 4) * 0.03;
          const bw = 0.11 + ((b + shelf) % 2) * 0.04;
          const bMat = mat(bookColors[(shelf * 3 + b) % bookColors.length], 0.78, 0.04);
          const bx = -0.74 + b * 0.185;
          group.add(box(bw, bh, 0.28, bMat, bx, sy + 0.02 + bh / 2, 0.06));
        }
      }
      // Top cornice
      group.add(box(1.96, 0.08, 0.58, darkWood, 0, 2.12, -0.12));
      break;
    }

    case 'sideboard_cabinet': {
      const wood = mat(accent, 0.62, 0.05);
      for (const sx of [-0.76, 0.76]) {
        for (const sz of [-0.26, 0.26]) {
          group.add(cyl(0.03, 0.022, 0.2, 8, darkMetal, sx, 0.1, sz));
        }
      }
      group.add(box(1.8, 0.62, 0.66, wood, 0, 0.51, 0));
      group.add(box(1.86, 0.05, 0.7, ivoryStone, 0, 0.84, 0));
      // 3 Cabinet door panels + brass pulls
      for (let i = -1; i <= 1; i++) {
        group.add(box(0.54, 0.52, 0.03, darkWood, i * 0.58, 0.51, 0.33));
        group.add(box(0.03, 0.12, 0.04, mat('#D99B52', 0.3, 0.8), i * 0.58 + 0.18, 0.55, 0.35));
      }
      break;
    }

    case 'wardrobe_cabinet': {
      const body = mat(accent, 0.65, 0.08);
      group.add(box(0.86, 1.92, 0.68, body, 0, 1.0, 0));
      group.add(box(0.92, 0.07, 0.74, oakWood, 0, 1.99, 0));
      for (const sx of [-0.36, 0.36]) {
        for (const sz of [-0.26, 0.26]) {
          group.add(cyl(0.03, 0.022, 0.08, 8, darkWood, sx, 0.04, sz));
        }
      }
      // Double doors + brass handles
      group.add(box(0.38, 1.72, 0.03, mat(new THREE.Color(accent).offsetHSL(0, 0, 0.04).getStyle(), 0.65), -0.2, 1.02, 0.34));
      group.add(box(0.38, 1.72, 0.03, mat(new THREE.Color(accent).offsetHSL(0, 0, 0.04).getStyle(), 0.65), 0.2, 1.02, 0.34));
      group.add(box(0.025, 0.18, 0.04, mat('#D99B52', 0.28, 0.82), -0.05, 1.04, 0.36));
      group.add(box(0.025, 0.18, 0.04, mat('#D99B52', 0.28, 0.82), 0.05, 1.04, 0.36));
      break;
    }

    // ==================== ILUMINAÇÃO ====================
    case 'floor_lamp': {
      const isLit = toggled !== false;
      const shadeMat = mat('#F4E5C8', 0.55, 0.02, {
        emissive: '#F2B863',
        emissiveIntensity: isLit ? 0.9 : 0.05,
      });
      group.add(cyl(0.22, 0.24, 0.05, 14, darkMetal, 0, 0.025, 0));
      group.add(cyl(0.025, 0.03, 1.48, 8, mat('#B5915B', 0.35, 0.75), 0, 0.77, 0));
      const shade = cyl(0.16, 0.27, 0.36, 14, shadeMat, 0, 1.62, 0);
      group.add(shade);
      animate = (_t, lightsOn) => {
        const active = isLit && lightsOn;
        shadeMat.emissiveIntensity = active ? 0.95 : 0.06;
      };
      break;
    }

    case 'desk_lamp': {
      const isLit = toggled !== false;
      const bulbMat = mat('#FFF0CC', 0.3, 0.0, {
        emissive: '#F4BE65',
        emissiveIntensity: isLit ? 1.1 : 0.05,
      });
      group.add(cyl(0.12, 0.14, 0.04, 12, darkMetal, 0, 0.02, 0));
      const arm1 = box(0.035, 0.3, 0.035, mat(accent, 0.35, 0.7), -0.04, 0.18, -0.03);
      arm1.rotation.z = 0.28;
      group.add(arm1);
      const arm2 = box(0.03, 0.24, 0.03, mat(accent, 0.35, 0.7), 0.02, 0.38, 0.02);
      arm2.rotation.z = -0.45;
      group.add(arm2);
      const head = cyl(0.05, 0.11, 0.13, 12, darkMetal, 0.11, 0.45, 0.04);
      head.rotation.z = -0.35;
      group.add(head);
      group.add(cyl(0.08, 0.08, 0.02, 10, bulbMat, 0.12, 0.39, 0.04, false));
      animate = (_t, lightsOn) => {
        bulbMat.emissiveIntensity = isLit && lightsOn ? 1.1 : 0.04;
      };
      break;
    }

    case 'lava_lamp': {
      const isLit = toggled !== false;
      const liquidMat = mat(accent, 0.25, 0.1, {
        emissive: accent,
        emissiveIntensity: isLit ? 0.7 : 0.05,
        transparent: true,
        opacity: 0.85,
      });
      group.add(cyl(0.08, 0.13, 0.14, 12, brushedSteel, 0, 0.07, 0));
      group.add(cyl(0.06, 0.1, 0.38, 12, liquidMat, 0, 0.33, 0));
      group.add(cyl(0.04, 0.06, 0.08, 12, brushedSteel, 0, 0.56, 0));
      const blob = new THREE.Mesh(
        new THREE.SphereGeometry(0.042, 10, 10),
        mat('#FFF0C2', 0.3, 0, { emissive: '#F2B863', emissiveIntensity: 0.9 })
      );
      blob.position.set(0, 0.28, 0);
      group.add(blob);
      animate = (t, lightsOn) => {
        blob.position.y = 0.28 + Math.sin(t * 1.4) * 0.1;
        liquidMat.emissiveIntensity = isLit && lightsOn ? 0.75 : 0.05;
      };
      break;
    }

    case 'fireplace': {
      const isLit = toggled !== false;
      const stoneMat = mat('#3A413F', 0.82, 0.08);
      const mantelWood = mat('#8E6747', 0.62, 0.05);
      // Surround
      group.add(box(1.86, 1.18, 0.68, stoneMat, 0, 0.59, -0.06));
      group.add(box(1.98, 0.1, 0.78, mantelWood, 0, 1.22, -0.04));
      // Hearth cutout
      group.add(box(1.06, 0.68, 0.34, mat('#151717', 0.95), 0, 0.42, 0.16));
      // Wood logs
      group.add(cyl(0.06, 0.06, 0.68, 8, darkWood, 0, 0.18, 0.18));
      const flame1 = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.36, 7),
        mat('#F28B3C', 0.4, 0, { emissive: '#FF7B29', emissiveIntensity: isLit ? 1.4 : 0 })
      );
      flame1.position.set(-0.12, 0.34, 0.18);
      const flame2 = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.28, 7),
        mat('#FFD166', 0.3, 0, { emissive: '#FFC247', emissiveIntensity: isLit ? 1.5 : 0 })
      );
      flame2.position.set(0.1, 0.31, 0.2);
      group.add(flame1, flame2);
      animate = (t) => {
        flame1.visible = isLit;
        flame2.visible = isLit;
        if (isLit) {
          flame1.scale.y = 0.88 + Math.sin(t * 9) * 0.16;
          flame2.scale.y = 0.9 + Math.cos(t * 11 + 1) * 0.18;
        }
      };
      break;
    }

    case 'light_switch': {
      group.add(box(0.16, 1.2, 0.16, darkMetal, 0, 0.6, 0));
      group.add(box(0.28, 0.34, 0.22, ivoryStone, 0, 1.15, 0.02));
      group.add(box(0.14, 0.16, 0.05, mat('#D99B52', 0.3, 0.4, { emissive: '#D99B52', emissiveIntensity: 0.4 }), 0, 1.15, 0.13));
      break;
    }

    // ==================== BOTÂNICA ====================
    case 'central_tree': {
      // Sculptural architectural circular wood planter bench + multi-cluster voxel canopy!
      group.add(cyl(0.95, 0.92, 0.46, 12, oakWood, 0, 0.23, 0));
      group.add(cyl(0.84, 0.84, 0.08, 12, mat('#4D3B2C', 0.92), 0, 0.44, 0));
      // Trunk + branches
      group.add(cyl(0.14, 0.22, 1.35, 8, darkWood, 0, 1.05, 0));
      const br1 = cyl(0.06, 0.1, 0.65, 6, darkWood, -0.26, 1.65, 0.14);
      br1.rotation.z = 0.55;
      group.add(br1);
      const br2 = cyl(0.06, 0.1, 0.6, 6, darkWood, 0.28, 1.68, -0.14);
      br2.rotation.z = -0.5;
      group.add(br2);
      // Layered stylized foliage crown
      const canopy = new THREE.Group();
      const leafTones = ['#4E734B', '#5F8758', '#709966', '#466944'];
      const clusters: Array<[number, number, number, number]> = [
        [0, 2.35, 0, 0.85],
        [-0.58, 2.08, 0.3, 0.56],
        [0.58, 2.12, -0.28, 0.58],
        [0.36, 2.22, 0.46, 0.52],
        [-0.42, 2.18, -0.45, 0.54],
        [0, 2.75, 0.08, 0.52],
      ];
      clusters.forEach(([cx, cy, cz, r], idx) => {
        const m = new THREE.Mesh(
          new THREE.DodecahedronGeometry(r, 0),
          mat(leafTones[idx % leafTones.length], 0.88, 0.02)
        );
        m.position.set(cx, cy, cz);
        m.castShadow = true;
        m.receiveShadow = true;
        canopy.add(m);
      });
      group.add(canopy);
      animate = (t) => {
        canopy.rotation.z = Math.sin(t * 0.9) * 0.018;
      };
      break;
    }

    case 'potted_monstera': {
      group.add(cyl(0.24, 0.19, 0.38, 10, ivoryStone, 0, 0.19, 0));
      group.add(cyl(0.21, 0.21, 0.04, 10, mat('#4B3829', 0.95), 0, 0.37, 0));
      group.add(cyl(0.04, 0.055, 0.56, 6, darkWood, 0, 0.62, 0));
      const leafTones = ['#4F784B', '#608C5A', '#739E6B'];
      const leaves: Array<[number, number, number, number]> = [
        [0, 1.08, 0, 0.3],
        [-0.22, 0.92, 0.14, 0.22],
        [0.24, 0.95, -0.1, 0.23],
        [0.08, 0.86, 0.22, 0.2],
        [-0.14, 1.0, -0.2, 0.21],
      ];
      leaves.forEach(([lx, ly, lz, r], idx) => {
        const leaf = new THREE.Mesh(
          new THREE.DodecahedronGeometry(r, 0),
          mat(leafTones[idx % leafTones.length], 0.85, 0.02)
        );
        leaf.position.set(lx, ly, lz);
        leaf.castShadow = true;
        group.add(leaf);
      });
      break;
    }

    case 'planter_box': {
      group.add(box(1.82, 0.42, 0.56, oakWood, 0, 0.21, 0));
      group.add(box(1.72, 0.06, 0.46, mat('#4D3B2C', 0.95), 0, 0.4, 0));
      for (let i = -2; i <= 2; i++) {
        const bush = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.25 + (Math.abs(i) % 2) * 0.04, 0),
          mat(i % 2 === 0 ? '#5D8357' : '#6F9768', 0.88, 0.01)
        );
        bush.position.set(i * 0.34, 0.58 + (i % 2) * 0.05, (i % 2) * 0.04);
        bush.castShadow = true;
        group.add(bush);
      }
      break;
    }

    case 'small_plant':
    case 'cactus_pot': {
      group.add(cyl(0.13, 0.1, 0.18, 10, mat('#B9785C', 0.78), 0, 0.09, 0));
      if (catalogId === 'cactus_pot') {
        group.add(cyl(0.075, 0.08, 0.42, 8, mat('#5C8A58', 0.85), 0, 0.35, 0));
        group.add(cyl(0.045, 0.05, 0.18, 6, mat('#5C8A58', 0.85), -0.1, 0.38, 0));
        group.add(cyl(0.045, 0.05, 0.14, 6, mat('#5C8A58', 0.85), 0.1, 0.34, 0));
      } else {
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          const lf = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.11, 0),
            mat(i % 2 === 0 ? '#5F8A5B' : '#749E6D', 0.85)
          );
          lf.position.set(Math.cos(a) * 0.08, 0.26 + (i % 2) * 0.04, Math.sin(a) * 0.08);
          group.add(lf);
        }
      }
      break;
    }

    case 'calla_lily': {
      // Affective Calla Lilies (Copos-de-Leite) in ceramic vase
      group.add(cyl(0.11, 0.15, 0.3, 12, ivoryStone, 0, 0.15, 0));
      const stemMat = mat('#4E7A4B', 0.8);
      const petalMat = mat('#FCFBF7', 0.55, 0.02);
      const spadixMat = mat('#E5B94C', 0.6);
      const stalks: Array<[number, number, number]> = [
        [0, 0.62, 0],
        [-0.08, 0.55, 0.05],
        [0.09, 0.58, -0.04],
      ];
      for (const [sx, sy, sz] of stalks) {
        group.add(cyl(0.012, 0.015, sy - 0.22, 6, stemMat, sx, (sy + 0.22) / 2, sz));
        const cup = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 8), petalMat);
        cup.rotation.x = Math.PI + 0.22;
        cup.position.set(sx, sy, sz);
        group.add(cup);
        group.add(cyl(0.01, 0.012, 0.09, 6, spadixMat, sx, sy + 0.02, sz));
      }
      break;
    }

    case 'water_mirror': {
      group.add(box(1.94, 0.18, 1.94, ivoryStone, 0, 0.09, 0));
      const waterMat = new THREE.MeshStandardMaterial({
        color: '#6C94AE',
        roughness: 0.12,
        metalness: 0.32,
      });
      const water = box(1.7, 0.04, 1.7, waterMat, 0, 0.17, 0, false);
      group.add(water);
      // Stepping stone + lotus
      group.add(cyl(0.18, 0.2, 0.05, 8, mat('#8D9992', 0.8), -0.4, 0.19, 0.3));
      group.add(cyl(0.16, 0.16, 0.02, 10, mat('#5C8758', 0.8), 0.35, 0.2, -0.25));
      const fish = Array.from({length: 4}, (_, i) => {
        const body = new THREE.Group();
        body.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mat(i % 2 ? '#E4B76C' : '#EAD7B0', 0.45)));
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 3), mat('#C88F61', 0.5));
        tail.rotation.z = Math.PI / 2;
        tail.position.x = -0.1;
        body.add(tail);
        body.visible = Boolean(toggled);
        group.add(body);
        return body;
      });
      animate = (t) => {
        water.position.y = 0.17 + Math.sin(t * 1.8) * 0.008;
        fish.forEach((body, i) => {
          const phase = t * (0.7 + i * 0.08) + i * Math.PI / 2;
          body.position.set(Math.cos(phase) * (0.3 + i * 0.1), 0.23 + Math.pow(Math.max(0, Math.sin(t * 1.2 + i * 2)), 12) * 0.22, Math.sin(phase) * (0.25 + i * 0.09));
          body.rotation.y = -phase;
          body.rotation.z = Math.sin(t * 5 + i) * 0.12;
        });
      };
      break;
    }

    // ==================== TECNOLOGIA ====================
    case 'imac_prop':
    case 'curved_monitor': {
      const isOn = toggled !== false;
      const isCurved = catalogId === 'curved_monitor';
      const screenW = isCurved ? 0.72 : 0.56;
      const screenH = isCurved ? 0.34 : 0.34;
      group.add(box(0.24, 0.025, 0.18, brushedSteel, 0, 0.015, 0));
      group.add(box(0.07, 0.16, 0.04, brushedSteel, 0, 0.1, -0.02));
      group.add(box(screenW + 0.04, screenH + 0.04, 0.04, isCurved ? darkMetal : brushedSteel, 0, 0.34, 0));
      const screenMat = new THREE.MeshStandardMaterial({
        map: getGraphicTexture(isCurved ? 'monitor_code' : 'monitor_cad'),
        emissive: isOn ? '#6CA6C1' : '#000000',
        emissiveMap: getGraphicTexture(isCurved ? 'monitor_code' : 'monitor_cad'),
        emissiveIntensity: isOn ? 0.8 : 0.02,
        roughness: 0.25,
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
      screen.position.set(0, 0.34, 0.022);
      group.add(screen);
      break;
    }

    case 'macbook_prop': {
      const isOpen = toggled !== false;
      group.add(box(0.42, 0.025, 0.3, brushedSteel, 0, 0.015, 0));
      group.add(box(0.36, 0.01, 0.18, darkMetal, 0, 0.03, 0.02));
      const lid = new THREE.Group();
      lid.position.set(0, 0.025, -0.14);
      lid.rotation.x = isOpen ? -0.25 : Math.PI / 2 - 0.04;
      lid.add(box(0.42, 0.28, 0.02, brushedSteel, 0, 0.14, 0));
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.38, 0.24),
        new THREE.MeshStandardMaterial({
          map: getGraphicTexture('monitor_code'),
          emissive: '#78B09A',
          emissiveIntensity: isOpen ? 0.55 : 0,
        })
      );
      scr.position.set(0, 0.14, 0.012);
      lid.add(scr);
      group.add(lid);
      break;
    }

    case 'pc_tower': {
      const isOn = toggled !== false;
      group.add(box(0.24, 0.52, 0.46, darkMetal, 0, 0.26, 0));
      group.add(box(0.02, 0.42, 0.36, glassMat, 0.125, 0.26, 0, false));
      const strip = box(
        0.04,
        0.4,
        0.02,
        mat('#6B8074', 0.3, 0.2, {
          emissive: '#77BFA3',
          emissiveIntensity: isOn ? 1.0 : 0.05,
        }),
        0,
        0.26,
        0.235
      );
      group.add(strip);
      break;
    }

    case 'wacom_tablet': {
      group.add(box(0.42, 0.025, 0.3, darkMetal, 0, 0.015, 0));
      group.add(box(0.32, 0.01, 0.22, mat('#202527', 0.4, 0.2), 0.03, 0.03, 0));
      const stylus = cyl(0.01, 0.008, 0.24, 6, brushedSteel, -0.16, 0.035, 0.02);
      stylus.rotation.x = Math.PI / 2;
      group.add(stylus);
      if (toggled) {
        const scan = box(0.31, 0.008, 0.24, mat('#78D8D1', 0.3, 0.1, {emissive:'#52DCD5',emissiveIntensity:1.3}), 0.03, 0.05, 0, false);
        const specimen = new THREE.Mesh(new THREE.IcosahedronGeometry(0.055, 0), mat('#B9B6AC', 0.7));
        specimen.position.set(0.03, 0.09, 0);
        group.add(specimen);
        const hologram = new THREE.Group();
        hologram.position.set(0.4, 0.15, -0.1);
        hologram.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshStandardMaterial({color:'#80E6DE',emissive:'#39BDBA',emissiveIntensity:1.2,transparent:true,opacity:0.55,wireframe:true})));
        group.add(scan, hologram);
        animate = t => {scan.position.z = Math.sin(t * 4) * 0.1; hologram.rotation.y = t * 0.8; hologram.position.y = 0.19 + Math.sin(t * 2) * 0.035;};
      }
      break;
    }

    case 'media_tv': {
      const isOn = toggled !== false;
      // Low wood credenza
      group.add(box(1.86, 0.48, 0.52, warmWood, 0, 0.26, 0));
      group.add(box(1.76, 0.16, 0.48, darkMetal, 0, 0.32, 0.04));
      // Large wall/stand display
      group.add(box(0.16, 0.22, 0.08, darkMetal, 0, 0.6, -0.05));
      group.add(box(1.62, 0.88, 0.06, darkMetal, 0, 1.08, -0.05));
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(1.52, 0.8),
        new THREE.MeshStandardMaterial({
          map: getGraphicTexture('tv_cinema'),
          emissive: isOn ? '#B58A63' : '#000000',
          emissiveMap: getGraphicTexture('tv_cinema'),
          emissiveIntensity: isOn ? 0.65 : 0.02,
          roughness: 0.22,
        })
      );
      scr.position.set(0, 1.08, -0.018);
      group.add(scr);
      break;
    }

    // ==================== LABORATÓRIO ====================
    case 'printer_3d': {
      // Iconic ORIGO Resin 3D Printer with amber acrylic hood & animated Z-arm!
      group.add(box(0.56, 0.24, 0.54, darkMetal, 0, 0.12, 0));
      // Front touch display
      group.add(box(0.22, 0.1, 0.02, mat('#6D86A3', 0.3, 0.2, { emissive: '#6D86A3', emissiveIntensity: 0.7 }), 0, 0.12, 0.275));
      // Z-axis tower & animated build plate
      group.add(box(0.08, 0.64, 0.08, brushedSteel, 0, 0.54, -0.15));
      const head = new THREE.Group();
      head.add(box(0.24, 0.04, 0.24, brushedSteel, 0, 0, 0));
      head.add(cyl(0.08, 0.1, 0.1, 10, ivoryStone, 0, -0.07, 0));
      head.position.set(0, 0.56, 0.02);
      group.add(head);
      // Resin vat glow
      const vat = box(0.32, 0.04, 0.3, mat('#F4A24E', 0.2, 0.1, { emissive: '#E8953C', emissiveIntensity: 0.9 }), 0, 0.26, 0.02);
      group.add(vat);
      // Translucent amber UV hood
      const hoodMat = new THREE.MeshPhysicalMaterial({
        color: '#E59642',
        transparent: true,
        opacity: 0.38,
        roughness: 0.15,
        depthWrite: false,
      });
      group.add(box(0.5, 0.66, 0.48, hoodMat, 0, 0.57, 0, false));
      animate = (t) => {
        head.position.y = 0.46 + Math.sin(t * 1.6) * 0.14;
      };
      break;
    }

    case 'origo_vitrine': {
      // Illuminated ORIGO Lab glass display cabinet with rotating 3D dental arch!
      group.add(box(0.84, 0.62, 0.72, darkMetal, 0, 0.31, 0));
      group.add(box(0.86, 0.12, 0.74, darkMetal, 0, 1.88, 0));
      // Corner mullions
      for (const sx of [-0.39, 0.39]) {
        for (const sz of [-0.33, 0.33]) {
          group.add(box(0.05, 1.24, 0.05, darkMetal, sx, 1.24, sz));
        }
      }
      // Glass enclosure
      group.add(box(0.76, 1.2, 0.64, glassMat, 0, 1.24, 0, false));
      // Glowing display shelf & stylized dental arch model
      group.add(cyl(0.24, 0.26, 0.06, 14, ivoryStone, 0, 0.68, 0));
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.15, 0.05, 8, 14, Math.PI),
        mat('#F7F4EC', 0.3, 0.1, { emissive: '#9BC4D9', emissiveIntensity: 0.28 })
      );
      arch.rotation.x = Math.PI / 2;
      arch.position.set(0, 0.86, 0);
      group.add(arch);
      // Top LED light bar
      group.add(box(0.6, 0.03, 0.4, mat('#FFFFFF', 0.2, 0, { emissive: '#CFE8F5', emissiveIntensity: 1.0 }), 0, 1.81, 0, false));
      animate = (t) => {
        arch.rotation.z = t * 0.6;
      };
      break;
    }

    case 'lab_bench': {
      group.add(box(1.88, 0.82, 0.82, mat('#EAECEB', 0.55, 0.1), 0, 0.41, 0));
      group.add(box(1.94, 0.07, 0.88, darkMetal, 0, 0.85, 0));
      // Drawer fronts with sage accents
      for (let i = -1; i <= 1; i++) {
        group.add(box(0.54, 0.22, 0.03, mat(accent, 0.6, 0.08), i * 0.6, 0.64, 0.41));
        group.add(box(0.54, 0.36, 0.03, mat('#D8DFDC', 0.6, 0.08), i * 0.6, 0.3, 0.41));
        group.add(box(0.14, 0.025, 0.04, brushedSteel, i * 0.6, 0.64, 0.43));
      }
      break;
    }

    case 'microscope_prop': {
      group.add(box(0.26, 0.05, 0.3, ivoryStone, 0, 0.025, 0));
      group.add(box(0.08, 0.38, 0.09, ivoryStone, 0, 0.22, -0.09));
      group.add(box(0.18, 0.03, 0.18, darkMetal, 0, 0.18, 0.02));
      const tube = cyl(0.035, 0.04, 0.26, 10, darkMetal, 0, 0.42, 0.02);
      tube.rotation.x = 0.35;
      group.add(tube);
      group.add(cyl(0.022, 0.022, 0.12, 8, brushedSteel, 0, 0.28, 0.02));
      break;
    }

    case 'telescope': {
      // Tripod legs
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const leg = cyl(0.02, 0.025, 1.1, 6, darkWood, Math.sin(a) * 0.2, 0.52, Math.cos(a) * 0.2);
        leg.rotation.z = -Math.sin(a) * 0.34;
        leg.rotation.x = Math.cos(a) * 0.34;
        group.add(leg);
      }
      group.add(cyl(0.08, 0.08, 0.12, 10, darkMetal, 0, 1.05, 0));
      const barrel = cyl(0.09, 0.06, 0.92, 12, mat(accent, 0.32, 0.65), 0, 1.24, 0.06);
      barrel.rotation.x = 1.12;
      group.add(barrel);
      const lens = cyl(0.085, 0.085, 0.04, 12, mat('#D99B52', 0.28, 0.8), 0, 1.44, 0.46);
      lens.rotation.x = 1.12;
      group.add(lens);
      break;
    }

    // ==================== DECORAÇÃO & INTERATIVOS ====================
    case 'planning_board':
    case 'trajectory_wall':
    case 'events_board': {
      const texKey =
        catalogId === 'planning_board'
          ? 'planning_board'
          : catalogId === 'trajectory_wall'
            ? 'trajectory_wall'
            : 'events_board';
      // Architectural freestanding easel/frame
      group.add(box(0.08, 1.72, 0.46, darkMetal, -0.84, 0.86, 0));
      group.add(box(0.08, 1.72, 0.46, darkMetal, 0.84, 0.86, 0));
      group.add(box(1.78, 1.14, 0.09, oakWood, 0, 1.18, 0));
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(1.64, 1.0),
        new THREE.MeshStandardMaterial({
          map: getGraphicTexture(texKey),
          roughness: 0.5,
        })
      );
      board.position.set(0, 1.18, 0.048);
      group.add(board);
      const boardBack = new THREE.Mesh(
        new THREE.PlaneGeometry(1.64, 1.0),
        new THREE.MeshStandardMaterial({
          map: getGraphicTexture(texKey),
          roughness: 0.5,
        })
      );
      boardBack.rotation.y = Math.PI;
      boardBack.position.set(0, 1.18, -0.048);
      group.add(boardBack);
      break;
    }

    case 'totem_map': {
      group.add(box(0.62, 0.14, 0.46, darkMetal, 0, 0.07, 0));
      group.add(box(0.52, 1.56, 0.2, darkMetal, 0, 0.88, 0));
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.72),
        new THREE.MeshStandardMaterial({
          map: getGraphicTexture('nexus_reception'),
          emissive: '#6B8074',
          emissiveIntensity: 0.45,
        })
      );
      scr.position.set(0, 1.16, 0.104);
      group.add(scr);
      break;
    }

    case 'time_capsule': {
      group.add(cyl(0.32, 0.36, 0.48, 12, oakWood, 0, 0.24, 0));
      const cap = cyl(0.2, 0.2, 0.46, 14, mat('#D99B52', 0.28, 0.76), 0, 0.72, 0);
      group.add(cap);
      group.add(cyl(0.24, 0.24, 0.06, 14, glassMat, 0, 0.72, 0, false));
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.022, 8, 18),
        mat('#F2D28B', 0.25, 0.85, { emissive: '#D99B52', emissiveIntensity: 0.45 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.72, 0);
      group.add(ring);
      animate = (t) => {
        ring.position.y = 0.72 + Math.sin(t * 2) * 0.05;
      };
      break;
    }

    case 'mm_monogram': {
      group.add(box(0.84, 1.06, 0.12, darkWood, 0, 0.94, 0));
      group.add(box(0.08, 0.48, 0.32, darkMetal, 0, 0.24, 0));
      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(0.72, 0.92),
        new THREE.MeshStandardMaterial({
          map: getGraphicTexture('monogram_mm'),
          roughness: 0.55,
        })
      );
      art.position.set(0, 0.94, 0.064);
      group.add(art);
      break;
    }

    case 'pixel_rug': {
      const rug = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.12, 0.025, d - 0.12),
        new THREE.MeshStandardMaterial({
          map: getRugTexture(accent),
          roughness: 0.95,
          metalness: 0,
        })
      );
      rug.position.set(0, 0.015, 0);
      rug.receiveShadow = true;
      group.add(rug);
      break;
    }

    case 'pixel_cat': {
      const fur = mat(accent, 0.85, 0.02);
      const earInner = mat('#E2B5AA', 0.8);
      // Loaf cat body
      group.add(box(0.28, 0.2, 0.36, fur, 0, 0.1, 0));
      const head = box(0.22, 0.2, 0.2, fur, 0, 0.24, 0.14);
      group.add(head);
      group.add(box(0.06, 0.08, 0.04, fur, -0.07, 0.36, 0.14));
      group.add(box(0.06, 0.08, 0.04, fur, 0.07, 0.36, 0.14));
      group.add(box(0.03, 0.04, 0.045, earInner, -0.07, 0.35, 0.145));
      group.add(box(0.03, 0.04, 0.045, earInner, 0.07, 0.35, 0.145));
      const tail = box(0.05, 0.05, 0.24, fur, 0.04, 0.12, -0.24);
      tail.rotation.y = 0.4;
      group.add(tail);
      animate = (t) => {
        tail.rotation.y = 0.35 + Math.sin(t * 2.8) * 0.28;
        head.position.y = 0.24 + Math.sin(t * 1.8) * 0.01;
      };
      break;
    }

    case 'secret_arcade': {
      group.add(box(0.76, 1.48, 0.68, mat('#2C2836', 0.55, 0.2), 0, 0.74, 0));
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.56, 0.44),
        new THREE.MeshStandardMaterial({
          map: getGraphicTexture('monitor_code'),
          emissive: '#8E78BA',
          emissiveIntensity: 0.75,
        })
      );
      scr.rotation.x = -0.22;
      scr.position.set(0, 1.08, 0.32);
      group.add(scr);
      group.add(box(0.7, 0.12, 0.26, mat('#7E6B94', 0.5), 0, 0.74, 0.36));
      group.add(cyl(0.025, 0.025, 0.12, 8, mat('#D99B52', 0.3, 0.7), -0.18, 0.84, 0.4));
      break;
    }

    case 'secret_vinyl': {
      group.add(box(0.78, 0.72, 0.58, warmWood, 0, 0.36, 0));
      group.add(box(0.68, 0.12, 0.5, darkMetal, 0, 0.78, 0));
      const disc = cyl(0.2, 0.2, 0.02, 18, mat('#151717', 0.22, 0.4), -0.05, 0.85, 0);
      group.add(disc);
      group.add(cyl(0.06, 0.06, 0.025, 12, mat('#D99B52', 0.4), -0.05, 0.855, 0));
      const arm = box(0.025, 0.02, 0.26, brushedSteel, 0.18, 0.87, -0.04);
      arm.rotation.y = 0.4;
      group.add(arm);
      animate = (t) => {
        disc.rotation.y = t * 2.2;
      };
      break;
    }

    // ==================== ARQUITETURA ====================
    case 'glass_divider': {
      group.add(box(1.96, 0.08, 0.12, darkMetal, 0, 0.04, 0));
      group.add(box(1.96, 0.08, 0.12, darkMetal, 0, 2.06, 0));
      group.add(box(0.08, 2.06, 0.12, darkMetal, -0.94, 1.05, 0));
      group.add(box(0.08, 2.06, 0.12, darkMetal, 0, 1.05, 0));
      group.add(box(0.08, 2.06, 0.12, darkMetal, 0.94, 1.05, 0));
      group.add(box(1.88, 1.94, 0.04, glassMat, 0, 1.05, 0, false));
      break;
    }

    case 'wood_slat_panel': {
      const wood = mat(accent, 0.65, 0.05);
      group.add(box(1.94, 0.08, 0.14, darkWood, 0, 0.04, 0));
      group.add(box(1.94, 0.08, 0.14, darkWood, 0, 2.06, 0));
      for (let i = -6; i <= 6; i++) {
        group.add(box(0.07, 1.96, 0.1, wood, i * 0.145, 1.05, 0));
      }
      break;
    }

    case 'showroom_pedestal': {
      group.add(box(0.68, 0.94, 0.68, ivoryStone, 0, 0.47, 0));
      group.add(box(0.74, 0.06, 0.74, oakWood, 0, 0.97, 0));
      break;
    }

    default: {
      group.add(box(w * 0.8, Math.max(0.4, h), d * 0.8, mat(accent, 0.7), 0, Math.max(0.2, h / 2), 0));
      break;
    }
  }

  // Apply crisp Habbo pixel-ink outlines to all furniture volumes before adding invisible hitBox
  applyHabboOutlines(group, false, 34);

  // Dedicated invisible raycast proxy box covering the furniture cleanly
  const hitH = Math.max(0.28, h);
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(0.65, w * 0.92), hitH, Math.max(0.65, d * 0.92)),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.set(0, hitH / 2, 0);
  group.add(hitBox);

  return { group, hitBox, animate };
}
