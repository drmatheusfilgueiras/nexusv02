import {
  Copy,
  Move,
  PackagePlus,
  Palette,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { CATALOG_MAP, COLOR_SWATCHES } from '../data/catalog';
import type { PlacedFurniture } from '../types/nexus';
import type { ScreenAnchor } from './Nexus3DViewport';

interface FloatingFurnitureBarProps {
  furniture: PlacedFurniture;
  anchor: ScreenAnchor | null;
  builderMode: boolean;
  onInteract: (f: PlacedFurniture) => void;
  onEnterBuilder: () => void;
  onMove: () => void;
  onRotate: () => void;
  onDuplicate: () => void;
  onColorChange: (hex: string) => void;
  onStashToInventory: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export function FloatingFurnitureBar({
  furniture,
  anchor,
  builderMode,
  onInteract,
  onEnterBuilder,
  onMove,
  onRotate,
  onDuplicate,
  onColorChange,
  onStashToInventory,
  onDelete,
  onClose,
}: FloatingFurnitureBarProps) {
  const [showColors, setShowColors] = useState(false);
  const cat = CATALOG_MAP[furniture.catalogId];
  if (!cat) return null;

  // Clamp bar comfortably inside the viewport so it never clips under top/bottom bars
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const rawX = anchor ? anchor.x : vw / 2;
  const rawY = anchor ? anchor.y - 22 : vh - 140;

  const clampedX = Math.max(190, Math.min(vw - 190, rawX));
  const clampedY = Math.max(88, Math.min(vh - 135, rawY));

  return (
    <div
      className="fixed z-30 -translate-x-1/2 -translate-y-full"
      style={{ left: clampedX, top: clampedY }}
    >
      <div className="panel-enter flex flex-col items-center gap-1.5">
        {/* Inline Color Picker Popover */}
        {showColors && builderMode && (
          <div className="flex items-center gap-1.5 rounded-xl border border-[#F4F1EA]/15 bg-[#1B211F]/96 px-3 py-2 shadow-xl">
            <span className="text-[10px] font-medium text-[#F4F1EA]/65">Cor:</span>
            {COLOR_SWATCHES.map((sw) => {
              const active = (furniture.colorVariant || '') === sw.hex;
              return (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => onColorChange(sw.hex)}
                  title={sw.label}
                  className={`h-5 w-5 rounded-full border transition-transform ${
                    active
                      ? 'scale-110 border-[#F4F1EA] ring-1 ring-[#D99B52]'
                      : 'border-[#F4F1EA]/25 hover:scale-105'
                  }`}
                  style={{
                    background:
                      sw.hex || 'linear-gradient(135deg, #6B8074 50%, #9C7A5B 50%)',
                  }}
                />
              );
            })}
          </div>
        )}

        {/* Main Floating Action Pill */}
        <div className="flex items-center gap-1 rounded-xl border border-[#F4F1EA]/15 bg-[#1B211F]/96 px-2.5 py-1.5 text-[#F4F1EA] shadow-2xl">
          <div className="max-w-[140px] pr-1.5">
            <p className="truncate text-[11px] font-semibold text-[#F4F1EA]">
              {furniture.label || cat.name}
            </p>
            <p className="truncate text-[9px] text-[#F4F1EA]/50">
              {cat.width}×{cat.depth}
              {cat.interactiveType ? ' · Interativo' : ''}
            </p>
          </div>

          <div className="h-5 w-px bg-[#F4F1EA]/12" />

          {cat.interactiveType && (
            <button
              type="button"
              onClick={() => onInteract(furniture)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#6B8074] px-2.5 py-1.5 text-[11px] font-semibold text-[#F4F1EA] transition-colors hover:bg-[#586C61]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Abrir
            </button>
          )}

          {builderMode ? (
            <>
              <button
                type="button"
                onClick={onMove}
                title="Mover"
                className="rounded-lg p-1.5 text-[#F4F1EA]/80 transition-colors hover:bg-[#F4F1EA]/12 hover:text-[#F4F1EA]"
              >
                <Move className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onRotate}
                title="Girar 90°"
                className="rounded-lg p-1.5 text-[#F4F1EA]/80 transition-colors hover:bg-[#F4F1EA]/12 hover:text-[#F4F1EA]"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowColors((s) => !s)}
                title="Cor e acabamento"
                className={`rounded-lg p-1.5 transition-colors ${
                  showColors
                    ? 'bg-[#D99B52] text-[#1E2422]'
                    : 'text-[#F4F1EA]/80 hover:bg-[#F4F1EA]/12 hover:text-[#F4F1EA]'
                }`}
              >
                <Palette className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onDuplicate}
                title="Duplicar peça"
                className="rounded-lg p-1.5 text-[#F4F1EA]/80 transition-colors hover:bg-[#F4F1EA]/12 hover:text-[#F4F1EA]"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onStashToInventory}
                title="Guardar no inventário"
                className="rounded-lg p-1.5 text-[#A7C4B5] transition-colors hover:bg-[#6B8074]/25"
              >
                <PackagePlus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onDelete}
                title="Excluir"
                className="rounded-lg p-1.5 text-[#E5988F] transition-colors hover:bg-[#B85D53]/25"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onEnterBuilder}
              className="inline-flex items-center gap-1 rounded-lg bg-[#28312D] px-2.5 py-1.5 text-[11px] font-medium text-[#F4F1EA]/85 transition-colors hover:bg-[#34403B]"
              title="Editar no Modo Construtor"
            >
              <SlidersHorizontal className="h-3 w-3" />
              Editar
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#F4F1EA]/45 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            aria-label="Fechar seleção"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
