'use client'; // TOUJOURS EN LIGNE 1
console.log("JE SUIS DANS LE DOSSIER APP !"); // LIGNE 2, CA MARCHE ICI !
import { useState } from 'react'
import InventoryListHardware from '../components/InventoryListHardware'
import InventoryListGames from '../components/InventoryListGames'
import Link from 'next/link'

export default function Home() {
  const [activeTab, setActiveTab] = useState<'hardware' | 'games'>('hardware')

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-12 text-black">
      <div className="max-w-7xl mx-auto">
        {/* Header avec bouton d'ajout */}
        <div className="flex justify-between items-center mb-10">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Ze REtrogaming Collection</h1>
            <p className="text-slate-500 font-medium">Gestionnaire de collection personnel</p>
          </div>
<Link 
  href={`/add?type=${activeTab}`} 
  className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-indigo-700 shadow-lg"
>
  + Ajouter {activeTab === 'hardware' ? 'un matériel' : 'un jeu'}
</Link>
        </div>

        {/* Sélecteur d'onglets personnalisé */}
        <div className="flex gap-2 p-1.5 bg-slate-200/50 rounded-2xl w-fit mb-8">
          <button 
            onClick={() => setActiveTab('hardware')}
            className={`px-8 py-3 rounded-xl font-bold transition-all ${activeTab === 'hardware' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            🕹️ Matériel
          </button>
          <button 
            onClick={() => setActiveTab('games')}
            className={`px-8 py-3 rounded-xl font-bold transition-all ${activeTab === 'games' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            💿 Jeux Vidéo
          </button>
        </div>
        {/* Affichage conditionnel des listes */}
        <div className="mt-4">
          {activeTab === 'hardware' ? (
            <InventoryListHardware />
          ) : (
            <InventoryListGames />
          )}
        </div>
      </div>
    </main>
  )
}