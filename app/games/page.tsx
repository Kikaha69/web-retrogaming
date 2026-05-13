'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function GamesListPage() {
  const [games, setGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchGames() {
      try {
        const res = await fetch('/api/games');
        const data = await res.json();
        setGames(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Erreur lors de la récupération des jeux:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchGames();
  }, []);

  if (loading) return <div className="p-20 text-center font-black animate-pulse text-indigo-600 uppercase tracking-widest">Ouverture de la bibliothèque...</div>;

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-12">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-12">
          <div>
            <h1 className="text-4xl font-black uppercase italic text-indigo-950 tracking-tighter">
              Ma <span className="text-indigo-600">Collection</span>
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em] mt-2">Inventory Management / Games</p>
          </div>
          <Link href="/" className="bg-white text-slate-400 px-6 py-3 rounded-2xl font-bold text-xs uppercase border border-slate-100 hover:text-indigo-600 transition-all">
            Menu Principal
          </Link>
        </div>

        {/* Grille de jeux */}
        {games.length === 0 ? (
          <div className="bg-white rounded-[40px] p-20 text-center border border-dashed border-slate-200">
            <p className="text-slate-400 font-bold uppercase text-sm tracking-widest">Aucun jeu dans la base Turso</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8">
            {games.map((game) => (
              <Link 
                key={game.id} 
                href={`/games/${game.id}`} 
                className="group bg-white rounded-[35px] p-5 border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-300"
              >
                <div className="aspect-[3/4] bg-slate-50 rounded-[25px] mb-5 overflow-hidden flex items-center justify-center p-4">
                  {game.photo_front ? (
                    <img 
                      src={game.photo_front} 
                      style={{ transform: `rotate(${game.rotation_front || 0}deg)` }}
                      className="max-w-full max-h-full object-contain drop-shadow-md group-hover:scale-110 transition-transform duration-500" 
                      alt={game.title}
                    />
                  ) : (
                    <span className="text-4xl">🎮</span>
                  )}
                </div>
                <div className="space-y-1 px-1">
                  <h3 className="font-black text-xs uppercase truncate text-indigo-950 leading-tight">
                    {game.title}
                  </h3>
                  <div className="flex justify-between items-center">
                    <p className="text-[9px] font-black text-indigo-500 uppercase tracking-widest">
                      {game.platform_name || 'Console'}
                    </p>
                    <p className="text-[9px] font-bold text-slate-300 uppercase">
                      {game.release_year}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}