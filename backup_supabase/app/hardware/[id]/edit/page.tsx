// app/hardware/[id]/edit/page.tsx
'use client';

import { useState, useEffect, ChangeEvent } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

export default function EditHardwarePage() {
  const params = useParams();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Données de référence
  const [brands, setBrands] = useState<any[]>([]);
  const [platforms, setPlatforms] = useState<any[]>([]);
  const [selectedBrand, setSelectedBrand] = useState('');

  // État du formulaire
  const [formData, setFormData] = useState<any>({
    name: '',
    platform_id: '',
    type: 'Salon',
    region: 'PAL (Europe)',
    condition: 'Très bon état',
    version: '',
    serial_number: '',
    acquisition_price: '',
    estimated_value: '',
    acquisition_date: '',
    notes: '',
    is_tested: false,
    is_boxed: false,
    has_manual: false,
    photo_front: '',
    photo_back: '',
    photo_detail: '',
    // --- NOUVEAU : On ajoute les rotations dans le formData ---
    rotation_front: 0,
    rotation_back: 0,
    rotation_detail: 0
  });

  const [previews, setPreviews] = useState<any>({ front: null, back: null, detail: null });
  // --- NOUVEAU : On gère les rotations directement via le formData ---
  const [zoomedImage, setZoomedImage] = useState<any>(null);

  // 1. Chargement initial
  useEffect(() => {
    async function fetchData() {
      // Charger les marques
      const { data: bData } = await supabase.from('brands').select('*').order('name');
      if (bData) setBrands(bData);

      // Charger l'objet hardware
      const { data: item } = await supabase.from('hardware').select('*, platforms(*)').eq('id', params.id).single();
      
      if (item) {
        setFormData({
          ...item,
          acquisition_date: item.acquisition_date || '',
          // On s'assure que les rotations sont bien initialisées (au cas où elles seraient null)
          rotation_front: item.rotation_front || 0,
          rotation_back: item.rotation_back || 0,
          rotation_detail: item.rotation_detail || 0
        });
        if (item.platforms) {
          setSelectedBrand(item.platforms.brand_id);
        }
        setPreviews({
          front: item.photo_front,
          back: item.photo_back,
          detail: item.photo_detail
        });
      }
      setLoading(false);
    }
    fetchData();
  }, [params.id]);

  // 2. Charger les plateformes (Identique)
  useEffect(() => {
    async function getPlatforms() {
      if (!selectedBrand) return;
      const { data } = await supabase.from('platforms').select('*').eq('brand_id', selectedBrand).order('name');
      if (data) setPlatforms(data);
    }
    getPlatforms();
  }, [selectedBrand]);

  const handleInputChange = (e: any) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev: any) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>, slot: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Preview immédiate
    setPreviews((prev: any) => ({ ...prev, [slot]: URL.createObjectURL(file) }));

    // Upload direct pour simplifier la modification
    const path = `hardware/${Date.now()}_${slot}`;
    const { error } = await supabase.storage.from('collection-images').upload(path, file);
    
    if (!error) {
      const { data } = supabase.storage.from('collection-images').getPublicUrl(path);
      setFormData((prev: any) => ({ ...prev, [`photo_${slot}`]: data.publicUrl }));
    }
  };

  // --- NOUVEAU : La fonction qui fait pivoter ET qui stocke dans le formData ---
  const handleRotate = (slot: string) => {
    setFormData((prev: any) => {
      // Calcul du nouvel angle (on ajoute 90° et on garde le modulo 360)
      const currentRotation = prev[`rotation_${slot}`] || 0;
      const newRotation = (currentRotation + 90) % 360;
      
      console.log(`Pivote ${slot} de ${currentRotation}° à ${newRotation}°`);
      
      return {
        ...prev,
        [`rotation_${slot}`]: newRotation
      };
    });
  };

