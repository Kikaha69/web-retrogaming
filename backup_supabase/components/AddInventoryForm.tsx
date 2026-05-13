'use client'
import { useState, useEffect, ChangeEvent } from 'react'
import { supabase } from '../lib/supabaseClient'

// Structure initiale pour réinitialiser le formulaire proprement
const initialFormState = {
  category: 'game',
  brand_id: '',
  platform_id: '',
  name: '',
  condition: 'good',
  region: 'PAL',
  serial_number: '',
  is_boxed: false,
  has_manual: false,
  acquisition_date: '',
  acquisition_price: '',
}

export default function AddInventoryForm() {
  const [formData, setFormData] = useState(initialFormState)
  const [brands, setBrands] = useState<any[]>([])
  const [platforms, setPlatforms] = useState<any[]>([])
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // 1. Charger les marques au démarrage
  useEffect(() => {
    async function getBrands() {
      const { data } = await supabase.from('brands').select('*').order('name')
      if (data) setBrands(data)
    }
    getBrands()
  }, [])

  // 2. Charger les modèles quand une marque est sélectionnée
  useEffect(() => {
    async function getPlatforms() {
      if (!formData.brand_id) {
        setPlatforms([])
        return
      }
      const { data } = await supabase
        .from('platforms')
        .select('*')
        .eq('brand_id', formData.brand_id)
        .order('name')
      if (data) setPlatforms(data)
    }
    getPlatforms()
  }, [formData.brand_id])

  // 3. Gérer les changements de champs texte/select/checkbox
  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked
      setFormData((prev) => ({ ...prev, [name]: checked }))
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }))
    }
  }

  // 4. Gérer le choix de l'image + Prévisualisation
  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setImageFile(file)
    if (file) {
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
    } else {
      setPreviewUrl(null)
    }
  }

  // 5. Envoi des données
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    let uploadedImageUrl = null

    try {
      // A. Upload de l'image si présente
      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop()
        const fileName = `${Math.random()}.${fileExt}`
        const filePath = `items/${fileName}`

        const { error: uploadError } = await supabase.storage
          .from('collection-images')
          .upload(filePath, imageFile)

        if (uploadError) throw uploadError

        const { data: urlData } = supabase.storage
          .from('collection-images')
          .getPublicUrl(filePath)
        
        uploadedImageUrl = urlData.publicUrl
      }

      // B. Enregistrement en base (on exclut brand_id de l'envoi)
      const { brand_id, ...dataToSubmit } = formData
      
      const { error: insertError } = await supabase.from('inventory').insert([{
        ...dataToSubmit,
        image_url: uploadedImageUrl,
        acquisition_price: formData.acquisition_price ? parseFloat(formData.acquisition_price) : null,
        acquisition_date: formData.acquisition_date || null
      }])

      if (insertError) throw insertError

      // C. Succès : On réinitialise tout
      alert("Objet ajouté avec succès ! 🕹️")
      setFormData(initialFormState)
      setImageFile(null)
      setPreviewUrl(null)
      
    } catch (error: any) {
      alert("Erreur : " + error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="p-8 bg-white border border-slate-100 rounded-3xl shadow-lg text-black space-y-5">
      <h2 className="text-2xl font-extrabold text-indigo-950 mb-6 border-b pb-2">📦 Nouvelle Acquisition</h2>
      
      {/* Catégorie & Marque */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Type</label>
          <select name="category" value={formData.category} onChange={handleInputChange} className="w-full p-3 border rounded-xl bg-gray-50 outline-none focus:ring-2 ring-indigo-200">
            <option value="game">Jeu / Logiciel</option>
            <option value="console">Console / Ordinateur</option>
            <option value="accessory">Accessoire</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Constructeur</label>
          <select name="brand_id" value={formData.brand_id} onChange={handleInputChange} className="w-full p-3 border rounded-xl bg-gray-50 outline-none focus:ring-2 ring-indigo-200" required>
            <option value="">Choisir...</option>
            {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
      </div>

      {/* Modèle & Nom */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Modèle</label>
          <select name="platform_id" value={formData.platform_id} onChange={handleInputChange} className="w-full p-3 border rounded-xl bg-gray-50 disabled:opacity-50" disabled={!formData.brand_id} required>
            <option value="">Choisir...</option>
            {platforms.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nom précis</label>
          <input type="text" name="name" value={formData.name} onChange={handleInputChange} placeholder="ex: Sonic 2, Pack Mario..." className="w-full p-3 border rounded-xl bg-gray-50" required />
        </div>
      </div>

      {/* Détails État/Boîte */}
      <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100 grid grid-cols-2 gap-4">
        <label className="flex items-center text-sm font-medium text-indigo-900 cursor-pointer">
          <input type="checkbox" name="is_boxed" checked={formData.is_boxed} onChange={handleInputChange} className="mr-3 h-5 w-5 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500" />
          Complet en boîte (CIB)
        </label>
        <label className="flex items-center text-sm font-medium text-indigo-900 cursor-pointer">
          <input type="checkbox" name="has_manual" checked={formData.has_manual} onChange={handleInputChange} className="mr-3 h-5 w-5 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500" />
          Manuel inclus
        </label>
      </div>

      {/* Numéro de série (Optionnel pour console) */}
      {formData.category === 'console' && (
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Numéro de Série (S/N)</label>
          <input type="text" name="serial_number" value={formData.serial_number} onChange={handleInputChange} className="w-full p-3 border rounded-xl" placeholder="ex: SN0231..." />
        </div>
      )}

      {/* Image avec Preview */}
      <div className="space-y-3">
        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Photo de l'objet</label>
        {previewUrl && (
          <div className="relative w-full h-40 rounded-xl overflow-hidden border bg-gray-100">
            <img src={previewUrl} alt="Preview" className="w-full h-full object-contain" />
            <button type="button" onClick={() => {setImageFile(null); setPreviewUrl(null)}} className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 text-xs px-2 shadow-lg">✕</button>
          </div>
        )}
        <input type="file" accept="image/*" onChange={handleImageChange} className="text-sm w-full file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer" />
      </div>
	  
<div>
  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Notes / Maintenance</label>
  <textarea 
    name="notes" 
    value={formData.notes} 
    onChange={handleInputChange} 
    placeholder="Changement de pile, déjaunissement..." 
    className="w-full p-3 border rounded-xl bg-gray-50 h-24"
  />
</div>
      <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white p-4 rounded-2xl font-bold text-lg hover:shadow-xl hover:bg-indigo-700 transition-all disabled:bg-gray-300">
        {loading ? '📦 Envoi en cours...' : 'Ajouter à la Collection'}
      </button>
    </form>
  )
}