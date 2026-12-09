"use client";
/* eslint-disable @next/next/no-img-element */
import { useRef } from "react";

export type PhotoState = {
  url: string | null; // photo déjà enregistrée
  file: File | null; // nouvelle photo à envoyer
  preview: string | null; // aperçu local (blob)
  rotation: number;
};

export const emptyPhoto: PhotoState = { url: null, file: null, preview: null, rotation: 0 };

type Props = {
  label: string;
  photo: PhotoState;
  onChange: (next: PhotoState) => void;
};

export default function PhotoSlot({ label, photo, onChange }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const src = photo.preview ?? photo.url;

  function pick(file: File | undefined) {
    if (!file) return;
    onChange({ url: photo.url, file, preview: URL.createObjectURL(file), rotation: 0 });
  }

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-3">
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p>

      <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-slate-100">
        {src ? (
          <img
            src={src}
            alt={label}
            className="h-full w-full object-contain p-2 transition-transform duration-300"
            style={{ transform: `rotate(${photo.rotation}deg)` }}
          />
        ) : (
          <span className="text-4xl text-slate-300">📷</span>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => cameraRef.current?.click()}
          className="rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white active:scale-95">
          📷 Photo
        </button>
        <button type="button" onClick={() => galleryRef.current?.click()}
          className="rounded-xl bg-slate-100 py-3 text-sm font-bold text-slate-700 active:scale-95">
          🖼️ Galerie
        </button>
        {src && (
          <>
            <button type="button"
              onClick={() => onChange({ ...photo, rotation: (photo.rotation + 90) % 360 })}
              className="rounded-xl bg-slate-100 py-3 text-sm font-bold text-slate-700 active:scale-95">
              🔄 Pivoter
            </button>
            <button type="button" onClick={() => onChange(emptyPhoto)}
              className="rounded-xl bg-red-50 py-3 text-sm font-bold text-red-600 active:scale-95">
              🗑️ Retirer
            </button>
          </>
        )}
      </div>

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden
        onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={galleryRef} type="file" accept="image/*" hidden
        onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}
