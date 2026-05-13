'use client';

// Ajoute cette ligne pour forcer le rendu dynamique
export const dynamic = 'force-dynamic';

import { useState, useEffect, ChangeEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

export default function EditHardwarePage() {
  const params = useParams();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [brands, setBrands] = useState<any[]>([]);
  const [platforms, setPlatforms] = useState<any[]>([]);
  const [selectedBrand, setSelectedBrand] = useState('');

  const [formData, setFormData] = useState<any>({
    name: '',
    platform_id: '',
    type: 'Console de salon',
    region: 'PAL',
    condition: 'Très bon état',
    version: '',
    serial_number: '',
    release_year: '',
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
        const resBrands = await fetch('/api/brands');
        const brandsData = await resBrands.json();
        setBrands(brandsData);

        const resItem = await fetch(`/api/hardware/${params.id}`);
        const item = await resItem.json();
        
        if (item) {
          setFormData({
            ...item,
            acquisition_date: item.acquisition_date || '',
            is_tested: Boolean(item.is_tested),
            is_boxed: Boolean(item.is_boxed),
            has_manual: Boolean(item.has_manual),
            serial_number: item.serial_number || '',
            release_year: item.release_year || '',
            region: item.region || 'PAL'
          });

          if (item.brand_id) setSelectedBrand(item.brand_id);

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

  useEffect(() => {
    async function getPlatforms() {
      if (!selectedBrand) return;
      const res = await fetch(`/api/platforms?brand_id=${selectedBrand}`);
      const data = await res.json();
      setPlatforms(data);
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

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>, slot: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Stocker le fichier réel pour l'upload plus tard
    setImageFiles((prev: any) => ({ ...prev, [slot]: file }));
    // Créer une URL locale juste pour l'aperçu dans le navigateur
    setPreviews((prev: any) => ({ ...prev, [slot]: URL.createObjectURL(file) }));
  };

  // --- LOGIQUE D'UPLOAD CORRIGÉE AVEC DEBUGGING ---
  const uploadToCloudinary = async (file: File) => {
    const data = new FormData();
    data.append("file", file);
    
    // Tes valeurs récupérées du fichier Add
    data.append("upload_preset", "Inventaire_Retrogaming"); 
    
    const cloudName = "dehv2hd06"; 
    
    console.log(`☁️ Cloudinary : Tentative d'upload vers ${cloudName}...`);

    try {
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { 
        method: "POST",
        body: data
      });
      
      const fileData = await res.json();
      
      if (!res.ok) {
        throw new Error(`Erreur Cloudinary: ${fileData.error?.message || res.statusText}`);
      }
      
      console.log("☁️ Cloudinary : Upload réussi !", fileData.secure_url);
      return fileData.secure_url;
      
    } catch (error: any) {
      console.error("❌ ERREUR UPLOAD CLOUDINARY:", error.message);
      throw error;
    }
  }
  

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
    console.log("💾 Début de la sauvegarde...");

    try {
      // Créer une copie pour ne pas modifier l'état directement pendant l'upload
      const updatedData = { ...formData };

      // 1. Uploader les nouvelles images s'il y en a
      const slots = ['front', 'back', 'detail'];
      let uploadErrors = [];

      for (const slot of slots) {
        if (imageFiles[slot]) {
          console.log(`📸 Fichier détecté pour '${slot}', lancement de l'upload...`);
          try {
            const url = await uploadToCloudinary(imageFiles[slot]);
            updatedData[`photo_${slot}`] = url; // Mettre à jour l'URL avec celle de Cloudinary
          } catch (uploadError: any) {
            uploadErrors.push(`Erreur photo ${slot}: ${uploadError.message}`);
          }
        }
      }

      // Si des uploads ont échoué, on arrête tout avant de casser la base Turso
      if (uploadErrors.length > 0) {
        throw new Error(`L'envoi des photos a échoué.\n${uploadErrors.join('\n')}`);
      }

      console.log("Données finales envoyées à Turso:", updatedData);

      // 2. Envoyer les données complètes (avec les nouvelles URLs) à Turso
      const res = await fetch(`/api/hardware/${params.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(`Erreur API Turso: ${errorData.error || res.statusText}`);
      }

      console.log("✅ Sauvegarde réussie sur Turso !");
      router.push(`/hardware/${params.id}`);
      router.refresh();
    } catch (err: any) {
      // Afficher l'erreur dans une alerte pour l'utilisateur
      alert(`⚠️ Échec de la sauvegarde :\n${err.message}`);
      console.error("Détails erreur sauvegarde:", err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-20 text-center font-black animate-pulse text-indigo-600 uppercase">Synchronisation...</div>;

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-12 text-slate-900">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-12">
            <Link href={`/hardware/${params.id}`} className="text-slate-400 hover:text-indigo-600 font-bold uppercase text-xs tracking-widest transition-colors">
                ← Annuler
            </Link>
            <h1 className="text-2xl font-black uppercase tracking-tighter italic">Édition <span className="text-indigo-600">Matériel</span></h1>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          <div className="lg:col-span-4 space-y-6">
              <h3 className="font-black text-xl uppercase tracking-tighter border-l-4 border-indigo-600 pl-3">Photos</h3>
              {['front', 'back', 'detail'].map((slot) => {
                  const rotation = formData[`rotation_${slot}`] || 0;
                  const currentPreview = previews[slot];
                  
                  return (
                    <div key={slot} className="group relative w-full h-64 bg-white border-2 border-dashed border-slate-200 rounded-[40px] overflow-hidden flex items-center justify-center transition-all hover:border-indigo-400 shadow-sm">
                        {currentPreview ? (
                            <>
                                <img 
                                    src={currentPreview} 
                                    className="w-full h-full object-contain p-6 transition-transform duration-300" 
                                    style={{ transform: `rotate(${rotation}deg)` }} 
                                    alt={slot}
                                />
                                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                                    <button type="button" onClick={() => setZoomedImage({url: currentPreview, rot: rotation})} className="bg-white p-3 rounded-full shadow-xl">🔍</button>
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

          <div className="lg:col-span-8 space-y-10 bg-white p-8 md:p-10 rounded-[40px] shadow-sm border border-slate-100">
            
            <section className="space-y-6">
              <h3 className="font-black text-indigo-900 uppercase text-xs tracking-widest border-b pb-2">1. Identification</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Constructeur</label>
                  <select value={selectedBrand} onChange={(e) => setSelectedBrand(e.target.value)} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none">
                      <option value="">Choisir...</option>
                      {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Plateforme</label>
                  <select name="platform_id" value={formData.platform_id} onChange={handleInputChange} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none">
                      <option value="">Choisir...</option>
                      {platforms.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Nom de l'unité</label>
                <input type="text" name="name" value={formData.name} onChange={handleInputChange} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold" />
              </div>
            </section>

            <section className="space-y-6">
              <h3 className="font-black text-indigo-900 uppercase text-xs tracking-widest border-b pb-2">2. Spécifications & État</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                   <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Type</label>
                   <select name="type" value={formData.type} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100">
                     <option value="Console de salon">Salon</option>
                     <option value="Console portable">Portable</option>
                     <option value="Ordinateur">Ordinateur</option>
                   </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Région</label>
                  <select name="region" value={formData.region} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100 font-bold">
                    <option value="PAL">PAL</option>
                    <option value="NTSC-U">NTSC-U (USA)</option>
                    <option value="NTSC-J">NTSC-J (Jap)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Année de sortie</label>
                  <input type="number" name="release_year" value={formData.release_year || ''} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100" placeholder="1995" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Numéro de série</label>
                  <input type="text" name="serial_number" value={formData.serial_number || ''} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100 font-mono" placeholder="S/N..." />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">Version / Couleur</label>
                  <input type="text" name="version" value={formData.version || ''} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100" placeholder="Ex: Arctic Blue" />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 p-4 bg-slate-50 rounded-3xl">
                <Checkbox label="Boîte" name="is_boxed" checked={formData.is_boxed} onChange={handleInputChange} />
                <Checkbox label="Notice" name="has_manual" checked={formData.has_manual} onChange={handleInputChange} />
                <Checkbox label="Testé" name="is_tested" checked={formData.is_tested} onChange={handleInputChange} />
              </div>
            </section>

            <section className="space-y-6">
              <h3 className="font-black text-indigo-900 uppercase text-xs tracking-widest border-b pb-2">3. Finances & Notes</h3>
              <div className="grid grid-cols-2 gap-4">
                <input type="number" name="acquisition_price" value={formData.acquisition_price} onChange={handleInputChange} placeholder="Prix d'achat" className="w-full p-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100 font-bold" />
                <input type="number" name="estimated_value" value={formData.estimated_value} onChange={handleInputChange} placeholder="Valeur estimée" className="w-full p-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100 font-bold text-emerald-600" />
              </div>
              <textarea name="notes" value={formData.notes} onChange={handleInputChange} className="w-full p-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100 h-32 resize-none" placeholder="Notes techniques, état esthétique..." />
            </section>

            <button type="submit" disabled={saving} className="w-full bg-[#1e1b4b] text-white font-black py-6 rounded-[30px] text-xl shadow-xl hover:bg-indigo-700 transition-all disabled:opacity-50 uppercase tracking-tighter">
              {saving ? 'Synchronisation...' : 'Valider les modifications'}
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