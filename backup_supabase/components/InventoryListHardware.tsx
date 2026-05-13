'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import Link from 'next/link'

export default function InventoryListHardware() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

useEffect(() => {
  async function fetchHardware() {
    // 1. On s'assure que le chargement est bien actif au départ
    setLoading(true) 
    // console.log("Tentative de fetch...");
    // alert("Fetch lancé !"); // Une alerte qui s'affiche sur ton tel  
    try {
      const { data, error } = await supabase
        .from('hardware')
        .select('*, platforms(name, brands(name))')
        .order('created_at', { ascending: false })

      if (error) {
        console.error("Erreur Supabase:", error.message)
        // Optionnel : tu peux mettre setItems([]) ici pour vider la liste en cas d'erreur
      }

      if (data) {
        setItems(data)
      }
    } catch (err) {
      // 2. On attrape les erreurs réseau (fréquent sur mobile)
      console.error("Erreur réseau/système:", err)
    } finally {
      // 3. QUOI QU'IL ARRIVE (succès ou erreur), on arrête le chargement
      // C'est ce bloc qui garantit que le message "Recherche des consoles" disparaît
      setLoading(false)
    }
  }

  fetchHardware()
}, [])

  if (loading) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px]">
      {/* Un petit spinner élégant en Indigo */}
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600 mb-4"></div>
      <p className="text-xs font-black text-slate-400 uppercase tracking-widest animate-pulse">
        Chargement de la collection...
      </p>
    </div>
  );
}

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {items.map((item) => (
        <Link 
          href={`/hardware/${item.id}`} 
          key={item.id} 
          className="group bg-white rounded-[40px] border border-slate-100 overflow-hidden hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 shadow-sm"
        >
          {/* Container Image */}
          <div className="aspect-[4/3] bg-[#f8fafc] relative overflow-hidden flex items-center justify-center p-6">
            <img 
              src={item.photo_front || '/placeholder-console.png'} 
              className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-110" 
              // --- APPLICATION DE LA ROTATION ---
              style={{ 
                transform: `rotate(${item.rotation_front || 0}deg)` 
              }}
            />
            
            {/* Badges Overlay */}
            <div className="absolute top-4 left-4 flex flex-col gap-2">
              <span className="bg-white/90 backdrop-blur-sm text-[#1e1b4b] text-[9px] font-black px-3 py-1.5 rounded-full uppercase tracking-tighter shadow-sm border border-slate-100">
                {item.region}
              </span>
              {item.is_tested && (
                <span className="bg-emerald-500 text-white text-[9px] font-black px-3 py-1.5 rounded-full uppercase tracking-tighter shadow-sm">
                  READY ✅
                </span>
              )}
            </div>
          </div>

          {/* Infos */}
          <div className="p-8">
            <div className="flex flex-col gap-1">
              <p className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em]">
                {item.platforms?.brands?.name} {item.platforms?.name}
              </p>
              <h3 className="text-xl font-black text-[#1e1b4b] leading-tight">
                {item.name || item.platforms?.name}
              </h3>
            </div>

            <div className="mt-6 flex justify-between items-end">
              <div className="flex flex-col">
                <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest ml-1">Valeur estimée</span>
                <span className="text-2xl font-black text-emerald-600 tracking-tighter">
                  {item.acquisition_price ? `${item.acquisition_price}€` : '--'}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest block mb-1">Serial Number</span>
                <span className="text-[11px] text-slate-500 font-mono bg-slate-50 px-2 py-1 rounded-lg border border-slate-100">
                  {item.serial_number || 'N/A'}
                </span>
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}