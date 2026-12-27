import * as THREE from 'three';
import type { FloorStyle } from '../../types/nexus';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makePixelCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  pixelated = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (pixelated) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates crisp stylized pixel-art architectural floor textures per zone.
 */
export function getFloorTexture(style: FloorStyle, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const key = `floor_${style}_${repeatX}_${repeatY}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makePixelCanvas(32, 32);

  switch (style) {
    case 'marfim_stone': {
      // Warm architectural travertine tiles with delicate grout
      ctx.fillStyle = '#E6DFD2';
      ctx.fillRect(0, 0, 32, 32);
      // Subtle pixel stone speckles
      ctx.fillStyle = '#DDD5C6';
      for (let i = 0; i < 36; i++) {
        ctx.fillRect((i * 11) % 31, (i * 7 + 3) % 31, 2, 1);
      }
      ctx.fillStyle = '#EFE9DD';
      for (let i = 0; i < 24; i++) {
        ctx.fillRect((i * 13 + 2) % 30, (i * 9 + 5) % 30, 1, 1);
      }
      // Architectural tile seam
      ctx.fillStyle = '#CFC6B6';
      ctx.fillRect(0, 0, 32, 1);
      ctx.fillRect(0, 0, 1, 32);
      ctx.fillStyle = '#F2EDE2';
      ctx.fillRect(1, 1, 31, 1);
      ctx.fillRect(1, 1, 1, 31);
      break;
    }

    case 'studio_oak': {
      // Scandinavian light oak planks (Escritório)
      const tones = ['#C6A37E', '#BE9B75', '#CCA984', '#B9956F'];
      for (let row = 0; row < 4; row++) {
        const y = row * 8;
        ctx.fillStyle = tones[row % tones.length];
        ctx.fillRect(0, y, 32, 8);
        // Wood grain streaks
        ctx.fillStyle = 'rgba(92, 62, 36, 0.12)';
        ctx.fillRect(0, y + 2, 32, 1);
        ctx.fillRect((row * 9) % 24, y + 5, 10, 1);
        // Plank seams
        ctx.fillStyle = '#9F7C59';
        ctx.fillRect(0, y, 32, 1);
        const jointX = (row * 13 + 6) % 28;
        ctx.fillRect(jointX, y, 1, 8);
      }
      break;
    }

    case 'lab_tile': {
      // Clean terrazzo architectural lab stone
      ctx.fillStyle = '#DCE2DF';
      ctx.fillRect(0, 0, 32, 32);
      const chips = ['#B9C4BF', '#C9D2CE', '#EFF3F1', '#8FA39B'];
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = chips[i % chips.length];
        ctx.fillRect((i * 7 + 3) % 30 + 1, (i * 11 + 5) % 30 + 1, 1, 1);
      }
      ctx.fillStyle = '#BFC9C4';
      ctx.fillRect(0, 0, 32, 1);
      ctx.fillRect(0, 0, 1, 32);
      ctx.fillStyle = '#EAEFED';
      ctx.fillRect(1, 1, 30, 1);
      break;
    }

    case 'dark_wood': {
      // Deep warm walnut library parquet
      const tones = ['#7B5B42', '#73533B', '#846248', '#6D4E37'];
      for (let row = 0; row < 4; row++) {
        const y = row * 8;
        ctx.fillStyle = tones[row];
        ctx.fillRect(0, y, 32, 8);
        ctx.fillStyle = 'rgba(42, 26, 15, 0.18)';
        ctx.fillRect(0, y + 3, 32, 1);
        ctx.fillStyle = '#573D2A';
        ctx.fillRect(0, y, 32, 1);
        ctx.fillRect((row * 11 + 4) % 28, y, 1, 8);
      }
      break;
    }

    case 'planning_oak': {
      // Honey warm oak herringbone-inspired planks
      const tones = ['#B89066', '#C19A70', '#AF885E', '#BD956B'];
      for (let row = 0; row < 4; row++) {
        const y = row * 8;
        ctx.fillStyle = tones[row];
        ctx.fillRect(0, y, 32, 8);
        ctx.fillStyle = 'rgba(255,245,230,0.09)';
        ctx.fillRect(0, y + 1, 32, 1);
        ctx.fillStyle = '#96704A';
        ctx.fillRect(0, y, 32, 1);
        ctx.fillRect((row * 15 + 2) % 30, y, 1, 8);
      }
      break;
    }

    case 'warm_wood': {
      // Cozy cedar living floor
      const tones = ['#A67A5B', '#9D7153', '#AE8262', '#976B4E'];
      for (let row = 0; row < 4; row++) {
        const y = row * 8;
        ctx.fillStyle = tones[row];
        ctx.fillRect(0, y, 32, 8);
        ctx.fillStyle = 'rgba(70, 38, 22, 0.14)';
        ctx.fillRect(0, y + 4, 32, 1);
        ctx.fillStyle = '#7F5940';
        ctx.fillRect(0, y, 32, 1);
        ctx.fillRect((row * 10 + 9) % 28, y, 1, 8);
      }
      break;
    }

    case 'secret_parquet': {
      // Herringbone midnight walnut with subtle brass inlay dot
      ctx.fillStyle = '#534742';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#5E514B';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillRect(16, 16, 16, 16);
      ctx.fillStyle = '#453A36';
      ctx.fillRect(0, 15, 32, 1);
      ctx.fillRect(15, 0, 1, 32);
      ctx.fillStyle = '#B89054';
      ctx.fillRect(15, 15, 2, 2);
      break;
    }

    case 'garden_terrace':
    default: {
      ctx.fillStyle = '#738F6B';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#688460';
      for (let i = 0; i < 44; i++) {
        ctx.fillRect((i * 9) % 31, (i * 13) % 31, 2, 1);
      }
      ctx.fillStyle = '#84A07A';
      for (let i = 0; i < 22; i++) {
        ctx.fillRect((i * 11 + 4) % 30, (i * 7 + 2) % 30, 1, 1);
      }
      break;
    }
  }

  const tex = finalizeTexture(c, repeatX, repeatY, true);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Soft radial contact shadow plane texture (prevents objects from looking floaty).
 */
export function getContactShadowTexture(): THREE.CanvasTexture {
  const key = 'contact_shadow';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makePixelCanvas(64, 64);
  ctx.imageSmoothingEnabled = true;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(18, 22, 20, 0.42)');
  grad.addColorStop(0.55, 'rgba(18, 22, 20, 0.22)');
  grad.addColorStop(1, 'rgba(18, 22, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = finalizeTexture(c, 1, 1, false);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Stylized woven geometric rug texture.
 */
export function getRugTexture(baseHex: string): THREE.CanvasTexture {
  const key = `rug_${baseHex}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makePixelCanvas(48, 32);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 48, 32);

  // Subtle woven noise
  ctx.fillStyle = 'rgba(255, 250, 240, 0.08)';
  for (let y = 0; y < 32; y += 2) {
    ctx.fillRect(0, y, 48, 1);
  }
  // Geometric architectural border
  ctx.strokeStyle = 'rgba(244, 241, 234, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, 42, 26);

  ctx.strokeStyle = 'rgba(30, 36, 34, 0.24)';
  ctx.lineWidth = 1;
  ctx.strokeRect(6, 6, 36, 20);

  // Center diamond motif
  ctx.fillStyle = 'rgba(244, 241, 234, 0.28)';
  ctx.beginPath();
  ctx.moveTo(24, 9);
  ctx.lineTo(31, 16);
  ctx.lineTo(24, 23);
  ctx.lineTo(17, 16);
  ctx.closePath();
  ctx.fill();

  const tex = finalizeTexture(c, 1, 1, true);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Generates crisp pixel-art screen/board textures for monitors, planning board, trajectory wall, events, monogram.
 */
