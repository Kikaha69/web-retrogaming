'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

export default function GameDetailsPage() {
  const params = useParams();
  const [game, setGame] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'front' | 'back' | 'detail'>('front');

  useEffect(() => {
    async function fetchGame() {
      const { data } = await supabase
        .from('games')
        .select(`*, platforms (name, brands (name))`)
        .eq('id', params.id)
        .single();

      if (data) setGame(data);
      setLoading(false);
    }
    fetchGame();
  }, [params.id]);

  if (loading) return <div className="p-20 text-center font-black animate-pulse uppercase tracking-widest text-slate-400">Chargement...</div>;
  if (!game) return <div className="p-20 text-center font-black uppercase text-red-500">Jeu introuvable</div>;

  const photos = {
    front: { url: game.photo_front, rot: game.rotation_front || 0 },
    back: { url: game.photo_back, rot: game.rotation_back || 0 },
    detail: { url: game.photo_detail, rot: game.rotation_detail || 0 }
  };
  
  

  return (
    <main className="min-h-screen bg-white p-4 md:p-12 text-[#1e1b4b]">
      <div className="max-w-6xl mx-auto">
        
        {/* Barre de retour (TA MODIFICATION) */}
        <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
          <Link href="/" className="text-slate-500 font-bold hover:text-indigo-600 transition-colors">
            ← Retour à la collection
          </Link>
          <Link 
            href={`/games/${params.id}/edit`} 
            className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-indigo-700 shadow-lg"
          >
            Modifier
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
          
          {/* GAUCHE : IMAGE */}
          <div className="relative aspect-square bg-[#f8fafc] rounded-[60px] overflow-hidden border-2 border-dashed border-slate-100 flex items-center justify-center p-8">
            {photos[activeTab].url ? (
              <img
                src={photos[activeTab].url}
                className="w-full h-full object-contain transition-transform duration-500"
                style={{ transform: `rotate(${photos[activeTab].rot}deg)` }}
              />
            ) : (
              <div className="text-slate-300 font-black uppercase text-[10px] tracking-widest">Aucun visuel {activeTab}</div>
            )}
          </div>

          {/* DROITE : INFOS & NAV */}
          <div className="space-y-10">
            <div className="space-y-6">
              <span className="bg-slate-100 text-slate-500 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
                {game.platforms?.brands?.name} {game.platforms?.name}
              </span>
              
              <h1 className="text-4xl font-black uppercase tracking-tighter italic text-[#1e1b4b] mt-8">
                {game.title}
              </h1>

              {/* NAVIGATION ONGLETS */}
              <div className="flex p-1 bg-slate-50 rounded-2xl w-fit shadow-inner border border-slate-100">
                {(['front', 'back', 'detail'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      activeTab === tab 
                      ? 'bg-white text-indigo-600 shadow-md transform scale-105' 
                      : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    {tab === 'front' ? 'Face' : tab === 'back' ? 'Arrière' : 'Détail'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Badge active={game.is_boxed} label="📦 AVEC BOÎTE" color="indigo" />
              <Badge active={game.has_manual} label="📖 AVEC NOTICE" color="indigo" />
              <Badge active={game.is_tested} label="✅ TESTÉ / OK" color="emerald" />
            </div>

            <div className="grid grid-cols-2 gap-8 border-y border-slate-50 py-8">
              <Detail label="Région" value={game.region} />
              <Detail label="Année" value={game.release_year} />
              <Detail label="Format" value={game.support_type} />
              <Detail label="Éditeur" value={game.publisher} />
            </div>

            <div className="bg-slate-50 p-8 rounded-[40px] flex justify-between items-center">
               <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Valeur Estimée</p>
                  <p className="text-3xl font-black text-emerald-600">{game.estimated_value ? `${game.estimated_value}€` : '—'}</p>
               </div>
               <div className="text-right">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Prix d'achat</p>
                  <p className="text-xl font-bold text-slate-600">{game.acquisition_price ? `${game.acquisition_price}€` : '—'}</p>
               </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

// --- SOUS-COMPOSANTS (À mettre impérativement pour éviter l'erreur) ---

function Detail({ label, value }: { label: string, value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest mb-1">{label}</p>
      <p className="font-black uppercase text-sm text-[#1e1b4b]">{value || '—'}</p>
    </div>
  );
}

function Badge({ active, label, color }: { active: boolean, label: string, color: string }) {
  if (!active) return null;
  return (
    <span className="bg-white px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border border-slate-100 shadow-sm flex items-center gap-2">
      <span className={color === 'emerald' ? 'text-emerald-500' : 'text-indigo-500'}>
        {color === 'emerald' ? '✔' : '■'}
      </span>
      {label}
    </span>
  );
}