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
  onConfigure: () => void;
  onEnterBuilder: () => void;
  onMove: () => void;
  onRotate: () => void;
  onDuplicate: () => void;
  onColorChange: (hex: string) => void;
  onPartChange: (partId: string, hex: string) => void;
  onGalleryImage: (file: File) => void;
  onCycleMode: () => void;
  onLightIntensity: (value: string) => void;
  onFootrestMove: (dx: number, dz: number) => void;
  onStashToInventory: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export function FloatingFurnitureBar({
  furniture,
  anchor,
  builderMode,
  onInteract,
  onConfigure,
  onEnterBuilder,
  onMove,
  onRotate,
  onDuplicate,
  onColorChange,
  onPartChange,
  onGalleryImage,
  onCycleMode,
  onLightIntensity,
  onFootrestMove,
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
          <div className="flex max-h-64 flex-col gap-1.5 overflow-y-auto rounded-xl border border-[#F4F1EA]/15 bg-[#1B211F]/96 px-3 py-2 shadow-xl">
            <div className="flex items-center gap-1.5">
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
            {cat.materialSlots?.map(slot => <div key={slot.id} className="flex items-center gap-1"><span className="w-20 truncate text-[10px] text-[#F4F1EA]/65">{slot.label}</span>{slot.options.map(hex => <button key={hex} type="button" title={`${slot.label} ${hex}`} onClick={() => onPartChange(slot.id, hex)} className={`h-4 w-4 rounded-full border ${furniture.materialParts?.[slot.id] === hex ? 'border-white ring-1 ring-[#D99B52]' : 'border-white/25'}`} style={{background:hex}} />)}<input aria-label={`Cor personalizada: ${slot.label}`} type="color" value={furniture.materialParts?.[slot.id] || slot.options[0]} onChange={e => onPartChange(slot.id,e.target.value)} className="h-5 w-5 cursor-pointer border-0 bg-transparent" /></div>)}
          </div>
        )}
        {builderMode && furniture.catalogId === 'NX01-29' && <label className="cursor-pointer rounded-lg border border-[#F4F1EA]/15 bg-[#1B211F] px-2 py-1 text-[10px] text-[#F4F1EA]">Adicionar imagem local<input type="file" accept="image/*" className="hidden" onChange={e => { const file = e.target.files?.[0]; if (file) onGalleryImage(file); e.target.value = ''; }} /></label>}
        {furniture.catalogId === 'NX01-15' && <button type="button" onClick={onCycleMode} className="rounded-lg border border-[#F4F1EA]/15 bg-[#1B211F] px-2 py-1 text-[10px] text-[#F4F1EA]">Modo: {furniture.materialParts?.mode === 'wash' ? 'Lavar' : furniture.materialParts?.mode === 'cure' ? 'Curar' : 'Desligado'}</button>}
        {builderMode && furniture.catalogId === 'NX01-25' && <label className="flex items-center gap-2 rounded-lg border border-[#F4F1EA]/15 bg-[#1B211F] px-2 py-1 text-[10px] text-[#F4F1EA]">Intensidade<input type="range" min="0" max="1" step="0.1" value={furniture.materialParts?.intensity || '0.7'} onChange={e => onLightIntensity(e.target.value)} /></label>}
        {builderMode && furniture.catalogId === 'NX01-26' && <div className="flex items-center gap-1 rounded-lg border border-[#F4F1EA]/15 bg-[#1B211F] px-2 py-1 text-[10px] text-[#F4F1EA]"><span>Apoio:</span>{([['←',-.25,0],['→',.25,0],['↑',0,-.25],['↓',0,.25]] as Array<[string,number,number]>).map(([label,dx,dz]) => <button key={label} type="button" onClick={() => onFootrestMove(dx,dz)} className="rounded bg-[#323D38] px-1.5 py-0.5" title={`Mover apoio ${label}`}>{label}</button>)}</div>}

        {/* Main Floating Action Pill */}
        <div className="flex items-center gap-1 rounded-xl border border-[#F4F1EA]/15 bg-[#1B211F]/96 px-2.5 py-1.5 text-[#F4F1EA] shadow-2xl">
          <div className="max-w-[140px] pr-1.5">
            <p className="truncate text-[11px] font-semibold text-[#F4F1EA]">
              {furniture.label || cat.name}
            </p>
            <p className="truncate text-[9px] text-[#F4F1EA]/50">
              {cat.width}×{cat.depth}
              {' · Interativo'}
            </p>
          </div>

          <div className="h-5 w-px bg-[#F4F1EA]/12" />

          {!cat.sittable && !cat.isRug && (
            <button
              type="button"
              onClick={() => onInteract(furniture)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#6B8074] px-2.5 py-1.5 text-[11px] font-semibold text-[#F4F1EA] transition-colors hover:bg-[#586C61]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Abrir
            </button>
          )}
          <button type="button" onClick={onConfigure} title="Configurar ação do objeto" className="rounded-lg px-2 py-1.5 text-[11px] text-[#F4F1EA]/80 hover:bg-[#F4F1EA]/12">Editar ação</button>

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