export function getGraphicTexture(
  kind:
    | 'monitor_code'
    | 'monitor_cad'
    | 'planning_board'
    | 'trajectory_wall'
    | 'events_board'
    | 'monogram_mm'
    | 'nexus_reception'
    | 'tv_cinema'
): THREE.CanvasTexture {
  const key = `gfx_${kind}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makePixelCanvas(64, 40);

  switch (kind) {
    case 'monitor_code': {
      ctx.fillStyle = '#18222B';
      ctx.fillRect(0, 0, 64, 40);
      ctx.fillStyle = '#23313E';
      ctx.fillRect(0, 0, 14, 40);
      const colors = ['#78B09A', '#D9A760', '#7BA2CC', '#C98A7A'];
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(18, 5 + i * 4, 14 + ((i * 11) % 24), 2);
      }
      break;
    }
    case 'monitor_cad': {
      ctx.fillStyle = '#16242E';
      ctx.fillRect(0, 0, 64, 40);
      ctx.strokeStyle = '#315064';
      ctx.lineWidth = 1;
      for (let x = 8; x < 64; x += 8) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 40);
        ctx.stroke();
      }
      // Dental arch wireframe graphic
      ctx.strokeStyle = '#89D0E8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(32, 22, 11, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#D99B52';
      ctx.fillRect(6, 6, 12, 3);
      ctx.fillRect(6, 11, 8, 2);
      break;
    }
    case 'planning_board': {
      ctx.fillStyle = '#F6F2E9';
      ctx.fillRect(0, 0, 64, 40);
      // 3 Kanban columns
      ctx.fillStyle = '#E6DFD1';
      ctx.fillRect(3, 4, 17, 32);
      ctx.fillRect(23, 4, 17, 32);
      ctx.fillRect(43, 4, 18, 32);
      // Column headers
      ctx.fillStyle = '#6D86A3';
      ctx.fillRect(3, 4, 17, 4);
      ctx.fillStyle = '#D99B52';
      ctx.fillRect(23, 4, 17, 4);
      ctx.fillStyle = '#6B8074';
      ctx.fillRect(43, 4, 18, 4);
      // Sticky notes
      ctx.fillStyle = '#F2D399';
      ctx.fillRect(5, 11, 13, 5);
      ctx.fillRect(5, 18, 13, 5);
      ctx.fillStyle = '#B8D0C2';
      ctx.fillRect(25, 11, 13, 6);
      ctx.fillStyle = '#C9D8E8';
      ctx.fillRect(25, 19, 13, 5);
      ctx.fillStyle = '#D7C7B2';
      ctx.fillRect(45, 11, 14, 5);
      ctx.fillRect(45, 18, 14, 5);
      ctx.fillRect(45, 25, 14, 5);
      break;
    }
    case 'trajectory_wall': {
      ctx.fillStyle = '#242D2B';
      ctx.fillRect(0, 0, 64, 40);
      // Timeline bar
      ctx.fillStyle = '#D99B52';
      ctx.fillRect(6, 20, 52, 2);
      const pts = [12, 26, 40, 54];
      pts.forEach((px, idx) => {
        ctx.fillStyle = '#F4F1EA';
        ctx.fillRect(px - 2, 18, 4, 6);
        ctx.fillStyle = idx % 2 === 0 ? '#6D86A3' : '#6B8074';
        ctx.fillRect(px - 5, idx % 2 === 0 ? 7 : 26, 10, 8);
      });
      break;
    }
    case 'events_board': {
      ctx.fillStyle = '#1E2725';
      ctx.fillRect(0, 0, 64, 40);
      ctx.fillStyle = '#6B8074';
      ctx.fillRect(4, 4, 56, 6);
      ctx.fillStyle = '#EAE4D8';
      ctx.fillRect(6, 13, 24, 10);
      ctx.fillRect(34, 13, 24, 10);
      ctx.fillRect(6, 26, 52, 9);
      ctx.fillStyle = '#D99B52';
      ctx.fillRect(8, 15, 8, 2);
      ctx.fillRect(36, 15, 8, 2);
      break;
    }
    case 'monogram_mm': {
      ctx.fillStyle = '#F4F1EA';
      ctx.fillRect(0, 0, 64, 40);
      ctx.strokeStyle = '#9C7A5B';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, 56, 32);
      ctx.fillStyle = '#2E3A36';
      ctx.font = 'bold 18px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('M·M', 32, 21);
      break;
    }
    case 'nexus_reception': {
      ctx.fillStyle = '#1E2422';
      ctx.fillRect(0, 0, 64, 40);
      ctx.fillStyle = '#EAE4D8';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NEXUS', 32, 20);
      ctx.fillStyle = '#6B8074';
      ctx.fillRect(14, 29, 36, 2);
      break;
    }
    case 'tv_cinema': {
      const grad = ctx.createLinearGradient(0, 0, 64, 40);
      grad.addColorStop(0, '#2B3E52');
      grad.addColorStop(0.6, '#7C6C8A');
      grad.addColorStop(1, '#D99B52');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 40);
      // Mountain silhouette (Região Serrana)
      ctx.fillStyle = '#1E272B';
      ctx.beginPath();
      ctx.moveTo(0, 40);
      ctx.lineTo(18, 22);
      ctx.lineTo(34, 30);
      ctx.lineTo(50, 18);
      ctx.lineTo(64, 28);
      ctx.lineTo(64, 40);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }

  const tex = finalizeTexture(c, 1, 1, true);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Generates classic Habbo pixel-art architectural wall textures with baseboard,
 * wainscoting trim, subtle brick/plaster texture, and optional embedded wall decor.
 */
export function getHabboWallTexture(
  baseColor: string,
  decor?: 'clock' | 'frames' | 'slats' | 'nexus_sign' | 'trajectory' | 'origo_chart'
): THREE.CanvasTexture {
  const key = `habbo_wall_${baseColor}_${decor || 'plain'}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makePixelCanvas(64, 64);

  // Main plaster wall fill
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 64, 64);

  // Subtle horizontal pixel plaster / brick courses (classic Habbo wall texture!)
  ctx.fillStyle = 'rgba(28, 32, 30, 0.05)';
  for (let y = 4; y < 48; y += 6) {
    ctx.fillRect(0, y, 64, 1);
    const offset = (y % 12 === 4) ? 0 : 8;
    for (let x = offset; x < 64; x += 16) {
      ctx.fillRect(x, y, 1, 6);
    }
  }

  // Lower wainscoting panel + dado rail
  ctx.fillStyle = 'rgba(24, 28, 26, 0.08)';
  ctx.fillRect(0, 46, 64, 14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(0, 45, 64, 1);
  ctx.fillStyle = 'rgba(24, 28, 26, 0.22)';
  ctx.fillRect(0, 46, 64, 1);

  // Crisp dark wood/stone baseboard
  ctx.fillStyle = '#534942';
  ctx.fillRect(0, 59, 64, 5);
  ctx.fillStyle = '#332C28';
  ctx.fillRect(0, 59, 64, 1);

  // Top crown molding shadow
  ctx.fillStyle = 'rgba(20, 24, 22, 0.14)';
  ctx.fillRect(0, 0, 64, 2);

  // Optional Habbo wall decor integrated cleanly into pixel grid
  if (decor === 'slats') {
    for (let x = 2; x < 62; x += 4) {
      ctx.fillStyle = '#9C7A5B';
      ctx.fillRect(x, 4, 2, 54);
      ctx.fillStyle = '#6E523A';
      ctx.fillRect(x + 2, 4, 1, 54);
    }
  } else if (decor === 'clock') {
    ctx.fillStyle = '#232826';
    ctx.fillRect(24, 14, 16, 16);
    ctx.fillStyle = '#F7F4EC';
    ctx.fillRect(26, 16, 12, 12);
    ctx.fillStyle = '#1E2422';
    ctx.fillRect(31, 18, 2, 5);
    ctx.fillRect(31, 22, 5, 2);
  } else if (decor === 'frames') {
    const colors = ['#6B8074', '#C49253', '#6D86A3'];
    for (let i = 0; i < 3; i++) {
      const fx = 6 + i * 19;
      ctx.fillStyle = '#2A2521';
      ctx.fillRect(fx, 14, 14, 18);
      ctx.fillStyle = '#F4F1EA';
      ctx.fillRect(fx + 2, 16, 10, 14);
      ctx.fillStyle = colors[i];
      ctx.fillRect(fx + 3, 18, 8, 9);
    }
  } else if (decor === 'nexus_sign') {
    ctx.fillStyle = '#1B2220';
    ctx.fillRect(6, 12, 52, 22);
    ctx.strokeStyle = '#D99B52';
    ctx.lineWidth = 1;
    ctx.strokeRect(7.5, 13.5, 49, 19);
    ctx.fillStyle = '#F4F1EA';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NEXUS', 32, 22);
    ctx.fillStyle = '#6B8074';
    ctx.fillRect(14, 29, 36, 2);
  } else if (decor === 'origo_chart') {
    ctx.fillStyle = '#1E2B2A';
    ctx.fillRect(8, 10, 48, 28);
    ctx.fillStyle = '#7FB6C9';
    ctx.fillRect(12, 14, 16, 16);
    ctx.fillStyle = '#EAE4D8';
    ctx.fillRect(32, 15, 20, 2);
    ctx.fillRect(32, 20, 16, 2);
    ctx.fillRect(32, 25, 18, 2);
    ctx.fillStyle = '#D99B52';
    ctx.fillRect(12, 33, 40, 2);
  } else if (decor === 'trajectory') {
    ctx.fillStyle = '#3B2F27';
    ctx.fillRect(6, 12, 52, 24);
    ctx.fillStyle = '#F4F1EA';
    ctx.fillRect(8, 14, 48, 20);
    ctx.fillStyle = '#D99B52';
    ctx.fillRect(12, 23, 40, 2);
    [16, 27, 38, 48].forEach((px, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#6B8074' : '#7E6B94';
      ctx.fillRect(px - 3, 17, 6, 5);
      ctx.fillRect(px - 3, 27, 6, 4);
    });
  }

  const tex = finalizeTexture(c, 1, 1, true);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Classic nostalgic Habbo framed sunlit window showing stylized pixel sky & foliage outside!
 */
export function getHabboWindowTexture(isNight = false): THREE.CanvasTexture {
  const key = `habbo_window_${isNight ? 'night' : 'day'}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makePixelCanvas(48, 48);

  // Sky backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, 48);
  if (isNight) {
    grad.addColorStop(0, '#131C2B');
    grad.addColorStop(1, '#2B3A52');
  } else {
    grad.addColorStop(0, '#88BEDB');
    grad.addColorStop(0.65, '#C4E2EE');
    grad.addColorStop(1, '#E6EBD2');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 48, 48);

  if (isNight) {
    // Crisp pixel stars & warm moon
    ctx.fillStyle = '#F7E7B4';
    ctx.fillRect(34, 8, 4, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(10, 9, 1, 1);
    ctx.fillRect(18, 14, 1, 1);
    ctx.fillRect(26, 7, 1, 1);
    ctx.fillRect(8, 20, 1, 1);
  } else {
    // Pixel clouds + diagonal sunbeams
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(6, 9, 12, 4);
    ctx.fillRect(9, 7, 6, 2);
    ctx.fillRect(28, 13, 13, 4);
    ctx.fillStyle = 'rgba(255, 246, 205, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(18, 0);
    ctx.lineTo(44, 48);
    ctx.lineTo(24, 48);
    ctx.closePath();
    ctx.fill();
  }

  // Stylized Serra mountain / treetop silhouettes outside window
  ctx.fillStyle = isNight ? '#1A2B26' : '#5E8562';
  ctx.fillRect(0, 32, 48, 16);
  ctx.fillStyle = isNight ? '#243C32' : '#7BA273';
  ctx.fillRect(4, 27, 12, 8);
  ctx.fillRect(18, 29, 14, 7);
  ctx.fillRect(34, 25, 12, 10);

  // Crisp pixel mullion window crossbars
  ctx.fillStyle = '#2A2F2D';
  ctx.fillRect(0, 0, 48, 3);
  ctx.fillRect(0, 45, 48, 3);
  ctx.fillRect(0, 0, 3, 48);
  ctx.fillRect(45, 0, 3, 48);
  ctx.fillRect(23, 0, 2, 48);
  ctx.fillRect(0, 23, 48, 2);

  // Subtle pixel glass highlight streak
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.fillRect(6, 5, 2, 12);
  ctx.fillRect(28, 5, 2, 10);

  const tex = finalizeTexture(c, 1, 1, true);
  textureCache.set(key, tex);
  return tex;
}

export function disposeAllProceduralTextures(): void {
  textureCache.forEach((tex) => tex.dispose());
  textureCache.clear();
}
