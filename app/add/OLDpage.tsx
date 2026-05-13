'use client'
import { useState, useEffect, ChangeEvent } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

export default function AddItemPage() {
  const router = useRouter()
  const searchParams = useSearchParams() // On récupère les paramètres d'URL
  const [mode, setMode] = useState<'hardware' | 'games'>('hardware')
  // 2. Dès que la page charge, on vérifie l'URL
  useEffect(() => {
    const type = searchParams.get('type') // Récupère "games" ou "hardware"
    if (type === 'games' || type === 'hardware') {
      setMode(type)
    }
  }, [searchParams]) // Se déclenche si l'URL change
  const [loading, setLoading] = useState(false)

  const [brands, setBrands] = useState<any[]>([])
  const [platforms, setPlatforms] = useState<any[]>([])
  const [selectedBrand, setSelectedBrand] = useState('')

  const [isAddingBrand, setIsAddingBrand] = useState(false)
  const [newBrandName, setNewBrandName] = useState('')

  const [isAddingPlatform, setIsAddingPlatform] = useState(false)
  const [newPlatformName, setNewPlatformName] = useState('')

  const [formData, setFormData] = useState<any>({
    platform_id: '',
    name: '',
    region: 'PAL',
    condition: 'Très bon état',
    acquisition_price: '',
    estimated_value: '',
    acquisition_date: new Date().toISOString().split('T')[0],
    notes: '',
    location: '',
    status: 'Collection',
    type: 'Console de salon',
    serial_number: '',
    release_year: '',
    is_tested: false,
    is_boxed: false,
    has_manual: false,
    is_cib: false,
    accessories: '',
    modifications: '', 
    publisher: '',
    genre: '',
    version: 'Original',
    support_type: 'Cartouche',
    rotation_front: 0,
    rotation_back: 0,
    rotation_detail: 0,
  })

  const [imageFiles, setImageFiles] = useState<any>({ front: null, back: null, detail: null })
  const [previews, setPreviews] = useState<any>({ front: null, back: null, detail: null })
  const [zoomedImage, setZoomedImage] = useState<any>(null);

  // --- LOGIQUE BRANDS / PLATFORMS ---
  useEffect(() => {
    async function getBrands() {
      const { data } = await supabase.from('brands').select('*').order('name')
      if (data) setBrands(data)
    }
    getBrands()
  }, [])

  useEffect(() => {
    async function getPlatforms() {
      if (!selectedBrand) return
      const { data } = await supabase.from('platforms').select('*').eq('brand_id', selectedBrand).order('name')
      if (data) setPlatforms(data)
    }
    getPlatforms()
  }, [selectedBrand])

  const handleAddBrand = async () => {
    if (!newBrandName.trim()) return;
    const { data, error } = await supabase.from('brands').insert([{ name: newBrandName.trim() }]).select().single();
    if (!error && data) {
      setBrands([...brands, data]);
      setSelectedBrand(data.id);
      setIsAddingBrand(false);
      setNewBrandName('');
    }
  };

  const handleAddPlatform = async () => {
    if (!newPlatformName.trim() || !selectedBrand) return;
    let platformType = mode === 'hardware' ? 'Console' : 'Game';
    const { data, error } = await supabase.from('platforms').insert([{
      name: newPlatformName.trim(),
      brand_id: selectedBrand,
      type: platformType
    }]).select().single();

    if (!error) {
      setPlatforms([...platforms, data]);
      setFormData({ ...formData, platform_id: data.id });
      setIsAddingPlatform(false);
      setNewPlatformName('');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    setFormData((prev: any) => ({ ...prev, [name]: val }));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>, slot: string) => {
    const file = e.target.files?.[0] || null
    setImageFiles({ ...imageFiles, [slot]: file })
    if (file) setPreviews({ ...previews, [slot]: URL.createObjectURL(file) })
  }

  const uploadImages = async () => {
    const urls: any = { front: null, back: null, detail: null }
    for (const slot of ['front', 'back', 'detail']) {
      if (imageFiles[slot]) {
        const path = `${mode}/${Date.now()}_${slot}`
        const { error } = await supabase.storage.from('collection-images').upload(path, imageFiles[slot])
        if (!error) {
          const { data } = supabase.storage.from('collection-images').getPublicUrl(path)
          urls[slot] = data.publicUrl
        }
      }
    }
    return urls
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const urls = await uploadImages()
      
      // On prépare les données communes incluant les ROTATIONS
      const commonData = {
        platform_id: formData.platform_id,
        region: formData.region,
        condition: formData.condition,
        acquisition_price: formData.acquisition_price ? parseFloat(formData.acquisition_price) : null,
        estimated_value: formData.estimated_value ? parseFloat(formData.estimated_value) : null,
        acquisition_date: formData.acquisition_date || null,
        location: formData.location,
        notes: formData.notes,
        status: formData.status,
        photo_front: urls.front,
        photo_back: urls.back,
        photo_detail: urls.detail,
        // --- ICI : ON AJOUTE LES ROTATIONS ---
        rotation_front: formData.rotation_front,
        rotation_back: formData.rotation_back,
        rotation_detail: formData.rotation_detail,
      }

      if (mode === 'hardware') {
        const { error } = await supabase.from('hardware').insert([{
          ...commonData,
          name: formData.name,
          version: formData.version,
          type: formData.type,
          serial_number: formData.serial_number,
          release_year: formData.release_year ? parseInt(formData.release_year) : null,
          is_tested: formData.is_tested,
          is_boxed: formData.is_boxed,
          has_manual: formData.has_manual,
          accessories: formData.accessories,
          modifications: formData.modifications,
        }])
        if (error) throw error
      } else {
        const { error } = await supabase.from('games').insert([{
          ...commonData,
          title: formData.name,
          publisher: formData.publisher,
          genre: formData.genre,
          version: formData.version,
          is_cib: formData.is_cib,
          support_type: formData.support_type,
          is_boxed: formData.is_boxed,
          has_manual: formData.has_manual,
          is_tested: formData.is_tested,
        }])
        if (error) throw error
      }
      router.push('/')
    } catch (err: any) {
      alert("Erreur: " + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-12 text-black">
      <div className="max-w-6xl mx-auto">
        <Link href="/" className="text-indigo-600 hover:text-indigo-800 mb-6 inline-block font-bold">← Retour au Musée</Link>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="flex p-1.5 bg-slate-200 rounded-2xl w-full md:w-fit shadow-inner">
            <button type="button" onClick={() => setMode('hardware')} className={`px-10 py-3 rounded-xl font-black transition-all ${mode === 'hardware' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:text-slate-700'}`}>🕹️ MATÉRIEL</button>
            <button type="button" onClick={() => setMode('games')} className={`px-10 py-3 rounded-xl font-black transition-all ${mode === 'games' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:text-slate-700'}`}>💿 JEU VIDÉO</button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* GALERIE PHOTOS */}
            <div className="lg:col-span-4 space-y-6">
              <h3 className="font-black text-xl uppercase tracking-tighter border-l-4 border-amber-500 pl-3">Galerie Photos</h3>
              <div className="flex flex-col gap-4">
                {['front', 'back', 'detail'].map((slot) => {
                  const currentRotation = formData[`rotation_${slot}`] || 0;
                  return (
                    <div key={slot} className="group relative w-full h-64 bg-white border-2 border-dashed border-slate-300 rounded-[32px] overflow-hidden shadow-sm flex items-center justify-center transition-all hover:border-amber-400">
                      {previews[slot] ? (
                        <>
                          <img 
                            src={previews[slot]} 
                            className="w-full h-full object-contain p-4 transition-transform duration-300" 
                            style={{ transform: `rotate(${currentRotation}deg)` }} 
                            alt={slot} 
                          />
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 z-30">
                            <button type="button" onClick={() => setZoomedImage({ url: previews[slot], rotation: currentRotation })} className="bg-white p-3 rounded-full text-indigo-700 hover:scale-110 transition-all shadow-lg">
                              🔍
                            </button>
                            <button 
                              type="button" 
                              onClick={() => setFormData((prev: any) => ({ ...prev, [`rotation_${slot}`]: (currentRotation + 90) % 360 }))} 
                              className="bg-white p-3 rounded-full text-indigo-700 hover:scale-110 transition-all shadow-lg"
                            >
                              🔄
                            </button>
                            <button 
                              type="button" 
                              onClick={() => {
                                setPreviews((prev: any) => ({ ...prev, [slot]: null }));
                                setFormData((prev: any) => ({ ...prev, [`photo_${slot}`]: null, [`rotation_${slot}`]: 0 }));
                              }} 
                              className="bg-red-500 p-3 rounded-full text-white hover:scale-110 transition-all shadow-lg"
                            >
                              🗑️
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-6 text-center group-hover:bg-slate-50 transition-colors">
                          <span className="text-5xl font-light text-slate-300 group-hover:text-amber-400 transition-colors">+</span>
                          <span className="text-[11px] font-black uppercase tracking-widest mt-2">{slot === 'front' ? 'FACE' : slot === 'back' ? 'DOS' : 'DÉTAILS'}</span>
                          <input type="file" accept="image/*" onChange={(e) => handleFileChange(e, slot)} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* FORMULAIRE */}
            <div className="lg:col-span-8 space-y-8 bg-white p-6 md:p-10 rounded-[40px] shadow-sm border border-slate-100">
              <section className="space-y-5">
                <h3 className="font-black text-indigo-900 uppercase text-xs tracking-widest border-b pb-2">1. Identification</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Constructeur</label>
                    <div className="flex gap-2">
                      {isAddingBrand ? (
                        <div className="flex w-full gap-2">
                          <input type="text" autoFocus value={newBrandName} onChange={(e) => setNewBrandName(e.target.value)} placeholder="Ex: Nintendo..." className="flex-1 p-4 bg-white ring-2 ring-indigo-500 rounded-2xl outline-none" />
                          <button type="button" onClick={handleAddBrand} className="bg-emerald-500 text-white px-5 rounded-2xl font-bold">OK</button>
                        </div>
                      ) : (
                        <div className="flex w-full gap-2">
                          <select value={selectedBrand} onChange={(e) => setSelectedBrand(e.target.value)} className="flex-1 p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 outline-none" required>
                            <option value="">Choisir...</option>
                            {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                          </select>
                          <button type="button" onClick={() => setIsAddingBrand(true)} className="bg-indigo-50 text-indigo-600 px-5 rounded-2xl font-bold">+</button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Modèle / Plateforme</label>
                    <div className="flex gap-2">
                      {isAddingPlatform ? (
                        <div className="flex w-full gap-2">
                          <input type="text" autoFocus value={newPlatformName} onChange={(e) => setNewPlatformName(e.target.value)} placeholder="Ex: Game Boy..." className="flex-1 p-4 bg-white ring-2 ring-indigo-500 rounded-2xl outline-none" />
                          <button type="button" onClick={handleAddPlatform} className="bg-emerald-500 text-white px-5 rounded-2xl font-bold">OK</button>
                        </div>
                      ) : (
                        <div className="flex w-full gap-2">
                          <select name="platform_id" value={formData.platform_id} onChange={handleInputChange} className="flex-1 p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 outline-none" required disabled={!selectedBrand}>
                            <option value="">Choisir...</option>
                            {platforms.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                          <button type="button" onClick={() => setIsAddingPlatform(true)} className="bg-indigo-50 text-indigo-600 px-5 rounded-2xl font-bold disabled:opacity-30" disabled={!selectedBrand}>+</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">
                    {mode === 'hardware' ? "Nom précis de l'unité" : "Titre complet du jeu"}
                  </label>
                  <input type="text" name="name" onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 outline-none" required />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Édition / Version</label>
                  {mode === 'hardware' ? (
                    <input type="text" name="version" value={formData.version} onChange={handleInputChange} placeholder="Ex: Midnight Blue, V1.1..." className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 outline-none" />
                  ) : (
                    <select name="version" value={formData.version} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 outline-none">
                      <option value="Originale">💎 Originale / First Print</option>
                      <option value="Platinum">💿 Platinum / Choice</option>
                      <option value="Collector">🌟 Collector / Limitée</option>
                    </select>
                  )}
                </div>
              </section>

              {/* 2. DETAILS */}
              {mode === 'hardware' ? (
                <section className="space-y-4">
                  <h3 className="font-black text-amber-600 uppercase text-xs tracking-widest border-b border-amber-100 pb-2">2. Détails Matériel</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Type</label>
                      <select name="type" value={formData.type} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200">
                        <option value="Console de salon">📺 Salon</option>
                        <option value="Console portable">🔋 Portable</option>
                        <option value="Ordinateur">💻 Micro/PC</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Année</label>
                      <input type="number" name="release_year" placeholder="1998" onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">N° de Série</label>
                      <input type="text" name="serial_number" placeholder="S/N..." onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200" />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 p-5 bg-slate-50 rounded-[32px] border border-slate-100">
                    <Checkbox label="📦 Boîte" name="is_boxed" checked={formData.is_boxed} onChange={handleInputChange} />
                    <Checkbox label="📖 Notice" name="has_manual" checked={formData.has_manual} onChange={handleInputChange} />
                    <Checkbox label="✅ Testé" name="is_tested" checked={formData.is_tested} onChange={handleInputChange} />
                  </div>
                </section>
              ) : (
                <section className="space-y-4">
                  <h3 className="font-black text-indigo-600 uppercase text-xs tracking-widest border-b border-indigo-100 pb-2">2. Détails Jeu</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Éditeur</label><input type="text" name="publisher" onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200" /></div>
                    <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Genre</label><input type="text" name="genre" onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200" /></div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Support</label>
                      <select name="support_type" onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200">
                        <option value="Cartouche">Cartouche</option>
                        <option value="CD/DVD">Disque</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 p-5 bg-slate-50 rounded-[32px] border border-slate-100">
                    <Checkbox label="📦 Boîte" name="is_boxed" checked={formData.is_boxed} onChange={handleInputChange} />
                    <Checkbox label="📖 Notice" name="has_manual" checked={formData.has_manual} onChange={handleInputChange} />
                    <Checkbox label="💎 Complet" name="is_cib" checked={formData.is_cib} onChange={handleInputChange} />
                    <Checkbox label="✅ Testé" name="is_tested" checked={formData.is_tested} onChange={handleInputChange} />
                  </div>
                </section>
              )}

              <section className="space-y-5 pt-4">
                <h3 className="font-black text-slate-900 uppercase text-xs tracking-widest border-b pb-2">3. Acquisition & Valeur</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Région</label>
                    <select name="region" value={formData.region} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200">
                      <option value="PAL">PAL</option>
                      <option value="NTSC-U">NTSC-U</option>
                      <option value="NTSC-J">NTSC-J</option>
                    </select>
                  </div>
                  <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Prix (€)</label><input type="number" step="0.01" name="acquisition_price" onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 font-bold" /></div>
                  <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Valeur Est. (€)</label><input type="number" step="0.01" name="estimated_value" onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 font-bold" /></div>
                </div>
                <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Notes</label><textarea name="notes" onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 h-32 resize-none" /></div>
              </section>

              <button type="submit" disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-6 rounded-3xl shadow-xl transition-all text-xl uppercase tracking-widest disabled:opacity-50">
                {loading ? 'Sauvegarde...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {zoomedImage && (
        <div className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-6 backdrop-blur-md cursor-zoom-out" onClick={() => setZoomedImage(null)}>
          <img src={zoomedImage.url} className="max-w-[90vw] max-h-[85vh] object-contain shadow-2xl transition-transform" style={{ transform: `rotate(${zoomedImage.rotation}deg)` }} alt="Zoom" />
        </div>
      )}
    </main>
  );
}

function Checkbox({ label, name, checked, onChange }: any) {
  return (
    <label className="flex items-center gap-2 cursor-pointer group bg-white px-4 py-2 rounded-xl shadow-sm hover:ring-2 hover:ring-indigo-500 transition-all">
      <input type="checkbox" name={name} checked={checked} onChange={onChange} className="w-5 h-5 rounded-lg text-indigo-600 focus:ring-indigo-500 border-slate-300" />
      <span className="text-xs font-black text-slate-700 uppercase tracking-tighter">{label}</span>
    </label>
  );
}	