'use client';

// Ajoute cette ligne pour forcer le rendu dynamique
export const dynamic = 'force-dynamic';

import { useState, useEffect, ChangeEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

export default function EditGamePage() {
  const params = useParams();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [platforms, setPlatforms] = useState<any[]>([]);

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
  const [imageFiles, setImageFiles] = useState<any>({ front: null, back: null, detail: null });
  const [zoomedImage, setZoomedImage] = useState<any>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        // 1. Charger les plateformes
        const resPlat = await fetch('/api/platforms');
        const plats = await resPlat.json();
        setPlatforms(plats);

        // 2. Charger le jeu
        const resGame = await fetch(`/api/games/${params.id}`);
        if (!resGame.ok) throw new Error("Jeu introuvable");
        const item = await resGame.json();
        
        if (item) {
          setFormData({
            ...item,
            is_boxed: Boolean(item.is_boxed),
            has_manual: Boolean(item.has_manual),
            is_tested: Boolean(item.is_tested),
            release_year: item.release_year || '',
          });
          setPreviews({ 
            front: item.photo_front, 
            back: item.photo_back, 
            detail: item.photo_detail 
          });
        }
      } catch (error) {
        console.error("Erreur chargement:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [params.id]);

  const handleInputChange = (e: any) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev: any) => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>, slot: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFiles((prev: any) => ({ ...prev, [slot]: file }));
    setPreviews((prev: any) => ({ ...prev, [slot]: URL.createObjectURL(file) }));
  };

  const uploadToCloudinary = async (file: File) => {
    const data = new FormData();
    data.append("file", file);
    data.append("upload_preset", "Inventaire_Retrogaming");
    const res = await fetch(`https://api.cloudinary.com/v1_1/dehv2hd06/image/upload`, {
      method: "POST",
      body: data
    });
    if (!res.ok) throw new Error("Erreur Cloudinary");
    const fileData = await res.json();
    return fileData.secure_url;
  };

  const handleRotate = (slot: string) => {
    setFormData((prev: any) => ({
      ...prev,
      [`rotation_${slot}`]: (prev[`rotation_${slot}`] + 90) % 360
    }));
  };

  const handleDeletePhoto = (slot: string) => {
    setPreviews((prev: any) => ({ ...prev, [slot]: null }));
    setImageFiles((prev: any) => ({ ...prev, [slot]: null }));
    setFormData((prev: any) => ({ 
        ...prev, 
        [`photo_${slot}`]: null,
        [`rotation_${slot}`]: 0 
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const finalData = { ...formData };
      for (const slot of ['front', 'back', 'detail']) {
        if (imageFiles[slot]) {
          finalData[`photo_${slot}`] = await uploadToCloudinary(imageFiles[slot]);
        }
      }

      const res = await fetch(`/api/games/${params.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalData)
      });

      if (!res.ok) throw new Error("Erreur lors de la sauvegarde");

      router.push(`/games/${params.id}`);
      router.refresh();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-20 text-center font-black animate-pulse text-indigo-600 uppercase tracking-widest">Initialisation...</div>;

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-12 text-slate-900">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-12">
          <Link href={`/games/${params.id}`} className="text-slate-400 hover:text-indigo-600 font-bold uppercase text-xs tracking-widest">
            ← Annuler
          </Link>
          <h1 className="text-2xl font-black uppercase tracking-tighter italic">Édition <span className="text-indigo-600">Game</span></h1>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* COLONNE GAUCHE : PHOTOS */}
          <div className="lg:col-span-4 space-y-6">
            <h3 className="font-black text-xl uppercase tracking-tighter border-l-4 border-indigo-600 pl-3">Visuels</h3>
            {['front', 'back', 'detail'].map((slot) => {
              const rot = formData[`rotation_${slot}`] || 0;
              return (
                <div key={slot} className="group relative h-64 bg-white border-2 border-dashed border-slate-200 rounded-[40px] overflow-hidden flex items-center justify-center hover:border-indigo-400 transition-all shadow-sm">
                  {previews[slot] ? (
                    <>
                      <img src={previews[slot]} style={{ transform: `rotate(${rot}deg)` }} className="w-full h-full object-contain p-6 transition-transform duration-300" alt={slot} />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                        <button type="button" onClick={() => setZoomedImage({url: previews[slot], rot: rot})} className="bg-white p-3 rounded-full shadow-xl">🔍</button>
                        <button type="button" onClick={() => handleRotate(slot)} className="bg-white p-3 rounded-full shadow-xl">🔄</button>
                        <button type="button" onClick={() => handleDeletePhoto(slot)} className="bg-red-500 text-white p-3 rounded-full shadow-xl">🗑️</button>
                        <label className="bg-white p-3 rounded-full shadow-xl text-indigo-600 cursor-pointer">
                          <input type="file" className="hidden" onChange={(e) => handleFileChange(e, slot)} />
                          📸
                        </label>
                      </div>
                    </>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center gap-2 text-slate-300 hover:text-indigo-400">
                      <input type="file" className="hidden" onChange={(e) => handleFileChange(e, slot)} />
                      <span className="text-4xl">+</span>
                      <span className="text-[10px] font-black uppercase tracking-widest">{slot}</span>
                    </label>
                  )}
                </div>
              );
            })}
          </div>

          {/* COLONNE DROITE : FORMULAIRE */}
          <div className="lg:col-span-8 space-y-10 bg-white p-8 md:p-10 rounded-[40px] shadow-sm border border-slate-100">
            <section className="space-y-6">
              <h3 className="font-black text-indigo-900 uppercase text-xs tracking-widest border-b pb-2">1. Identification</h3>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Titre du jeu</label>
                <input type="text" name="title" value={formData.title} onChange={handleInputChange} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold text-lg" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Plateforme</label>
                  <select name="platform_id" value={formData.platform_id} onChange={handleInputChange} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none">
                    <option value="">Choisir...</option>
                    {platforms.map(p => <option key={p.id} value={p.id}>{p.brand_name} - {p.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Éditeur</label>
                  <input type="text" name="publisher" value={formData.publisher} onChange={handleInputChange} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none" />
                </div>
              </div>
            </section>

            <section className="space-y-6">
              <h3 className="font-black text-indigo-900 uppercase text-xs tracking-widest border-b pb-2">2. Format & État</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Format</label>
                  <select name="support_type" value={formData.support_type} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100">
                    <option>Cartouche</option>
                    <option>CD / DVD</option>
                    <option>Disquette</option>
                    <option>Hucard</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Année</label>
                  <input type="number" name="release_year" value={formData.release_year} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Région</label>
                  <select name="region" value={formData.region} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100">
                    <option>PAL (Europe)</option>
                    <option>NTSC (USA)</option>
                    <option>NTSC-J (Japon)</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 p-4 bg-slate-50 rounded-3xl justify-center">
                <Checkbox label="Box" name="is_boxed" checked={formData.is_boxed} onChange={handleInputChange} />
                <Checkbox label="Notice" name="has_manual" checked={formData.has_manual} onChange={handleInputChange} />
                <Checkbox label="Testé" name="is_tested" checked={formData.is_tested} onChange={handleInputChange} />
              </div>
            </section>

            <section className="space-y-6">
              <h3 className="font-black text-indigo-900 uppercase text-xs tracking-widest border-b pb-2">3. Finances & Notes</h3>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Prix d'achat</label>
                  <input type="number" name="acquisition_price" value={formData.acquisition_price} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100 font-bold" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Valeur Estimée</label>
                  <input type="number" name="estimated_value" value={formData.estimated_value} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100 font-bold text-emerald-600" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Notes libres</label>
                <textarea name="notes" value={formData.notes} onChange={handleInputChange} className="w-full p-6 bg-slate-50 rounded-[32px] border-none ring-1 ring-slate-100 h-32 resize-none" />
              </div>
            </section>

            <button type="submit" disabled={saving} className="w-full bg-[#1e1b4b] text-white font-black py-6 rounded-[30px] text-xl shadow-xl hover:bg-indigo-700 transition-all disabled:opacity-50 uppercase">
              {saving ? 'Synchronisation...' : 'Enregistrer les modifications'}
            </button>
          </div>
        </form>
      </div>

      {zoomedImage && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 cursor-zoom-out" onClick={() => setZoomedImage(null)}>
          <img src={zoomedImage.url} style={{ transform: `rotate(${zoomedImage.rot}deg)` }} className="max-w-full max-h-full object-contain" alt="Zoom" />
        </div>
      )}
    </main>
  );
}

function Checkbox({ label, name, checked, onChange }: any) {
  return (
    <label className="flex items-center gap-3 cursor-pointer bg-white px-5 py-3 rounded-xl border border-slate-100 shadow-sm">
      <input type="checkbox" name={name} checked={checked} onChange={onChange} className="w-5 h-5 accent-indigo-600" />
      <span className="text-[10px] font-black text-slate-600 uppercase tracking-wide">{label}</span>
    </label>
  );
}
