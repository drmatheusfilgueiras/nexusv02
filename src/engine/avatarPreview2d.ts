import type { AvatarConfig, Direction, EmoteType } from '../types/nexus';

const OUTLINE = '#1A1614';

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * Stylized Habbo-inspired pixel-art avatar renderer used for UI portraits
 * (Dock, Profile, Avatar Editor). Supports 4 or 8 orientations and preserves
 * Matheus's exact asymmetric left forearm tattoo + silver wristwatch,
 * browline glasses, full beard, rolled-up button-up shirt, beige chinos & white sneakers.
 */
export function drawPixelAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  config: AvatarConfig,
  dir: Direction | number,
  walkFrame: number,
  isSitting: boolean,
  emote: EmoteType | null,
  label?: string,
  roleBadge?: string,
  scale = 1,
  options?: {
    time?: number;
    holdingCoffee?: boolean;
    isSelected?: boolean;
    isMainAvatar?: boolean;
    dir8?: number; // 0:S, 1:SE, 2:E, 3:NE, 4:N, 5:NW, 6:W, 7:SW
  }
) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.scale(scale, scale);

  const isMain = options?.isMainAvatar ?? true;
  const time = options?.time ?? 0;
  const isBlinking = time > 0 && Math.floor(time / 140) % 29 === 0;
  const bob = isSitting ? 3 : Math.abs(Math.sin(walkFrame)) * -3;
  const legSwing = isSitting ? 0 : Math.sin(walkFrame) * 3;

  // Map 4-dir or 8-dir into facing parameters
  const d8 =
    options?.dir8 !== undefined
      ? ((options.dir8 % 8) + 8) % 8
      : dir === 0
        ? 1
        : dir === 1
          ? 7
          : dir === 2
            ? 5
            : 3;

  const facingBack = d8 === 3 || d8 === 4 || d8 === 5;
  const facingLeft = d8 === 5 || d8 === 6 || d8 === 7;
  const facingRight = d8 === 1 || d8 === 2 || d8 === 3;
  const faceShift = d8 === 0 || d8 === 4 ? 0 : facingRight ? 2 : -2;

  // Screen side for anatomical LEFT arm (tattoo + watch):
  // When facing front/SE/S/SW -> anatomical left is on screen RIGHT (+X)!
  // When facing back/NW/N/NE -> anatomical left is on screen LEFT (-X)!
  const leftArmOnScreenRight = !facingBack;
  const rolledSleeves = isMain || config.outfitStyle === 'casual';
  const whiteSneakers = isMain || config.outfitStyle === 'casual';

  if (options?.isSelected) {
    ctx.strokeStyle = '#E6AA5E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground shadow directly beneath sneakers
  ctx.fillStyle = 'rgba(18, 20, 19, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 12, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // ==================== LEGS (BEIGE CHINOS) & WHITE SNEAKERS ====================
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.25;
  const pantsDark = shadeHex(config.pantsColor, -18);

  const drawShoe = (sx: number, sy: number) => {
    ctx.fillStyle = whiteSneakers ? '#F3F0EA' : '#242927';
    ctx.fillRect(sx, sy, 6.5, 3.8);
    ctx.fillStyle = whiteSneakers ? '#D6D0C6' : '#181B1A';
    ctx.fillRect(sx, sy + 2.6, 6.5, 1.2);
    ctx.strokeStyle = OUTLINE;
    ctx.strokeRect(sx, sy, 6.5, 3.8);
    if (whiteSneakers) {
      ctx.fillStyle = '#B8B1A6';
      ctx.fillRect(sx + 1.5, sy + 0.8, 3, 1);
    }
  };

  if (isSitting) {
    ctx.fillStyle = config.pantsColor;
    ctx.fillRect(-7, -9 + bob, 6, 8);
    ctx.strokeRect(-7, -9 + bob, 6, 8);
    ctx.fillRect(1, -9 + bob, 6, 8);
    ctx.strokeRect(1, -9 + bob, 6, 8);
    drawShoe(-7.5, -2.5 + bob);
    drawShoe(1.5, -2.5 + bob);
  } else {
    ctx.fillStyle = config.pantsColor;
    ctx.fillRect(-6, -14 + bob + legSwing, 5.2, 13);
    ctx.fillStyle = pantsDark;
    ctx.fillRect(-6, -14 + bob + legSwing, 1.6, 13);
    ctx.strokeRect(-6, -14 + bob + legSwing, 5.2, 13);

    ctx.fillStyle = config.pantsColor;
    ctx.fillRect(0.8, -14 + bob - legSwing, 5.2, 13);
    ctx.fillStyle = pantsDark;
    ctx.fillRect(0.8, -14 + bob - legSwing, 1.6, 13);
    ctx.strokeRect(0.8, -14 + bob - legSwing, 5.2, 13);

    drawShoe(-6.8, -2.6 + bob + legSwing);
    drawShoe(0.6, -2.6 + bob - legSwing);
  }

  // ==================== TORSO (BLACK BUTTON-UP SHIRT) ====================
  ctx.fillStyle = config.outfitColor;
  ctx.fillRect(-9, -30 + bob, 18, 17);
  ctx.fillStyle = shadeHex(config.outfitColor, -16);
  ctx.fillRect(facingLeft ? 5 : -9, -30 + bob, 4, 17);
  ctx.strokeStyle = OUTLINE;
  ctx.strokeRect(-9, -30 + bob, 18, 17);

  if (!facingBack) {
    if (config.outfitStyle === 'casual') {
      // Open V-collar exposing neck + crisp front button placket
      ctx.fillStyle = config.skin;
      ctx.fillRect(-2.2 + faceShift * 0.4, -30 + bob, 4.4, 3.6);
      ctx.fillStyle = shadeHex(config.outfitColor, 16);
      ctx.fillRect(-5 + faceShift * 0.4, -30 + bob, 2.8, 3.2);
      ctx.fillRect(2.2 + faceShift * 0.4, -30 + bob, 2.8, 3.2);
      // Center button line & subtle buttons
      ctx.fillStyle = shadeHex(config.outfitColor, -22);
      ctx.fillRect(-0.5 + faceShift * 0.5, -26 + bob, 1.2, 13);
      ctx.fillStyle = '#6B6561';
      ctx.fillRect(-0.5 + faceShift * 0.5, -24 + bob, 1.4, 1.4);
      ctx.fillRect(-0.5 + faceShift * 0.5, -20 + bob, 1.4, 1.4);
      ctx.fillRect(-0.5 + faceShift * 0.5, -16 + bob, 1.4, 1.4);
    } else if (config.outfitStyle === 'blazer') {
      ctx.fillStyle = '#F4F1EA';
      ctx.fillRect(-3, -30 + bob, 6, 9);
      ctx.fillStyle = shadeHex(config.outfitColor, -24);
      ctx.fillRect(-9, -30 + bob, 4, 17);
      ctx.fillRect(5, -30 + bob, 4, 17);
    } else if (config.outfitStyle === 'labcoat') {
      ctx.fillStyle = '#6D86A3';
      ctx.fillRect(-2, -30 + bob, 4, 12);
    } else if (config.outfitStyle === 'sweater') {
      ctx.fillStyle = shadeHex(config.outfitColor, 18);
      ctx.fillRect(-7, -30 + bob, 14, 3);
    }
  }

  // ==================== ARMS (ASYMMETRIC LEFT FOREARM TATTOO + SILVER WRISTWATCH) ====================
  const waving = emote === 'wave';
  const holdingCoffee = Boolean(options?.holdingCoffee || emote === 'coffee');

  const drawSingleArm = (screenX: number, isAnatomicalLeft: boolean, raiseWave: boolean) => {
    const hasTattooWatch = isMain && isAnatomicalLeft;
    ctx.strokeStyle = OUTLINE;

    if (raiseWave) {
      const waveOffset = Math.sin(time * 0.018) * 1.5;
      ctx.fillStyle = config.outfitColor;
      ctx.fillRect(screenX, -38 + bob + waveOffset, 4.2, 8);
      ctx.strokeRect(screenX, -38 + bob + waveOffset, 4.2, 8);
      ctx.fillStyle = config.skin;
      ctx.fillRect(screenX, -42 + bob + waveOffset, 4.2, 4.5);
      ctx.strokeRect(screenX, -42 + bob + waveOffset, 4.2, 4.5);
      return;
    }

    if (rolledSleeves) {
      // Rolled-up upper sleeve
      ctx.fillStyle = config.outfitColor;
      ctx.fillRect(screenX, -29 + bob, 4.2, 7);
      ctx.strokeRect(screenX, -29 + bob, 4.2, 7);
      // Folded cuff roll
      ctx.fillStyle = shadeHex(config.outfitColor, 14);
      ctx.fillRect(screenX - 0.5, -23 + bob, 5.2, 2.2);
      ctx.strokeRect(screenX - 0.5, -23 + bob, 5.2, 2.2);
      // Exposed warm forearm & hand
      ctx.fillStyle = config.skin;
      ctx.fillRect(screenX + 0.2, -21 + bob, 3.8, 7.5);
      ctx.strokeRect(screenX + 0.2, -21 + bob, 3.8, 7.5);

      if (hasTattooWatch) {
        // Subtle geometric pixel tattoo on Matheus's left forearm
        ctx.fillStyle = '#4E463F';
        ctx.fillRect(screenX + 1.1, -20 + bob, 2.1, 1);
        ctx.fillRect(screenX + 1.5, -18.8 + bob, 1.6, 1.4);
        // Silver metallic wristwatch at left wrist
        ctx.fillStyle = '#DCE3E8';
        ctx.fillRect(screenX - 0.3, -16.8 + bob, 4.8, 2.2);
        ctx.fillStyle = '#2B3236';
        ctx.fillRect(screenX + 1.2, -16.5 + bob, 1.8, 1.5);
      }
    } else {
      ctx.fillStyle = config.outfitColor;
      ctx.fillRect(screenX, -29 + bob, 4.2, 12);
      ctx.strokeRect(screenX, -29 + bob, 4.2, 12);
      ctx.fillStyle = config.skin;
      ctx.fillRect(screenX, -17.5 + bob, 4.2, 3.5);
      ctx.strokeRect(screenX, -17.5 + bob, 4.2, 3.5);
    }
  };

  // Screen Left arm (-13.2) and Screen Right arm (+9)
  drawSingleArm(-13.2, !leftArmOnScreenRight, false);
  drawSingleArm(9, leftArmOnScreenRight, waving);

  if (holdingCoffee && !waving) {
    ctx.fillStyle = '#F4F1EA';
    ctx.fillRect(11, -22 + bob, 5.5, 5.5);
    ctx.strokeStyle = OUTLINE;
    ctx.strokeRect(11, -22 + bob, 5.5, 5.5);
    ctx.fillStyle = '#5E3D28';
    ctx.fillRect(12, -22 + bob, 3.5, 1.8);
  }

  if (config.accessory === 'badge' && !facingBack) {
    ctx.fillStyle = '#D99B52';
    ctx.fillRect(3, -25 + bob, 4, 5);
  }

  // ==================== HEAD, BEARD, SMILE & BROWLINE GLASSES ====================
  ctx.fillStyle = config.skin;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.roundRect(-10.5, -49 + bob, 21, 19.5, 4.5);
  ctx.fill();

  // Subtle faded temple shading on sides
  ctx.fillStyle = shadeHex(config.skin, -22);
  ctx.fillRect(-10, -45 + bob, 2.4, 7);
  ctx.fillRect(7.6, -45 + bob, 2.4, 7);

  ctx.beginPath();
  ctx.roundRect(-10.5, -49 + bob, 21, 19.5, 4.5);
  ctx.stroke();

  if (!facingBack) {
    // Full dark beard & mustache for Matheus
    if (isMain) {
      const beard = shadeHex(config.hairColor, -8);
      ctx.fillStyle = beard;
      ctx.beginPath();
      ctx.roundRect(-10, -37 + bob, 20, 8, 3.5);
      ctx.fill();
      // Mustache arch
      ctx.fillRect(-5.5 + faceShift, -36.5 + bob, 11, 2.5);
      // Warm friendly white smile inside beard
      ctx.fillStyle = '#FAF6F0';
      ctx.fillRect(-3.2 + faceShift, -34.2 + bob, 6.4, 2);
      ctx.fillStyle = '#BA6F5E';
      ctx.fillRect(-2.4 + faceShift, -32.4 + bob, 4.8, 1);
    } else {
      ctx.fillStyle = '#8F5A45';
      ctx.fillRect(-2 + faceShift, -33.5 + bob, 4.5, 1.5);
    }

    // Thick dark eyebrows
    ctx.fillStyle = config.hairColor;
    ctx.fillRect(-6.5 + faceShift, -43.2 + bob, 5, 1.5);
    ctx.fillRect(1.8 + faceShift, -43.2 + bob, 5, 1.5);

    // Expressive eyes
    if (isBlinking) {
      ctx.fillStyle = '#1E1A18';
      ctx.fillRect(-5.5 + faceShift, -39.5 + bob, 3.5, 1.3);
      ctx.fillRect(2.2 + faceShift, -39.5 + bob, 3.5, 1.3);
    } else {
      ctx.fillStyle = '#FAF9F5';
      ctx.fillRect(-5.8 + faceShift, -41 + bob, 3.5, 3.4);
      ctx.fillRect(2.2 + faceShift, -41 + bob, 3.5, 3.4);
      ctx.fillStyle = '#1B1614';
      ctx.fillRect(-5.2 + faceShift, -41 + bob, 2.5, 3.2);
      ctx.fillRect(2.6 + faceShift, -41 + bob, 2.5, 3.2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-5.2 + faceShift, -41 + bob, 1, 1);
      ctx.fillRect(2.6 + faceShift, -41 + bob, 1, 1);
    }

    // Browline glasses (dark charcoal upper rim + thin silver lower rim!)
    if (config.accessory === 'glasses') {
      // Lower silver wire rim
      ctx.strokeStyle = '#E4E9EC';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-7 + faceShift, -41.5 + bob, 5.8, 5);
      ctx.strokeRect(1.2 + faceShift, -41.5 + bob, 5.8, 5);
      // Bridge
      ctx.beginPath();
      ctx.moveTo(-1.2 + faceShift, -39.8 + bob);
      ctx.lineTo(1.2 + faceShift, -39.8 + bob);
      ctx.stroke();
      // Thick dark top brow rim
      ctx.fillStyle = '#181A1B';
      ctx.fillRect(-7.4 + faceShift, -42.2 + bob, 6.6, 1.7);
      ctx.fillRect(0.8 + faceShift, -42.2 + bob, 6.6, 1.7);
    }
  }

  // ==================== VOLUMINOUS SWEPT HAIR ====================
  ctx.fillStyle = config.hairColor;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.25;

  if (config.hairStyle === 'parted' || (isMain && config.hairStyle === 'short')) {
    // Voluminous swept top quiff matching reference
    ctx.beginPath();
    ctx.roundRect(-11.5, -54.5 + bob, 23, 9.5, 3.5);
    ctx.fill();
    ctx.stroke();
    // Layered textured strands highlight
    ctx.fillStyle = shadeHex(config.hairColor, 26);
    ctx.fillRect(-7, -53 + bob, 13, 1.8);
    ctx.fillRect(-4, -50.2 + bob, 11, 1.5);
    if (facingBack) {
      ctx.fillStyle = config.hairColor;
      ctx.fillRect(-10.5, -46 + bob, 21, 14);
      ctx.strokeRect(-10.5, -46 + bob, 21, 14);
    }
  } else if (config.hairStyle === 'short') {
    ctx.fillRect(-11, -52 + bob, 22, 7.5);
    ctx.strokeRect(-11, -52 + bob, 22, 7.5);
    ctx.fillStyle = shadeHex(config.hairColor, 24);
    ctx.fillRect(-8, -50.5 + bob, 12, 1.8);
    if (facingBack) {
      ctx.fillStyle = config.hairColor;
      ctx.fillRect(-10, -45 + bob, 20, 12);
    }
  } else if (config.hairStyle === 'wavy') {
    ctx.fillRect(-11, -53 + bob, 22, 9);
    ctx.strokeRect(-11, -53 + bob, 22, 9);
    ctx.fillRect(-12, -46 + bob, 4, 11);
    ctx.fillRect(8, -46 + bob, 4, 11);
    if (facingBack) {
      ctx.fillRect(-11, -45 + bob, 22, 14);
    }
  } else if (config.hairStyle === 'curly') {
    for (let cx2 = -9; cx2 <= 9; cx2 += 6) {
      ctx.beginPath();
      ctx.arc(cx2, -50 + bob, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (config.hairStyle === 'bun') {
    ctx.fillRect(-11, -52 + bob, 22, 7);
    ctx.strokeRect(-11, -52 + bob, 22, 7);
    ctx.beginPath();
    ctx.arc(0, -56 + bob, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (config.accessory === 'headphones') {
    ctx.strokeStyle = '#3B4248';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -45 + bob, 12, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#6D86A3';
    ctx.fillRect(-13.5, -45 + bob, 4, 8);
    ctx.fillRect(9.5, -45 + bob, 4, 8);
  }

  if (emote) {
    const emoteIcons: Record<EmoteType, string> = {
      wave: '👋',
      coffee: '☕',
      clap: '👏',
      idea: '💡',
      heart: '♥',
    };
    ctx.fillStyle = 'rgba(244, 241, 234, 0.96)';
    ctx.beginPath();
    ctx.arc(0, -66 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = emote === 'heart' ? '#B85D53' : '#1E2422';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoteIcons[emote], 0, -65 + bob);
    ctx.textBaseline = 'alphabetic';
  }

  if (label) {
    ctx.font = '600 10px "DM Sans", sans-serif';
    const tw = ctx.measureText(label).width + 10;
    ctx.fillStyle = options?.isSelected
      ? 'rgba(217, 155, 82, 0.94)'
      : 'rgba(24, 29, 27, 0.84)';
    ctx.beginPath();
    ctx.roundRect(-tw / 2, 7, tw, 15, 3);
    ctx.fill();
    ctx.fillStyle = options?.isSelected ? '#1E2422' : '#F4F1EA';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, 18);
    if (roleBadge) {
      ctx.font = '500 8.5px "DM Sans", sans-serif';
      ctx.fillStyle = 'rgba(244, 241, 234, 0.72)';
      ctx.fillText(roleBadge, 0, 29);
    }
  }

  ctx.restore();
}

export function drawAvatarHeadPortrait(
  ctx: CanvasRenderingContext2D,
  size: number,
  config: AvatarConfig,
  isMainAvatar = true
) {
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  const scale = size / 34;
  drawPixelAvatar(
    ctx,
    size / 2,
    size * 1.52,
    config,
    0,
    0,
    false,
    null,
    undefined,
    undefined,
    scale,
    { isMainAvatar, dir8: 1 }
  );
  ctx.restore();
}
