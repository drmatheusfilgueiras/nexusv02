import { useEffect, useRef } from 'react';
import {
  drawAvatarHeadPortrait,
  drawPixelAvatar,
} from '../engine/avatarPreview2d';
import type { AvatarConfig } from '../types/nexus';

interface AvatarHeadBadgeProps {
  config: AvatarConfig;
  size?: number;
  accentColor?: string;
  isMainAvatar?: boolean;
}

export function AvatarHeadBadge({
  config,
  size = 28,
  accentColor = '#6B8074',
  isMainAvatar = true,
}: AvatarHeadBadgeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    drawAvatarHeadPortrait(ctx, size, config, isMainAvatar);
    ctx.restore();
  }, [config, size, isMainAvatar]);

  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#1E2422]/20"
      style={{
        width: size,
        height: size,
        backgroundColor: `${accentColor}26`,
      }}
    >
      <canvas
        ref={canvasRef}
        className="pixel-canvas block"
        style={{ width: size, height: size }}
      />
    </div>
  );
}

interface AvatarFullPreviewProps {
  config: AvatarConfig;
  size?: number;
  isMainAvatar?: boolean;
}

export function AvatarFullPreview({
  config,
  size = 64,
  isMainAvatar = true,
}: AvatarFullPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);
    drawPixelAvatar(
      ctx,
      size / 2,
      size * 0.88,
      config,
      0,
      0,
      false,
      null,
      undefined,
      undefined,
      size / 66,
      { isMainAvatar, dir8: 1 }
    );
    ctx.restore();
  }, [config, size, isMainAvatar]);

  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#F4F1EA]/12 bg-[#171C1A]"
      style={{ width: size, height: size }}
    >
      <canvas
        ref={canvasRef}
        className="pixel-canvas block"
        style={{ width: size, height: size }}
      />
    </div>
  );
}
