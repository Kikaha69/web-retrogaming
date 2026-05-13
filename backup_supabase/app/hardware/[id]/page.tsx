'use client';

import { supabase } from '@/lib/supabaseClient';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function HardwareDetailPage() {
  const params = useParams();
  const [item, setItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // On stocke l'URL complète de l'image sélectionnée (Face par défaut)
  const [activeImageUrl, setActiveImageUrl] = useState<string>('');

  useEffect(() => {
    async function getHardware() {
      if (!params.id) return;
      const { data, error } = await supabase
        .from('hardware')
        .select('*')
        .eq('id', params.id)
        .single();
      
      if (!error && data) {
        setItem(data);
        setActiveImageUrl(data.photo_front || '');
      }
      setLoading(false);
    }
    getHardware();
  }, [params.id]);

  if (loading) return <div className="p-20 text-center font-bold">Chargement...</div>;
  if (!item) return <div className="p-20 text-center font-bold text-red-500">Hardware introuvable.</div>;

  // Liste dynamique des onglets d'images (uniquement celles remplies)
  const tabs = [
    { id: 'front', url: item.photo_front, label: 'Face' },
    { id: 'back', url: item.photo_back, label: 'Arrière' },
    { id: 'detail', url: item.photo_detail, label: 'Détail' }
  ].filter(tab => tab.url);



  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Barre de retour (TA MODIFICATION) */}
        <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
          <Link href="/" className="text-slate-500 font-bold hover:text-indigo-600 transition-colors">
            ← Retour à la collection
          </Link>
          <Link 
            href={`/hardware/${params.id}/edit`} 
            className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-indigo-700 shadow-lg"
          >
            Modifier
          </Link>
        </div>

        {/* Fiche Produit */}
        <div className="bg-white rounded-[40px] shadow-xl overflow-hidden grid md:grid-cols-2 border border-slate-100">
          
          {/* GAUCHE : Visualisation Image */}
          <div className="p-8 md:p-12 bg-slate-50 flex items-center justify-center border-r border-slate-100">
            <img 
              src={activeImageUrl || '/placeholder-hardware.png'} 
              alt={item.name}
              className="max-h-[450px] w-auto rounded-3xl shadow-2xl object-contain bg-white p-4 transition-all duration-300"
				style={{ transform: `rotate(${item.rotation_front || 0}deg)` }}
              onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder-hardware.png'; }}
            />
          </div>

          {/* DROITE : Détails & Sélecteur */}
          <div className="p-8 md:p-12 flex flex-col justify-center space-y-8">
            <div>
              <span className="bg-slate-200 text-slate-700 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">
                {item.type || 'Console'}
              </span>
              <h1 className="text-4xl font-black uppercase tracking-tighter italic text-[#1e1b4b] mt-8">
                {item.name}
              </h1>
            </div>

            {/* Sélecteur d'onglets (si plusieurs images) */}
            {tabs.length > 1 && (
              <div className="flex gap-2 p-1 bg-slate-100 rounded-2xl w-fit">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveImageUrl(tab.url)}
                    className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                      activeImageUrl === tab.url 
                      ? 'bg-white text-indigo-600 shadow-sm scale-[1.02]' 
                      : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {/* Infos techniques */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Numéro de série</p>
                <p className="font-bold text-slate-800 break-all">{item.serial_number || 'N/A'}</p>
              </div>
              <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Région</p>
                <p className="font-bold text-slate-800">{item.region || 'PAL'}</p>
              </div>
            </div>

            {/* Badges d'état technique */}
            <div className="flex flex-wrap gap-2">
              {item.is_tested && <Badge text="Testé" color="text-emerald-600 bg-emerald-50" />}
              {item.is_boxed && <Badge text="Boîte" color="text-sky-600 bg-sky-50" />}
              {item.has_manual && <Badge text="Notice" color="text-amber-600 bg-amber-50" />}
            </div>

            <div className="pt-8 border-t border-slate-100">
              <p className="text-slate-400 text-[10px] font-black uppercase mb-3 tracking-widest">Observations</p>
              <p className="text-slate-600 italic leading-relaxed">
                {item.notes || "Aucune note particulière."}
              </p>
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}

// Petit composant Badge pour la lisibilité
function Badge({ text, color }: { text: string, color: string }) {
  return (
    <span className={`${color} px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border border-current opacity-90`}>
      ✓ {text}
    </span>
  );
}