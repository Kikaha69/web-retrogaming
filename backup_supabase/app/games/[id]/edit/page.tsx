'use client';

import { useState, useEffect, ChangeEvent } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

export default function EditGamePage() {
  const params = useParams();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [platforms, setPlatforms] = useState<any[]>([]);

  // État du formulaire incluant les rotations pour la DB
  const [formData, setFormData] = useState<any>({
    title: '',
    platform_id: '',
    publisher: '',
    developer: '',
    release_year: '',
    region: 'PAL (Europe)',
    genre: '',
    support_type: 'Cartouche',
    condition: 'Très bon état',
    is_boxed: false,
    has_manual: false,
    is_tested: false,
    acquisition_price: '',
    estimated_value: '',
    notes: '',
    photo_front: '',
    photo_back: '',
    photo_detail: '',
    rotation_front: 0,
    rotation_back: 0,
    rotation_detail: 0
  });

  const [previews, setPreviews] = useState<any>({ front: null, back: null, detail: null });
  const [zoomedImage, setZoomedImage] = useState<any>(null);

  useEffect(() => {
    async function fetchData() {
      const { data: pData } = await supabase.from('platforms').select('*, brands(name)').order('name');
      if (pData) setPlatforms(pData);

      const { data: item } = await supabase.from('games').select('*').eq('id', params.id).single();
      if (item) {
        setFormData({
          ...item,
          rotation_front: item.rotation_front || 0,
          rotation_back: item.rotation_back || 0,
          rotation_detail: item.rotation_detail || 0
        });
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

  const handleInputChange = (e: any) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev: any) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>, slot: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviews((prev: any) => ({ ...prev, [slot]: URL.createObjectURL(file) }));
    
    const path = `games/${Date.now()}_${slot}`;
    const { error } = await supabase.storage.from('collection-images').upload(path, file);
    
    if (!error) {
      const { data } = supabase.storage.from('collection-images').getPublicUrl(path);
      setFormData((prev: any) => ({ ...prev, [`photo_${slot}`]: data.publicUrl }));
    }
  };

  // Nouvelle fonction de rotation qui impacte directement le formData
  const handleRotate = (slot: string) => {
    setFormData((prev: any) => ({
      ...prev,
      [`rotation_${slot}`]: (prev[`rotation_${slot}`] + 90) % 360
    }));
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

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);

    try {
      // Nettoyage pour éviter d'envoyer des données de jointure (ex: platforms)
      const { platforms, ...updateData } = formData;
      
      const { error } = await supabase
        .from('games')
        .update(updateData)
        .eq('id', params.id);

      if (error) throw error;

      router.push(`/games/${params.id}`);
      router.refresh();
    } catch (err: any) {
      alert("Erreur lors de la sauvegarde : " + err.message);
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-20 text-center font-black animate-pulse uppercase tracking-widest text-slate-400">Chargement...</div>;

  return (
    <main className="min-h-screen bg-white p-4 md:p-12 text-[#1e1b4b]">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-12">
          <Link href={`/games/${params.id}`} className="text-slate-400 hover:text-indigo-600 font-bold uppercase text-xs tracking-widest transition-colors">
            ← Retour au jeu
          </Link>
          <h1 className="text-2xl font-black uppercase tracking-tighter italic">Édition <span className="text-indigo-600">Game</span></h1>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-12">
 {/* VISUELS */}
<div className="lg:col-span-4 space-y-6">
  <h3 className="font-black text-xl uppercase tracking-tighter border-l-4 border-indigo-600 pl-3">Visuels</h3>
  {['front', 'back', 'detail'].map((slot) => {
    const currentRot = formData[`rotation_${slot}`] || 0;
    return (
      <div key={slot} className="group relative w-full h-64 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[40px] overflow-hidden flex items-center justify-center transition-all hover:border-indigo-400 shadow-sm">
        {previews[slot] ? (
          <>
            <img 
              src={previews[slot]} 
              className="w-full h-full object-contain p-6 transition-transform duration-300" 
              style={{ transform: `rotate(${currentRot}deg)` }} 
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
              {/* ZOOM */}
              <button type="button" onClick={() => setZoomedImage({url: previews[slot], rot: currentRot})} className="bg-white p-3 rounded-full shadow-xl hover:scale-110 transition-transform">🔍</button>
              
              {/* PIVOTER */}
              <button type="button" onClick={() => handleRotate(slot)} className="bg-white p-3 rounded-full shadow-xl hover:scale-110 transition-transform">🔄</button>
              
              {/* SUPPRIMER (Poubelle rouge) */}
              <button type="button" onClick={() => handleDeletePhoto(slot)} className="bg-red-500 text-white p-3 rounded-full shadow-xl hover:scale-110 transition-transform hover:bg-red-600">
                🗑️
              </button>

              {/* REMPLACER / MODIFIER */}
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

          {/* FORMULAIRE */}
          <div className="lg:col-span-8 space-y-12">
            <section className="space-y-6">
              <h3 className="font-black text-[#1e1b4b] uppercase text-[13px] tracking-[0.2em] border-b border-indigo-100 pb-2">1. IDENTIFICATION DU JEU</h3>
              <Field label="TITRE DU JEU">
                <input type="text" name="title" value={formData.title} onChange={handleInputChange} className="w-full p-5 bg-[#f8fafc] border border-slate-100 rounded-[22px] outline-none font-bold text-indigo-900 text-lg" />
              </Field>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Field label="PLATEFORME">
                  <select name="platform_id" value={formData.platform_id} onChange={handleInputChange} className="w-full p-5 bg-[#f8fafc] border border-slate-100 rounded-[22px] outline-none">
                    <option value="">Choisir...</option>
                    {platforms.map(p => <option key={p.id} value={p.id}>{p.brands?.name} - {p.name}</option>)}
                  </select>
                </Field>
                <Field label="ÉDITEUR">
                  <input type="text" name="publisher" value={formData.publisher} onChange={handleInputChange} className="w-full p-5 bg-[#f8fafc] border border-slate-100 rounded-[22px] outline-none" />
                </Field>
              </div>
            </section>

            <section className="space-y-6">
              <h3 className="font-black text-[#f59e0b] uppercase text-[13px] tracking-[0.2em] border-b border-orange-100 pb-2">2. FORMAT & ÉTAT</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Field label="FORMAT">
                  <select name="support_type" value={formData.support_type} onChange={handleInputChange} className="w-full p-5 bg-[#f8fafc] border border-slate-100 rounded-[22px] outline-none">
                    <option>Cartouche</option>
                    <option>CD / DVD</option>
                    <option>Disquette</option>
                    <option>Hucard</option>
                  </select>
                </Field>
                <Field label="ANNÉE">
                  <input type="text" name="release_year" value={formData.release_year} onChange={handleInputChange} className="w-full p-5 bg-[#f8fafc] border border-slate-100 rounded-[22px] outline-none" />
                </Field>
                <Field label="GENRE">
                  <input type="text" name="genre" value={formData.genre} onChange={handleInputChange} className="w-full p-5 bg-[#f8fafc] border border-slate-100 rounded-[22px] outline-none" placeholder="RPG, Action..." />
                </Field>
              </div>

              <div className="bg-[#f8fafc] p-8 rounded-[36px] flex flex-wrap gap-5 justify-center">
                <Checkbox label="📦 CIB (Complet)" name="is_boxed" checked={formData.is_boxed} onChange={handleInputChange} />
                <Checkbox label="📖 AVEC NOTICE" name="has_manual" checked={formData.has_manual} onChange={handleInputChange} />
                <Checkbox label="✅ TESTÉ / OK" name="is_tested" checked={formData.is_tested} onChange={handleInputChange} />
              </div>
            </section>

            <section className="space-y-6">
              <h3 className="font-black text-[#1e1b4b] uppercase text-[13px] tracking-[0.2em] border-b border-slate-200 pb-2">3. ACQUISITION & VALEUR</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Field label="RÉGION">
                  <select name="region" value={formData.region} onChange={handleInputChange} className="w-full p-5 bg-[#f8fafc] border border-slate-100 rounded-[22px] outline-none">
                    <option>PAL (Europe)</option>
                    <option>NTSC (USA)</option>
                    <option>NTSC-J (Japon)</option>
                  </select>
                </Field>
                <Field label="PRIX D'ACHAT (€)">
                  <input type="number" name="acquisition_price" value={formData.acquisition_price} onChange={handleInputChange} className="w-full p-5 bg-[#f8fafc] border border-slate-100 rounded-[22px] outline-none font-black" />
                </Field>
                <Field label="VALEUR EST. (€)">
                  <input type="number" name="estimated_value" value={formData.estimated_value} onChange={handleInputChange} className="w-full p-5 bg-[#f8fafc] border border-slate-100 rounded-[22px] outline-none font-black text-emerald-600" />
                </Field>
              </div>
              <Field label="NOTES / ÉTAT PRÉCIS">
                <textarea name="notes" value={formData.notes} onChange={handleInputChange} className="w-full p-8 bg-[#f8fafc] border border-slate-100 rounded-[32px] outline-none h-56 resize-none" />
              </Field>
            </section>

            <button 
              type="submit"
              disabled={saving}
              className="w-full bg-[#1e1b4b] text-white font-black py-7 rounded-[32px] text-xl shadow-2xl hover:bg-black transition-all active:scale-95 disabled:opacity-50"
            >
              {saving ? 'MISE À JOUR...' : 'ENREGISTRER LES MODIFICATIONS'}
            </button>
          </div>
        </form>
      </div>

      {zoomedImage && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 cursor-zoom-out" onClick={() => setZoomedImage(null)}>
          <img src={zoomedImage.url} style={{ transform: `rotate(${zoomedImage.rot}deg)` }} className="max-w-full max-h-full object-contain transition-transform" />
        </div>
      )}
    </main>
  );
}

// Composants utilitaires
function Field({ label, children }: any) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-3">{label}</label>
      {children}
    </div>
  );
}

function Checkbox({ label, name, checked, onChange }: any) {
  return (
    <label className="flex items-center gap-4 cursor-pointer bg-white px-7 py-4 rounded-[20px] border border-slate-50 shadow-sm hover:shadow-md transition-all">
      <input type="checkbox" name={name} checked={checked} onChange={onChange} className="w-6 h-6 rounded-lg accent-indigo-600" />
      <span className="text-[11px] font-black text-slate-600 tracking-wide uppercase">{label}</span>
    </label>
  );
}