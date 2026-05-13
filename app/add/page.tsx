'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect, ChangeEvent, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

// --- COMPOSANT DE CONTENU ---
function AddItemContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<'hardware' | 'games'>('hardware');
  const [loading, setLoading] = useState(false);

  const [brands, setBrands] = useState<any[]>([]);
  const [platforms, setPlatforms] = useState<any[]>([]);
  const [selectedBrand, setSelectedBrand] = useState('');

  const [isAddingBrand, setIsAddingBrand] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');

  const [isAddingPlatform, setIsAddingPlatform] = useState(false);
  const [newPlatformName, setNewPlatformName] = useState('');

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
  });

  const [imageFiles, setImageFiles] = useState<any>({ front: null, back: null, detail: null });
  const [previews, setPreviews] = useState<any>({ front: null, back: null, detail: null });
  const [zoomedImage, setZoomedImage] = useState<any>(null);

  useEffect(() => {
    const type = searchParams.get('type');
    if (type === 'games' || type === 'hardware') {
      setMode(type);
    }

    async function fetchBrands() {
      const res = await fetch('/api/brands');
      const data = await res.json();
      if (Array.isArray(data)) setBrands(data);
    }
    fetchBrands();
  }, [searchParams]);

  useEffect(() => {
    async function fetchPlatforms() {
      if (!selectedBrand) {
        setPlatforms([]);
        return;
      }
      const res = await fetch(`/api/platforms?brand_id=${selectedBrand}`);
      const data = await res.json();
      if (Array.isArray(data)) setPlatforms(data);
    }
    fetchPlatforms();
  }, [selectedBrand]);

  const handleAddBrand = async () => {
    if (!newBrandName.trim()) return;
    const res = await fetch('/api/brands', {
      method: 'POST',
      body: JSON.stringify({ name: newBrandName.trim() })
    });
    const data = await res.json();
    setBrands([...brands, data]);
    setSelectedBrand(data.id);
    setIsAddingBrand(false);
    setNewBrandName('');
  };

  const handleAddPlatform = async () => {
    if (!newPlatformName.trim() || !selectedBrand) return;
    const res = await fetch('/api/platforms', {
      method: 'POST',
      body: JSON.stringify({
        name: newPlatformName.trim(),
        brand_id: selectedBrand,
        type: mode === 'hardware' ? 'Console' : 'Game'
      })
    });
    const data = await res.json();
    setPlatforms([...platforms, data]);
    setFormData({ ...formData, platform_id: data.id });
    setIsAddingPlatform(false);
    setNewPlatformName('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement HTMLSelectElement HTMLTextAreaElement |>) => {
    const { name, value, type } = e.target;
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    setFormData((prev: any) => ({ ...prev, [name]: val }));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>, slot: string) => {
    const file = e.target.files?.[0] || null;
    setImageFiles({ ...imageFiles, [slot]: file });
    if (file) setPreviews({ ...previews, [slot]: URL.createObjectURL(file) });
  };

  const uploadToCloudinary = async (file: File) => {
    const data = new FormData();
    data.append("file", file);
    data.append("upload_preset", "Inventaire_Retrogaming");
    
    const res = await fetch(`[https://api.cloudinary.com/v1_1/dehv2hd06/image/upload](https://api.cloudinary.com/v1_1/dehv2hd06/image/upload)`, {
      method: "POST",
      body: data
    });
    const fileData = await res.json();
    return fileData.secure_url;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const urls: any = { front: null, back: null, detail: null };
      for (const slot of ['front', 'back', 'detail']) {
        if (imageFiles[slot]) {
          urls[slot] = await uploadToCloudinary(imageFiles[slot]);
        }
      }
      
      const payload = {
        ...formData,
        photo_front: urls.front,
        photo_back: urls.back,
        photo_detail: urls.detail,
      };

      const endpoint = mode === 'hardware' ? '/api/hardware' : '/api/games';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error("Erreur serveur");

      router.push('/');
      router.refresh();
    } catch (err: any) {
      alert("Erreur: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-12 text-black">
      <div className="max-w-6xl mx-auto">
        <Link className="text-indigo-600 hover:text-indigo-800 mb-6 inline-block font-bold" href="/">← Retour</Link>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="flex p-1.5 bg-slate-200 rounded-2xl w-fit shadow-inner">
            <button type="button" onClick={() => setMode('hardware')} className={`px-10 py-3 rounded-xl font-black transition-all ${mode === 'hardware' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500'}`}>🕹️ MATÉRIEL</button>
            <button type="button" onClick={() => setMode('games')} className={`px-10 py-3 rounded-xl font-black transition-all ${mode === 'games' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500'}`}>💿 JEU VIDÉO</button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            <div className="lg:col-span-4 space-y-6">
              <h3 className="font-black text-xl uppercase border-l-4 border-amber-500 pl-3">Photos</h3>
              <div className="flex flex-col gap-4">
                {['front', 'back', 'detail'].map((slot) => {
                  const currentRotation = formData[`rotation_${slot}`] || 0;
                  return (
                    <div key={slot} className="group relative w-full h-64 bg-white border-2 border-dashed border-slate-300 rounded-[32px] overflow-hidden flex items-center justify-center transition-all hover:border-amber-400">
                      {previews[slot] ? (
                        <>
                          <img 
                            src={previews[slot]} 
                            className="w-full h-full object-contain p-4" 
                            style={{ transform: `rotate(${currentRotation}deg)` }} 
                            alt={slot} 
                          />
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                            <button type="button" onClick={() => setZoomedImage({ url: previews[slot], rotation: currentRotation })} className="bg-white p-2 rounded-full">🔍</button>
                            <button type="button" onClick={() => setFormData((prev: any) => ({ ...prev, [`rotation_${slot}`]: (currentRotation + 90) % 360 }))} className="bg-white p-2 rounded-full">🔄</button>
                            <button type="button" onClick={() => { setPreviews((prev: any) => ({ ...prev, [slot]: null })); setImageFiles((prev: any) => ({ ...prev, [slot]: null })); }} className="bg-red-500 p-2 rounded-full text-white">🗑️</button>
                          </div>
                        </>
                      ) : (
                        <div className="relative w-full h-full flex flex-col items-center justify-center text-slate-400">
                          <span className="text-3xl">+</span>
                          <span className="text-[10px] font-black uppercase mt-1">{slot}</span>
                          <input type="file" accept="image/*" capture="environment" onChange={(e) => handleFileChange(e, slot)} className="absolute inset-0 opacity-0 cursor-pointer" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            
            <div className="lg:col-span-8 space-y-8 bg-white p-6 md:p-10 rounded-[40px] shadow-sm">
              <section className="space-y-4">
                <h3 className="font-black text-indigo-900 uppercase text-xs border-b pb-2">1. Identification</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Constructeur</label>
                    <div className="flex gap-2">
                      {isAddingBrand ? (
                        <>
                          <input type="text" value={newBrandName} onChange={(e) => setNewBrandName(e.target.value)} className="flex-1 p-3 bg-slate-50 rounded-xl ring-1 ring-indigo-500" />
                          <button type="button" onClick={handleAddBrand} className="bg-emerald-500 text-white px-4 rounded-xl">OK</button>
                        </>
                      ) : (
                        <>
                          <select value={selectedBrand} onChange={(e) => setSelectedBrand(e.target.value)} className="flex-1 p-3 bg-slate-50 rounded-xl ring-1 ring-slate-200" required>
                            <option value="">Choisir...</option>
                            {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                          </select>
                          <button type="button" onClick={() => setIsAddingBrand(true)} className="bg-indigo-50 text-indigo-600 px-4 rounded-xl font-bold">+</button>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Plateforme</label>
                    <div className="flex gap-2">
                      {isAddingPlatform ? (
                        <>
                          <input type="text" value={newPlatformName} onChange={(e) => setNewPlatformName(e.target.value)} className="flex-1 p-3 bg-slate-50 rounded-xl ring-1 ring-indigo-500" />
                          <button type="button" onClick={handleAddPlatform} className="bg-emerald-500 text-white px-4 rounded-xl">OK</button>
                        </>
                      ) : (
                        <>
                          <select name="platform_id" value={formData.platform_id} onChange={handleInputChange} className="flex-1 p-3 bg-slate-50 rounded-xl ring-1 ring-slate-200" required disabled={!selectedBrand}>
                            <option value="">Choisir...</option>
                            {platforms.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                          <button type="button" onClick={() => setIsAddingPlatform(true)} className="bg-indigo-50 text-indigo-600 px-4 rounded-xl font-bold" disabled={!selectedBrand}>+</button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 ml-2 uppercase">Nom / Titre</label>
                  <input type="text" name="name" value={formData.name} onChange={handleInputChange} className="w-full p-3 bg-slate-50 rounded-xl ring-1 ring-slate-200" required />
                </div>
              </section>

              <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white font-black py-5 rounded-3xl shadow-xl disabled:opacity-50 uppercase tracking-widest">
                {loading ? 'Sauvegarde...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {zoomedImage && (
        <div className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-6" onClick={() => setZoomedImage(null)}>
          <img src={zoomedImage.url} className="max-w-full max-h-full object-contain" style={{ transform: `rotate(${zoomedImage.rotation}deg)` }} alt="Zoom" />
        </div>
      )}
    </main>
  );
}

// --- PAGE EXPORT ---
export default function AddItemPage() {
  return (
    <Suspense className="p-20 text-center font-black text-black" fallback="{<div">Chargement...</div>}>
      <AddItemContent/>
    </Suspense>
  );
}

function Checkbox({ label, name, checked, onChange }: any) {
  return (
    <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-2 rounded-lg shadow-sm ring-1 ring-slate-100">
      <input type="checkbox" name={name} checked={checked} onChange={onChange} className="w-4 h-4 rounded text-indigo-600" />
      <span className="text-[10px] font-black text-slate-700 uppercase">{label}</span>
    </label>
  );
}