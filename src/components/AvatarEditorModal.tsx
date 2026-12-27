import { RotateCcw, RotateCw, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_USER_PROFILE,
  HAIR_COLORS,
  OUTFIT_COLORS,
  PANTS_COLORS,
  SKIN_TONES,
} from '../data/defaults';
import { drawPixelAvatar } from '../engine/avatarPreview2d';
import type {
  AccessoryType,
  AvatarConfig,
  HairStyle,
  OutfitStyle,
} from '../types/nexus';

interface AvatarEditorModalProps {
  name: string;
  motto: string;
  config: AvatarConfig;
  onSave: (name: string, motto: string, config: AvatarConfig) => void;
  onClose: () => void;
}

const HAIR_OPTIONS: Array<{ id: HairStyle; label: string }> = [
  { id: 'parted', label: 'Lateral Volumoso' },
  { id: 'short', label: 'Curto' },
  { id: 'wavy', label: 'Ondulado' },
  { id: 'curly', label: 'Cacheado' },
  { id: 'bun', label: 'Coque' },
];

const OUTFIT_OPTIONS: Array<{ id: OutfitStyle; label: string }> = [
  { id: 'casual', label: 'Camisa Social' },
  { id: 'blazer', label: 'Blazer' },
  { id: 'labcoat', label: 'Jaleco' },
  { id: 'sweater', label: 'Suéter' },
];

const ACCESSORY_OPTIONS: Array<{ id: AccessoryType; label: string }> = [
  { id: 'glasses', label: 'Óculos Browline' },
  { id: 'none', label: 'Nenhum' },
  { id: 'badge', label: 'Crachá' },
  { id: 'headphones', label: 'Fones' },
];

const DIR8_LABELS = ['Sul', 'Sudeste', 'Leste', 'Nordeste', 'Norte', 'Noroeste', 'Oeste', 'Sudoeste'];

