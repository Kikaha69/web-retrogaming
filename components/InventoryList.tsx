'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import Link from 'next/link'

export default function InventoryList() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  // 1. Charger les données initiales
  useEffect(() => {
    fetchInventory()

    // Realtime : Écouter les changements (Insertions et Suppressions)
    const channel = supabase
      .channel('inventory-main-list')
      .on(
        'postgres_changes', 
        { event: '*', schema: 'public', table: 'inventory' }, 
        () => {
          fetchInventory() // On rafraîchit tout pour être sûr des jointures
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  const fetchInventory = async () => {
    const { data, error } = await supabase
      .from('inventory')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (data) setItems(data)
    setLoading(false)
  }

  // 2. Fonction de suppression
  const deleteItem = async (e: React.MouseEvent, id: string, imageUrl: string | null) => {
    e.preventDefault() // Empêche de naviguer vers la page de détail
    e.stopPropagation() 

    if (!confirm("Voulez-vous vraiment retirer cet objet de votre collection ?")) return

    const { error } = await supabase.from('inventory').delete().eq('id', id)
    
    if (!error) {
      if (imageUrl) {
        const pathToRemove = imageUrl.split('collection-images/')[1]
        await supabase.storage.from('collection-images').remove([pathToRemove])
      }
      setItems(prev => prev.filter(item => item.id !== id))
    }
  }

  // 3. Filtrage
  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Couleurs des badges
  const getConditionStyle = (condition: string) => {
    switch (condition) {
      case 'mint': return 'bg-emerald-100 text-emerald-800'
      case 'good': return 'bg-blue-100 text-blue-800'
      case 'broken': return 'bg-red-100 text-red-800'
      default: return 'bg-slate-100 text-slate-800'
    }
  }

  return (
    <div className="mt-8 space-y-6">
      {/* Barre de recherche et header */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <h2 className="text-xl font-bold text-slate-800">Ma Collection ({filteredItems.length})</h2>
        <input 
          type="text" 
          placeholder="Rechercher..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="p-2.5 border rounded-xl text-black bg-slate-50 w-full md:w-64 focus:ring-2 ring-indigo-200 outline-none transition-all"
        />
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-400">Chargement du musée...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => (
            <div key={item.id} className="group relative bg-white border border-slate-200 rounded-3xl overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col h-full">
              
              {/* Le lien entoure l'image et le texte */}
              <Link href={`/item/${item.id}`} className="flex-grow">
                {/* Image Container */}
                <div className="aspect-square bg-slate-50 relative overflow-hidden">
                  {item.image_url ? (
                    <img 
                      src={item.image_url} 
                      alt={item.name} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-6xl opacity-20">
                      {item.category === 'game' ? '💿' : '🕹️'}
                    </div>
                  )}
                  
                  {/* Badge Région */}
                  <span className="absolute top-3 left-3 text-[10px] font-black uppercase bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-slate-700 shadow-sm">
                    {item.region}
                  </span>

                  {/* Indicateur de Notes (Nouveau) */}
                  {item.notes && (
                    <span title="Contient des notes de maintenance" className="absolute top-3 right-3 bg-indigo-600 text-white p-1.5 rounded-full shadow-lg">
                      📝
                    </span>
                  )}
                </div>

                {/* Infos */}
                <div className="p-5">
                  <h3 className="font-bold text-slate-900 text-lg leading-tight group-hover:text-indigo-600 transition-colors">
                    {item.name}
                  </h3>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${getConditionStyle(item.condition)}`}>
                      {item.condition}
                    </span>
                    {item.is_boxed && (
                      <span className="text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider bg-amber-100 text-amber-700">
                        Boxed 📦
                      </span>
                    )}
                  </div>
                </div>
              </Link>

              {/* Barre d'action inférieure */}
              <div className="px-5 pb-5 flex justify-between items-center">
                 <span className="text-[10px] text-slate-400 font-medium">
                   {new Date(item.created_at).toLocaleDateString()}
                 </span>
                 <button 
                  onClick={(e) => deleteItem(e, item.id, item.image_url)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full"
                  title="Supprimer"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && filteredItems.length === 0 && (
        <div className="text-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
          <p className="text-slate-400">Aucun trésor trouvé dans cette catégorie.</p>
        </div>
      )}
    </div>
  )
}