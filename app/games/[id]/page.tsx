'use client';

// Ajoute cette ligne pour forcer le rendu dynamique
export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

export default function GameDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [game, setGame] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // 1. Chargement des données (API TURSO)
  useEffect(() => {
    async function fetchGame() {
      try {
        const res = await fetch(`/api/games/${params.id}`);
        if (!res.ok) throw new Error("Jeu introuvable");
        const data = await res.json();
        setGame(data);
      } catch (error) {
        console.error("Erreur:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchGame();
  }, [params.id]);

  if (loading) return <div className="p-20 text-center font-black animate-pulse text-indigo-600 uppercase italic">Synchronisation...</div>;
  if (!game) return <div className="p-20 text-center font-black text-red-500 uppercase">Jeu introuvable dans la collection Turso</div>;

  // Formate les prix proprement
  const formatPrice = (price: number) => {
    if (price === 0) return 'Non renseigné';
    return price.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-7xl mx-auto p-4 md:p-12">
        {/* En-tête de navigation */}
        <div className="flex justify-between items-center mb-10 pb-4 border-b border-slate-100">
          <Link href="/games" className="text-slate-400 hover:text-indigo-600 font-bold uppercase text-xs tracking-widest transition-colors">
            ← Ma Collection
          </Link>
          <Link href={`/games/${params.id}/edit`} className="bg-indigo-600 text-white px-8 py-3 rounded-full font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all hover:scale-105 active:scale-95 shadow-lg shadow-indigo-100">
            Modifier la fiche
          </Link>
        </div>

        {/* GRILLE PRINCIPALE (Ajustée pour combler le vide) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
          
          {/* COLONNE GAUCHE : VISUELS ET NOTES (33%) */}
          <div className="md:col-span-4 space-y-6">
            <h3 className="font-black text-xl uppercase tracking-tighter border-l-4 border-indigo-600 pl-3 mb-6">Visuels</h3>
            
            {game.photo_front && (
              <div className="bg-white rounded-[40px] p-8 overflow-hidden aspect-square flex items-center justify-center shadow-lg shadow-slate-100 border border-slate-100">
                <img 
                  src={game.photo_front} 
                  style={{ transform: `rotate(${game.rotation_front || 0}deg)` }}
                  className="max-w-full max-h-full object-contain"
                  alt={`Vue avant de ${game.title}`}
                />
              </div>
            )}

            {/* Notes techniques repositionnées sous la photo */}
            {game.notes && (
              <div className="bg-indigo-950 p-8 rounded-[32px] border border-indigo-900 shadow-xl shadow-indigo-100 mt-10">
                <p className="text-[10px] font-black text-indigo-300 uppercase mb-4 tracking-widest">Observations techniques / État précis</p>
                <p className="font-medium text-indigo-100 text-sm leading-relaxed whitespace-pre-wrap">{game.notes}</p>
              </div>
            )}
          </div>

          {/* COLONNE DROITE : DONNÉES (66%) -> C'EST ICI QUE L'ON COMBLÉ LE VIDE */}
          <div className="md:col-span-8 space-y-10 bg-white p-8 md:p-12 rounded-[40px] shadow-sm border border-slate-100">
            
            {/* Identification du jeu */}
            <section className="space-y-4">
              <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter italic text-indigo-900 leading-tight">
                {game.title}
              </h1>
              <div className="flex gap-3">
                <Badge label={game.platform_name} color="indigo" />
                <Badge label={game.region} color="slate" />
                <Badge label={game.release_year} color="orange" />
              </div>
            </section>

            {/* Caractéristiques Techniques */}
            <section className="space-y-6">
              <h3 className="font-black text-indigo-950 uppercase text-[11px] tracking-[0.2em] border-b border-indigo-100 pb-2">Spécifications de l'unité</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <DataCard label="Support" value={game.support_type} />
                <DataCard label="Genre" value={game.genre} />
                <DataCard label="Éditeur" value={game.publisher} />
                <DataCard label="Développeur" value={game.developer} />
              </div>
            </section>

            {/* État de conservation */}
            <section className="space-y-6">
              <h3 className="font-black text-amber-900 uppercase text-[11px] tracking-[0.2em] border-b border-amber-100 pb-2">État & Inventaire</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StateCard label="Testé" ok={game.is_tested} icon="✅" />
                <StateCard label="Notice" ok={game.has_manual} icon="📖" />
                <StateCard label="Boîte" ok={game.is_boxed} icon="📦" />
                <DataCard label="État général" value={game.condition} compact />
              </div>
            </section>

            {/* Finances reposionnées ici pour équilibrer */}
            <section className="space-y-6 bg-slate-50 p-8 rounded-3xl border border-slate-100 mt-12">
              <h3 className="font-black text-emerald-950 uppercase text-[11px] tracking-[0.2em] border-b border-emerald-100 pb-2">Finances</h3>
              <div className="grid grid-cols-2 gap-6">
                <div className="p-6 bg-white rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Coût d'acquisition</p>
                    <p className="font-mono text-xl text-slate-800 shrink-0 ml-4">{formatPrice(game.acquisition_price)}</p>
                </div>
                <div className="p-6 bg-white rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Valeur Estimée</p>
                    <p className="font-mono text-xl text-emerald-600 shrink-0 ml-4">{formatPrice(game.estimated_value)}</p>
                </div>
              </div>
            </section>

          </div>
        </div>
      </div>
    </main>
  );
}

// COMPOSANTS UTILITAIRES POUR UN LAYOUT PROPRE

// Badges d'en-tête
function Badge({ label, color }: { label: string | number, color: string }) {
    if (!label) return null;
    const colors: any = {
        indigo: 'bg-indigo-100 text-indigo-600',
        slate: 'bg-slate-100 text-slate-600',
        orange: 'bg-orange-100 text-orange-700'
    };
    return (
        <span className={`${colors[color]} px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wide`}>
            {label}
        </span>
    );
}

// Cartes de données simples
function DataCard({ label, value, compact }: { label: string, value: string | number, compact?: boolean }) {
    if (!value && value !== 0) return null;
    return (
        <div className="p-6 bg-white rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm min-w-0">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider shrink-0">{label}</p>
            <p className={`font-semibold text-slate-800 shrink-0 ml-3 truncate ${compact ? 'text-xs' : 'text-sm'}`}>{value}</p>
        </div>
    );
}

// Cartes d'état (CIB, Testé...)
function StateCard({ label, ok, icon }: { label: string, ok: number | boolean, icon: string }) {
    return (
        <div className={`p-6 bg-white rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm ${ok ? 'border-l-4 border-l-emerald-500' : 'border-l-4 border-l-red-300'}`}>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider shrink-0">{label}</p>
            <div className="flex items-center gap-2">
                <span className="text-xl">{icon}</span>
                <span className={`text-xs font-black uppercase ${ok ? 'text-emerald-700' : 'text-red-500'}`}>{ok ? 'OK' : 'Non'}</span>
            </div>
        </div>
    );
}