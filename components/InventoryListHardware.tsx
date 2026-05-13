'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link'; // 👈 On importe Link ici

interface Hardware {
  id: number;
  name: string;
  model: string;
  region: string;
  photo_front: string;
  status: string;
  rotation_front: number;
}

export default function InventoryListHardware() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getRotatedUrl = (url: string, rotation: number) => {
    if (!url) return "/placeholder.png"; 
    if (!rotation || rotation === 0) return url;
    return url.replace("/upload/", `/upload/a_${rotation}/`);
  };

  useEffect(() => {
    const fetchHardware = async () => {
      try {
        const response = await fetch('/api/hardware', {
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        setItems(Array.isArray(data) ? data : []);
      } catch (err: any) {
        setError("Erreur de connexion : " + err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchHardware();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center p-10">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        <span className="ml-3 text-slate-600 font-medium">Chargement...</span>
      </div>
    );
  }

  if (error) return <div className="text-red-700 p-4">⚠️ Erreur : {error}</div>;

  if (items.length === 0) return <div className="text-center p-10">Aucun matériel trouvé.</div>;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((item) => (
        /* 1. On enveloppe la carte avec Link */
        /* 2. On pointe vers /hardware/[id] */
        <Link href={`/hardware/${item.id}`} key={item.id} className="group">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden group-hover:shadow-lg group-hover:border-indigo-300 transition-all cursor-pointer h-full">
            
            {/* Image Cloudinary */}
            <div className="h-48 w-full bg-slate-200 relative overflow-hidden">
              {item.photo_front ? (
                <img 
                  src={getRotatedUrl(item.photo_front, item.rotation_front)} 
                  alt={item.name}
                  className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="flex items-center justify-center h-full text-slate-400">📷 Pas de photo</div>
              )}
              <div className="absolute top-3 right-3 bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-xs font-bold shadow-sm">
                {item.region}
              </div>
            </div>

            <div className="p-4">
              <h3 className="font-bold text-slate-900 text-lg leading-tight mb-1 group-hover:text-indigo-600 transition-colors">
                {item.name}
              </h3>
              <p className="text-slate-500 text-sm mb-3">{item.model || 'Modèle non précisé'}</p>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold px-2 py-1 rounded-md ${item.status === 'Collection' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                  {item.status}
                </span>
                <span className="text-indigo-500 text-xs font-black opacity-0 group-hover:opacity-100 transition-opacity">
                  VOIR FICHE →
                </span>
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
