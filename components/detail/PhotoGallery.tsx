"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { photoUrl } from "@/lib/cloudinary";

export type GalleryPhoto = { key: string; label: string; url: string; rotation: number };

export default function PhotoGallery({ photos, alt }: { photos: GalleryPhoto[]; alt: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const current = photos[active];

  return (
    <div className="space-y-3">
      <button type="button" onClick={() => current && setZoom(true)} disabled={!current}
        className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100"
        aria-label="Agrandir la photo">
        <img src={current ? photoUrl(current.url, current.rotation, 1000) : "/placeholder.svg"} alt={alt}
          className="max-h-full max-w-full object-contain" />
      </button>

      {photos.length > 1 && (
        <div className="grid grid-cols-3 gap-2">
          {photos.map((p, i) => (
            <button key={p.key} type="button" onClick={() => setActive(i)}
              className={`overflow-hidden rounded-2xl bg-white p-1 ring-2 transition ${i === active ? "ring-indigo-500" : "ring-transparent opacity-70"}`}>
              <img src={photoUrl(p.url, p.rotation, 200)} alt={p.label} loading="lazy" className="aspect-square w-full object-contain" />
              <span className="block pb-1 text-center text-[10px] font-black uppercase tracking-widest text-slate-500">{p.label}</span>
            </button>
          ))}
        </div>
      )}

      {zoom && current && (
        <div role="dialog" aria-modal="true" onClick={() => setZoom(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <img src={photoUrl(current.url, current.rotation, 1800)} alt={alt} className="max-h-full max-w-full object-contain" />
          <span className="absolute right-4 top-4 rounded-full bg-white/20 px-4 py-2 text-white">✕</span>
        </div>
      )}
    </div>
  );
}