export function AvatarEditorModal({
  name,
  motto,
  config,
  onSave,
  onClose,
}: AvatarEditorModalProps) {
  const [draftName, setDraftName] = useState(name);
  const [draftMotto, setDraftMotto] = useState(motto);
  const [draft, setDraft] = useState<AvatarConfig>(config);
  const [previewDir8, setPreviewDir8] = useState<number>(1); // Default SE (reference 3/4 view)
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Architectural pedestal ring
          ctx.fillStyle = '#E4DFD2';
          ctx.beginPath();
          ctx.ellipse(96, 162, 48, 19, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#6B8074';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          drawPixelAvatar(
            ctx,
            96,
            156,
            draft,
            0,
            0,
            false,
            null,
            undefined,
            undefined,
            2.25,
            {
              time: now,
              isMainAvatar: true,
              dir8: previewDir8,
            }
          );
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [draft, previewDir8]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftName.trim().slice(0, 32) || 'Matheus';
    const cleanMotto = draftMotto.trim().slice(0, 80);
    onSave(cleanName, cleanMotto, draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121615]/78 p-4"
      onClick={onClose}
    >
      <div
        className="panel-enter w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2422]/15 bg-[#F4F1EA] text-[#1E2422] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#1E2422]/10 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-[#1E2422]">
              Personalizar Avatar
            </h2>
            <p className="text-xs text-[#1E2422]/60">
              Visual em pixel art isométrica com 8 orientações e detalhes assimétricos
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#1E2422]/60 transition-colors hover:bg-[#1E2422]/10 hover:text-[#1E2422]"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-6 p-6 md:grid-cols-[224px_1fr]">
          {/* Preview Column */}
          <div className="flex flex-col items-center justify-between rounded-xl border border-[#1E2422]/10 bg-[#ECE7DC] p-4">
            <canvas
              ref={canvasRef}
              width={192}
              height={192}
              className="pixel-canvas"
            />
            <div className="mt-1 text-center">
              <p className="text-sm font-semibold text-[#1E2422]">
                {draftName.trim() || 'Matheus'}
              </p>
              <p className="mt-0.5 line-clamp-2 text-xs text-[#1E2422]/65">
                {draftMotto.trim() || 'Explorando o NEXUS'}
              </p>
              <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wider text-[#6B8074]">
                Vista: {DIR8_LABELS[previewDir8]} ({previewDir8 + 1}/8)
              </p>
            </div>

            <div className="mt-3 flex w-full items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewDir8((d) => (d + 7) % 8)}
                title="Girar esquerda"
                className="inline-flex items-center gap-1 rounded-lg border border-[#1E2422]/15 bg-[#F4F1EA] px-2.5 py-1.5 text-xs font-medium text-[#1E2422] transition-colors hover:bg-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDir8((d) => (d + 1) % 8)}
                title="Girar direita"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#1E2422]/15 bg-[#F4F1EA] px-3 py-1.5 text-xs font-medium text-[#1E2422] transition-colors hover:bg-white"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Girar 45°
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDraft({ ...DEFAULT_USER_PROFILE.avatarConfig })}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1E2422]/8 px-2.5 py-1.5 text-[11px] font-medium text-[#1E2422]/80 transition-colors hover:bg-[#1E2422]/14"
            >
              <Sparkles className="h-3 w-3 text-[#6B8074]" />
              Restaurar visual Matheus
            </button>
          </div>

          {/* Controls Column */}
          <div className="max-h-[62vh] space-y-4 overflow-y-auto pr-1">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-[#1E2422]/75">
                  Nome do avatar
                </span>
                <input
                  type="text"
                  maxLength={32}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 text-sm text-[#1E2422] focus:border-[#6B8074] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#1E2422]/75">
                  Lema pessoal
                </span>
                <input
                  type="text"
                  maxLength={80}
                  value={draftMotto}
                  onChange={(e) => setDraftMotto(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 text-sm text-[#1E2422] focus:border-[#6B8074] focus:outline-none"
                />
              </label>
            </div>

            {/* Skin Tone */}
            <div>
              <span className="text-xs font-medium text-[#1E2422]/75">
                Tom de pele
              </span>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {SKIN_TONES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setDraft({ ...draft, skin: hex })}
                    className={`h-7 w-7 rounded-full border-2 transition-transform ${
                      draft.skin === hex
                        ? 'scale-110 border-[#1E2422]'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Tom de pele ${hex}`}
                  />
                ))}
              </div>
            </div>

            {/* Hair Style & Color */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-[#1E2422]/75">
                Cabelo
              </span>
              <div className="flex flex-wrap gap-1.5">
                {HAIR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, hairStyle: opt.id })}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      draft.hairStyle === opt.id
                        ? 'bg-[#1E2422] text-[#F4F1EA]'
                        : 'bg-[#E5E0D5] text-[#1E2422]/80 hover:bg-[#DAD4C7]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {HAIR_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setDraft({ ...draft, hairColor: hex })}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      draft.hairColor === hex
                        ? 'scale-110 border-[#1E2422]'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Cor de cabelo ${hex}`}
                  />
                ))}
              </div>
            </div>

            {/* Outfit Style & Color */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-[#1E2422]/75">
                Camisa / Traje
              </span>
              <div className="flex flex-wrap gap-1.5">
                {OUTFIT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, outfitStyle: opt.id })}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      draft.outfitStyle === opt.id
                        ? 'bg-[#1E2422] text-[#F4F1EA]'
                        : 'bg-[#E5E0D5] text-[#1E2422]/80 hover:bg-[#DAD4C7]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {OUTFIT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setDraft({ ...draft, outfitColor: hex })}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      draft.outfitColor === hex
                        ? 'scale-110 border-[#1E2422]'
                        : 'border-[#1E2422]/20'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Cor do traje ${hex}`}
                  />
                ))}
              </div>
            </div>

            {/* Pants & Accessories */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <span className="text-xs font-medium text-[#1E2422]/75">
                  Calça
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {PANTS_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setDraft({ ...draft, pantsColor: hex })}
                      className={`h-6 w-6 rounded-full border-2 transition-transform ${
                        draft.pantsColor === hex
                          ? 'scale-110 border-[#1E2422]'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Cor da calça ${hex}`}
                    />
                  ))}
                </div>
              </div>
              <div>
                <span className="text-xs font-medium text-[#1E2422]/75">
                  Acessório
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {ACCESSORY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDraft({ ...draft, accessory: opt.id })}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                        draft.accessory === opt.id
                          ? 'bg-[#6B8074] text-[#F4F1EA]'
                          : 'bg-[#E5E0D5] text-[#1E2422]/80 hover:bg-[#DAD4C7]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#1E2422]/10 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-sm font-medium text-[#1E2422]/70 transition-colors hover:bg-[#1E2422]/10"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#6B8074] px-5 py-2 text-sm font-medium text-[#F4F1EA] transition-colors hover:bg-[#586C61]"
              >
                Salvar avatar
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
