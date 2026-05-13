'use client';

// Ajoute cette ligne pour forcer le rendu dynamique
export const dynamic = 'force-dynamic';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function HardwareDetailPage() {
  const params = useParams();
  const [item, setItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // On stocke l'URL et la rotation active
  const [activeImage, setActiveImage] = useState<{url: string, rot: number}>({ url: '', rot: 0 });

  // Fonction pour générer l'URL Cloudinary avec rotation
  const getRotatedUrl = (url: string, rotation: number) => {
    if (!url) return "/placeholder-hardware.png";
    if (!rotation || rotation === 0) return url;
    return url.replace("/upload/", `/upload/a_${rotation}/`);
  };

  useEffect(() => {
    async function getHardware() {
      if (!params.id) return;
      try {
        // Appels à ton API Turso
        const res = await fetch(`/api/hardware/${params.id}`);
        const data = await res.json();
        
        if (data && !data.error) {
          setItem(data);
          // Initialisation avec la photo de face
          setActiveImage({ 
            url: data.photo_front || '', 
            rot: data.rotation_front || 0 
          });
        }
      } catch (err) {
        console.error("Erreur chargement:", err);
      } finally {
        setLoading(false);
      }
    }
    getHardware();
  }, [params.id]);

  if (loading) return <div className="p-20 text-center font-black animate-pulse text-indigo-600">SYNCHRONISATION...</div>;
  if (!item) return <div className="p-20 text-center font-black text-red-500">HARDWARE INTROUVABLE.</div>;

  // Liste dynamique des onglets
  const tabs = [
    { id: 'front', url: item.photo_front, rot: item.rotation_front, label: 'Face' },
    { id: 'back', url: item.photo_back, rot: item.rotation_back, label: 'Arrière' },
    { id: 'detail', url: item.photo_detail, rot: item.rotation_detail, label: 'Détail' }
  ].filter(tab => tab.url);

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Barre de retour & Actions */}
        <div className="flex justify-between items-center bg-white p-4 rounded-3xl shadow-sm border border-slate-100">
          <Link href="/" className="text-slate-400 font-bold hover:text-indigo-600 transition-colors ml-4 text-sm uppercase tracking-widest">
            ← Collection
          </Link>
          <Link 
            href={`/hardware/${params.id}/edit`} 
            className="bg-[#1e1b4b] text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-indigo-600 shadow-lg transition-all active:scale-95"
          >
            Modifier l'unité
          </Link>
        </div>

        {/* Fiche Produit */}
        <div className="bg-white rounded-[48px] shadow-xl overflow-hidden grid md:grid-cols-2 border border-slate-100">
          
          {/* GAUCHE : Visualisation Image avec rotation Cloudinary */}
          <div className="p-8 md:p-12 bg-slate-50 flex flex-col items-center justify-center border-r border-slate-100">
            <div className="relative w-full aspect-square flex items-center justify-center bg-white rounded-[40px] shadow-inner p-8">
              <img 
                src={getRotatedUrl(activeImage.url, activeImage.rot)} 
                alt={item.name}
                className="max-h-full max-w-full object-contain drop-shadow-2xl transition-all duration-500"
              />
            </div>

            {/* Sélecteur d'onglets sous l'image */}
            {tabs.length > 1 && (
              <div className="flex gap-2 p-1.5 bg-white rounded-2xl mt-8 shadow-sm border border-slate-100">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveImage({ url: tab.url, rot: tab.rot })}
                    className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      activeImage.url === tab.url 
                      ? 'bg-indigo-600 text-white shadow-md' 
                      : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* DROITE : Détails */}
          <div className="p-8 md:p-16 flex flex-col justify-center space-y-10">
            <div>
              <div className="flex items-center gap-3">
                <span className="bg-indigo-100 text-indigo-700 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">
                  {item.type || 'Console'}
                </span>
                <span className="bg-slate-100 text-slate-500 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">
                  {item.region || 'PAL'}
                </span>
				<span className="bg-slate-100 text-slate-500 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">
                  {item.release_year || ''}
                </span>
              </div>
              <h1 className="text-5xl font-black uppercase tracking-tighter italic text-[#1e1b4b] mt-6 leading-none">
                {item.name}
              </h1>
              <p className="text-indigo-600 font-bold mt-2 text-lg">{item.version}</p>
            </div>

			{/* Infos techniques */}
			<div className="bg-slate-50 p-4 px-6 rounded-[24px] border border-slate-100 flex items-center gap-6">
			<p className="text-[10px] font-black text-slate-400 uppercase tracking-widest shrink-0">
			Numéro de série
			</p>
			<p className="font-mono text-sm md:text-base text-slate-800 break-all border-l border-slate-200 pl-6">
			{item.serial_number || 'NON RENSEIGNÉ'}
			</p>
</div>

            {/* Badges d'état */}
            <div className="flex flex-wrap gap-3">
              <Badge checked={item.is_tested} text="Fonctionnel" />
              <Badge checked={item.is_boxed} text="Complet en boîte" />
              <Badge checked={item.has_manual} text="Notice présente" />
            </div>

            <div className="pt-8 border-t border-slate-100">
              <p className="text-slate-400 text-[10px] font-black uppercase mb-4 tracking-widest">Notes de collectionneur</p>
              <p className="text-slate-600 italic leading-relaxed bg-slate-50 p-6 rounded-3xl border-l-4 border-indigo-200">
                "{item.notes || "Aucun commentaire sur cette pièce."}"
              </p>
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}

function Badge({ text, checked }: { text: string, checked: any }) {
  if (!checked || checked === 0 || checked === "0") return null;
  return (
    <span className="bg-emerald-50 text-emerald-700 px-5 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest border border-emerald-100 flex items-center gap-2">
      <span className="text-lg">✓</span> {text}
    </span>
  );
}
