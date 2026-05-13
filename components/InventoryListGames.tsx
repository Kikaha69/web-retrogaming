'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function InventoryListGames() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'date'>('name');
  const [filterRegion, setFilterRegion] = useState('all');

  // FILTRAGE ET TRI (Ta logique reste la même)
  const filteredItems = items
    .filter((item) => {
      const matchesSearch = item.title?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRegion = filterRegion === 'all' || item.region === filterRegion;
      return matchesSearch && matchesRegion;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.title.localeCompare(b.title);
      if (sortBy === 'price') return (b.acquisition_price || 0) - (a.acquisition_price || 0);
      if (sortBy === 'date') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      return 0;
    });

  useEffect(() => {
    async function fetchGames() {
      try {
        // ON APPELLE NOTRE NOUVELLE API TURSO
        const response = await fetch('/api/games');
        if (!response.ok) throw new Error('Erreur réseau');
        const data = await response.json();
        setItems(data);
      } catch (error) {
        console.error("Erreur lors de la récupération des jeux:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchGames()
  }, [])

  if (loading) return (
    <div className="text-center py-20 opacity-50 font-black uppercase tracking-widest animate-pulse">
      Chargement de la ludothèque...
    </div>
  )

  return (
    <div className="w-full">
      {/* 1. BARRE DE FILTRES (Ton design reste identique) */}
      <div className="flex flex-wrap gap-4 mb-8 bg-white p-4 rounded-[24px] shadow-sm border border-slate-100">
        <div className="flex-1 min-w-[200px] relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 opacity-40">🔍</span>
          <input
            type="text"
            placeholder="Rechercher un titre..."
            className="w-full pl-10 pr-4 py-3 bg-slate-50 rounded-xl border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-black"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          value={filterRegion}
          onChange={(e) => setFilterRegion(e.target.value)}
          className="px-4 py-3 bg-slate-50 rounded-xl border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm text-black"
        >
          <option value="all">🌍 Toutes Régions</option>
          <option value="PAL">🇪🇺 PAL</option>
          <option value="NTSC-U">🇺🇸 NTSC-U</option>
          <option value="NTSC-J">🇯🇵 NTSC-J</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="px-4 py-3 bg-slate-50 rounded-xl border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm text-black"
        >
          <option value="name">🔤 Nom (A-Z)</option>
          <option value="date">📅 Derniers ajouts</option>
          <option value="price">💰 Prix (Décroissant)</option>
        </select>
      </div>

      {/* 2. ZONE DE CONTENU */}
      <div className="space-y-6">
        <div className="px-2 flex items-center justify-between">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
            {filteredItems.length} {filteredItems.length > 1 ? 'pièces trouvées' : 'pièce trouvée'}
          </p>
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-widest transition-colors"
            >
              ✕ Effacer la recherche
            </button>
          )}
        </div>

        {filteredItems.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {filteredItems.map((game) => (
              <Link
                href={`/games/${game.id}`}
                key={game.id}
                className="group bg-white rounded-[32px] border border-slate-100 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 shadow-sm flex flex-col"
              >
                {/* Image (URLs Cloudinary maintenant) */}
                <div className="aspect-[3/4] bg-[#f8fafc] relative overflow-hidden flex items-center justify-center p-4">
                  <img
                    src={game.photo_front || '/placeholder-game.png'}
                    className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-110"
                    style={{ transform: `rotate(${game.rotation_front || 0}deg)` }}
                    alt={game.title}
                  />
                  
                  {(game.is_boxed && game.has_manual) || game.is_cib ? (
                    <span className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm text-amber-600 text-[9px] font-black px-2.5 py-1 rounded-full shadow-sm border border-amber-100">
                      CIB
                    </span>
                  ) : null}

                  <span className="absolute bottom-3 left-3 bg-black/50 backdrop-blur-sm text-white text-[8px] font-bold px-2 py-0.5 rounded-md uppercase tracking-widest">
                    {game.region}
                  </span>
                </div>

                <div className="p-4 bg-white flex-1">
                  {/* Note: Avec Turso/SQL, platforms_name dépendra de ta requête SQL */}
                  <p className="text-[9px] font-black text-indigo-500 uppercase tracking-widest mb-1 truncate">
                    {game.platform_name || 'Console'}
                  </p>
                  <h3 className="text-sm font-black text-[#1e1b4b] leading-tight line-clamp-2 h-9">
                    {game.title}
                  </h3>
                  <div className="mt-3 pt-3 border-t border-slate-50 flex justify-between items-center">
                    <span className="text-xs font-black text-emerald-600">
                      {game.acquisition_price ? `${game.acquisition_price}€` : '--'}
                    </span>
                    {game.is_tested === 1 && <span className="text-[10px]">✅</span>}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          /* MESSAGE VIDE */
          <div className="flex flex-col items-center justify-center py-24 bg-white rounded-[40px] border-2 border-dashed border-slate-200 text-center">
            <div className="text-6xl mb-6 grayscale opacity-60">🕵️‍♂️</div>
            <h3 className="text-2xl font-black text-[#1e1b4b] uppercase tracking-tighter italic">
              Trésor introuvable...
            </h3>
            <p className="text-slate-400 font-medium mt-2 max-w-sm px-6 text-sm leading-relaxed">
              Rien trouvé pour <span className="text-indigo-600 font-bold">"{searchTerm}"</span>.
            </p>
            <button
              onClick={() => { setSearchTerm(''); setFilterRegion('all'); }}
              className="mt-8 bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-600 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all"
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}
      </div>
    </div>
  );
}