const handleDeletePhoto = (slot: string) => {
    // 1. On vide l'aperçu local
    setPreviews((prev: any) => ({ ...prev, [slot]: null }));
    
    // 2. On vide l'URL et on remet la rotation à 0 dans le formData
    setFormData((prev: any) => ({ 
        ...prev, 
        [`photo_${slot}`]: null,
        [`rotation_${slot}`]: 0 
    }));
};

  // 4. SAUVEGARDE (Inclus maintenant les rotations automatiquement)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
        // On retire la jointure platforms pour l'update
        const { platforms, ...updateData } = formData;
        
        const { error } = await supabase.from('hardware')
            .update(updateData)
            .eq('id', params.id);

        if (error) throw error;

        router.push(`/hardware/${params.id}`);
        router.refresh();
    } catch (err) {
        alert("Erreur lors de la sauvegarde");
        console.error(err);
    } finally {
        setSaving(false);
    }
  };

  if (loading) return <div className="p-20 text-center font-black animate-pulse">SYNCHRONISATION...</div>;

  return (
    <main className="min-h-screen bg-white p-4 md:p-12 text-[#1e1b4b]">
      <div className="max-w-6xl mx-auto">
        
        <div className="flex justify-between items-center mb-12">
            <Link href={`/hardware/${params.id}`} className="text-slate-400 hover:text-indigo-600 font-bold uppercase text-xs tracking-widest transition-colors">
                ← Annuler
            </Link>
            <h1 className="text-2xl font-black uppercase tracking-tighter italic">Édition <span className="text-indigo-600">Hardware</span></h1>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
 {/* --- COLONNE GAUCHE : LES 3 PHOTOS --- */}
<div className="lg:col-span-4 space-y-6">
    <h3 className="font-black text-xl uppercase tracking-tighter border-l-4 border-indigo-600 pl-3">Photos</h3>
    {['front', 'back', 'detail'].map((slot) => {
        const rotation = formData[`rotation_${slot}`] || 0;
        
        return (
            <div key={slot} className="group relative w-full h-64 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[40px] overflow-hidden flex items-center justify-center transition-all hover:border-indigo-400 shadow-sm">
                {previews[slot] ? (
                    <>
                        <img 
                            src={previews[slot]} 
                            className="w-full h-full object-contain p-6 transition-transform duration-300" 
                            style={{ transform: `rotate(${rotation}deg)` }} 
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                            {/* ZOOM */}
                            <button type="button" onClick={() => setZoomedImage({url: previews[slot], rot: rotation})} className="bg-white p-3 rounded-full shadow-xl hover:scale-110 transition-transform">🔍</button>
                            
                            {/* PIVOTER */}
                            <button type="button" onClick={() => handleRotate(slot)} className="bg-white p-3 rounded-full shadow-xl hover:scale-110 transition-transform">🔄</button>
                            
                            {/* SUPPRIMER (Corbeille rouge) */}
                            <button type="button" onClick={() => handleDeletePhoto(slot)} className="bg-red-500 text-white p-3 rounded-full shadow-xl hover:scale-110 transition-transform hover:bg-red-600">
                                🗑️
                            </button>
                            
                            {/* REMPLACER */}
                            <label className="bg-white p-3 rounded-full shadow-xl hover:scale-110 transition-transform cursor-pointer">
                                <input type="file" className="hidden" onChange={(e) => handleFileChange(e, slot)} />
                                📸
                            </label>
                        </div>
                    </>
                ) : (
                    <label className="cursor-pointer flex flex-col items-center gap-2 text-slate-300 hover:text-indigo-400 transition-colors">
                        <input type="file" className="hidden" onChange={(e) => handleFileChange(e, slot)} />
                        <span className="text-4xl">+</span>
                        <span className="text-[10px] font-black uppercase tracking-widest">{slot}</span>
                    </label>
                )}
            </div>
        );
    })}
</div>

          {/* --- COLONNE DROITE : FORMULAIRE (Inchangé) --- */}
          <div className="lg:col-span-8 space-y-12">
            
            {/* 1. IDENTIFICATION */}
            <section className="space-y-6">
              <h3 className="font-black text-[#1e1b4b] uppercase text-[13px] tracking-[0.2em] border-b border-indigo-100 pb-2">1. IDENTIFICATION</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">CONSTRUCTEUR</label>
                  <select value={selectedBrand} onChange={(e) => setSelectedBrand(e.target.value)} className="w-full p-5 bg-[#f8fafc] border border-slate-100 rounded-[22px] outline-none">
                      <option value="">Choisir...</option>
                      {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">MODÈLE / PLATEFORME</label>
                  <select name="platform_id" value={formData.platform_id} onChange={handleInputChange} className="w-full p-5 bg-[#f8fafc] border border-slate-100 rounded-[22px] outline-none">
                      <option value="">Choisir...</option>
                      {platforms.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">NOM DE L'UNITÉ PRÉCISE</label>
                <input type="text" name="name" value={formData.name} onChange={handleInputChange} className="w-full p-5 bg-[#f8fafc] border border-slate-100 rounded-[22px] outline-none font-bold text-indigo-900" />
              </div>
            </section>

            {/* 2. ÉTAT (Image Bingo) */}
            <section className="space-y-6">
              <h3 className="font-black text-[#1e1b4b] uppercase text-[13px] tracking-[0.2em] border-b border-indigo-100 pb-2">2. ÉTAT & SPÉCIFICATIONS</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase tracking-wider">TYPE DE MATÉRIEL</label>
                  <select name="type" value={formData.type} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 outline-none">
                    <option value="Console de salon">📺 Salon</option>
                    <option value="Console portable">🔋 Portable</option>
					<option value="Ordinateur">⌨️ Ordinateur</option>
                    <option value="Accessoire">🖱️ Accessoire</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase tracking-wider">VERSION / COLORIS</label>
                  <input type="text" name="version" value={formData.version || ''} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 outline-none" placeholder="ex: Midnight Blue" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase tracking-wider">NUMÉRO DE SÉRIE</label>
                <input type="text" name="serial_number" value={formData.serial_number} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 outline-none font-mono" placeholder="S/N..." />
              </div>

              <div className="flex flex-wrap gap-3 p-4 bg-slate-50 rounded-3xl ring-1 ring-slate-200 shadow-inner">
                <Checkbox label="Boxed" name="is_boxed" checked={formData.is_boxed} onChange={handleInputChange} />
                <Checkbox label="Manual" name="has_manual" checked={formData.has_manual} onChange={handleInputChange} />
                <Checkbox label="Tested" name="is_tested" checked={formData.is_tested} onChange={handleInputChange} />
              </div>
            </section>

            {/* 3. FINANCES & NOTES (Image Bingo) */}
            <section className="space-y-6">
              <h3 className="font-black text-[#1e1b4b] uppercase text-[13px] tracking-[0.2em] border-b border-indigo-100 pb-2">3. FINANCES & NOTES</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase tracking-wider">PRIX D'ACHAT (€)</label>
                  <input type="number" name="acquisition_price" value={formData.acquisition_price} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 outline-none font-black" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase tracking-wider">VALEUR ESTIMÉE (€)</label>
                  <input type="number" name="estimated_value" value={formData.estimated_value} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 outline-none font-black text-emerald-600" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase tracking-wider">NOTES / MODIFICATIONS</label>
                <textarea name="notes" value={formData.notes} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl ring-1 ring-slate-200 outline-none h-32 resize-none text-sm" />
              </div>
            </section>

            <button type="submit" disabled={saving} className="w-full bg-[#1e1b4b] text-white font-black py-7 rounded-[32px] text-xl shadow-2xl hover:bg-black transition-all active:scale-95 disabled:opacity-50">
              {saving ? 'MISE À JOUR...' : 'ENREGISTRER LES MODIFICATIONS'}
            </button>
          </div>
        </form>
      </div>

      {/* MODAL ZOOM (Inchangé mais reçoit 'rot') */}
      {zoomedImage && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 cursor-zoom-out" onClick={() => setZoomedImage(null)}>
            <img src={zoomedImage.url} style={{ transform: `rotate(${zoomedImage.rot}deg)` }} className="max-w-full max-h-full object-contain transition-transform" alt="Zoom" />
        </div>
      )}
    </main>
  );
}

// Composants utilitaires identiques
function Checkbox({ label, name, checked, onChange }: any) {
  return (
    <label className="flex items-center gap-4 cursor-pointer bg-white px-7 py-4 rounded-[20px] border border-slate-100 shadow-sm hover:shadow-md transition-all">
      <input type="checkbox" name={name} checked={checked} onChange={onChange} className="w-6 h-6 rounded-lg accent-indigo-600" />
      <span className="text-[11px] font-black text-slate-600 tracking-wide uppercase">{label}</span>
    </label>
  );
}