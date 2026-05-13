'use client';

import { useEffect, useState } from 'react';

interface Hardware {
  id: number;
  name: string;
  model: string;
  region: string;
  photo_front: string;
  status: string;
}
// On définit le composant unique
export default function InventoryListHardware() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 1. La petite fonction de rotation est à l'intérieur du composant
  const getRotatedUrl = (url: string, rotation: number) => {
    if (!url) return "/placeholder.png"; 
    if (!rotation || rotation === 0) return url;
    return url.replace("/upload/", `/upload/a_${rotation}/`);
  };


useEffect(() => {
  const fetchHardware = async () => {
    try {
      console.log("📱 Mobile : Début du fetch...");
      const response = await fetch('/api/hardware', {
        cache: 'no-store', // Force le mobile à ne pas utiliser de vieux cache
        headers: { 'Content-Type': 'application/json' }
      });
      
      console.log("📱 Mobile : Réponse reçue, statut:", response.status);
      
      const data = await response.json();
      console.log("📱 Mobile : Données reçues (nb lignes):", data?.length);

      // Sécurité : Si Turso renvoie null ou n'est pas un tableau
      setItems(Array.isArray(data) ? data : []);
      
    } catch (err: any) {
      console.error("📱 Mobile : ERREUR !", err);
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
        <span className="ml-3 text-slate-600 font-medium">Chargement de la collection...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
        ⚠️ Erreur : {error}. Vérifie que ton serveur tourne bien.
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="text-center p-10 bg-slate-100 rounded-2xl border-2 border-dashed border-slate-300">
        <p className="text-slate-500 font-medium">Aucun matériel trouvé dans la collection.</p>
      </div>
    );
  }
  
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((item) => (
        <div key={item.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
          {/* Image Cloudinary */}
          <div className="h-48 w-full bg-slate-200 relative">
            {item.photo_front ? (
              <img 
			    src={getRotatedUrl(item.photo_front, item.rotation_front)} 
                alt={item.name}
                className="w-full h-full object-contain p-2"
			  />
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400">
                📷 Pas de photo
              </div>
            )}
            <div className="absolute top-3 right-3 bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-xs font-bold shadow-sm">
              {item.region}
            </div>
          </div>

          <div className="p-4">
            <h3 className="font-bold text-slate-900 text-lg leading-tight mb-1">{item.name}</h3>
            <p className="text-slate-500 text-sm mb-3">{item.model || 'Modèle non précisé'}</p>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold px-2 py-1 rounded-md ${item.status === 'Collection' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                {item.status}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}