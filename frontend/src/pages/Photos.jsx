import { useState, useEffect } from 'react';
import {
  Image,
  ImagePlus,
  ImageOff,
  Upload,
  Star,
  Trash2,
  Building2,
  Sparkles,
  Loader2,
  ChevronDown,
  CheckCircle2,
} from 'lucide-react';


import api from '../services/api';

function Photos() {
  const [hotels, setHotels] = useState([]);
  const [selectedHotelId, setSelectedHotelId] = useState('');
  const [photos, setPhotos] = useState([]);
  const [file, setFile] = useState(null);
  const [legende, setLegende] = useState('');
  const [estPrincipale, setEstPrincipale] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLegende, setAiLegende] = useState('');
  const [aiMain, setAiMain] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    api.get('/hotels').then((res) => {
      setHotels(res.data);
      if (res.data.length > 0) setSelectedHotelId(String(res.data.at(0).id));
    });
  }, []);

  const fetchPhotos = async (hotelId) => {
    if (!hotelId) return;
    const res = await api.get(`/photos?hotel_id=${hotelId}`);
    setPhotos(res.data);
  };

   const handleGenerateAIPhoto = async (e) => {
    e.preventDefault();
    if (!selectedHotelId) return;
    setAiLoading(true);
    setMessage('');
    try {
      const res = await api.post('/ai/generate-photo', {
        hotel_id: selectedHotelId,
        customPrompt: aiPrompt,
        legende: aiLegende,
        est_principale: aiMain,
      });
      setAiPrompt('');
      setAiLegende('');
      setMessage(res.data.message);
      fetchPhotos(selectedHotelId);
    } catch (err) {
      alert(err.response?.data?.message || "Erreur lors de la génération d'image par IA");
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (selectedHotelId) fetchPhotos(selectedHotelId);
  }, [selectedHotelId]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !selectedHotelId) return;
    setLoading(true);
    setMessage('');
    try {
      const formData = new FormData();
      formData.append('hotel_id', selectedHotelId);
      formData.append('photo', file);
      formData.append('legende', legende);
      formData.append('est_principale', estPrincipale);

      await api.post('/photos', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFile(null);
      setLegende('');
      setEstPrincipale(false);
      setMessage('Photo ajoutée avec succès !');
      fetchPhotos(selectedHotelId);
    } finally {
      setLoading(false);
    }
  };

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';

  return (
    <div className="space-y-8">
      {/* En-tête de page */}
      <header className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Galerie Photos Hôtels
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Gérez les visuels affichés sur les fiches et le portail client.
          </p>
        </div>

        <div className="w-full sm:w-80">
          <label htmlFor="hotel-select" className="mb-1.5 block text-sm font-medium text-slate-700">
            Hôtel
          </label>
          <div className="relative">
            <Building2
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <select
              id="hotel-select"
              value={selectedHotelId}
              onChange={(e) => setSelectedHotelId(e.target.value)}
              className="w-full appearance-none rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm font-medium text-slate-900 shadow-sm transition focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              {hotels.length === 0 && <option value="">Aucun hôtel disponible</option>}
              {hotels.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.nom_hotel} ({h.ville})
                </option>
              ))}
            </select>
            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>
        </div>
      </header>

      {/* Message de confirmation */}
      {message && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
          {message}
        </div>
      )}

      {/* Formulaire d'ajout */}
            {/* Génération d'image par IA */}
      <form
        onSubmit={handleGenerateAIPhoto}
        className="bg-purple-50/70 border border-purple-200 rounded-xl p-5 space-y-3"
      >
        <div className="flex items-center gap-2 text-purple-900 font-semibold text-sm">
          <Sparkles size={17} className="text-purple-600" />
          <span>Générer une photo par Intelligence Artificielle</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-6">
            <label className="block text-xs font-medium text-purple-900 mb-1">
              Prompt descriptif (laissez vide pour générer automatiquement la vue de l'hôtel)
            </label>
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Ex: Bungalow en bois face au lagon turquoise avec piscine au coucher du soleil..."
              className="w-full text-sm border border-purple-200 bg-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-purple-900 mb-1">Légende affichée</label>
            <input
              type="text"
              value={aiLegende}
              onChange={(e) => setAiLegende(e.target.value)}
              placeholder="Ex: Vue panoramique"
              className="w-full text-sm border border-purple-200 bg-white rounded-lg px-3 py-2"
            />
          </div>

          <div className="md:col-span-3 flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-xs text-purple-900">
              <input
                type="checkbox"
                checked={aiMain}
                onChange={(e) => setAiMain(e.target.checked)}
                className="rounded text-purple-600"
              />
              <span>Couverture</span>
            </label>

            <button
              type="submit"
              disabled={aiLoading}
              className="inline-flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-50"
            >
              {aiLoading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
              <span>{aiLoading ? 'Génération...' : 'Générer'}</span>
            </button>
          </div>
        </div>
      </form>

      <form onSubmit={handleUpload} className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Ajouter une photo</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Choisissez une image et ajoutez une légende : elle sera associée à l’hôtel sélectionné.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 p-6 lg:grid-cols-12">
          {/* Fichier */}
          <div className="lg:col-span-5">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              Fichier image <span className="text-red-600">*</span>
            </span>
            <label
              htmlFor="photo-file"
              className="flex min-h-24 cursor-pointer items-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 transition hover:border-blue-500 hover:bg-blue-50/50 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/20"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm ring-1 ring-slate-200">
                <ImagePlus size={20} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-slate-900">
                  {file ? file.name : 'Choisir une image'}
                </span>
                <span className="block text-xs text-slate-500">
                  {file ? 'Cliquez pour changer de fichier' : 'Aucun fichier sélectionné'}
                </span>
              </span>
              <input
                id="photo-file"
                type="file"
                accept="image/*"
                onChange={(e) => setFile(e.target.files[0])}
                className="sr-only"
                required
              />
            </label>
          </div>

          {/* Légende */}
          <div className="lg:col-span-4">
            <label htmlFor="photo-legende" className="mb-1.5 block text-sm font-medium text-slate-700">
              Légende (ex: Piscine, Bungalow)
            </label>
            <input
              id="photo-legende"
              type="text"
              value={legende}
              onChange={(e) => setLegende(e.target.value)}
              placeholder="Vue extérieure..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          {/* Couverture + envoi */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-3">
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={estPrincipale}
                onChange={(e) => setEstPrincipale(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-600/30"
              />
              <span>
                <span className="block text-sm font-medium text-slate-900">Photo de couverture</span>
                <span className="block text-xs text-slate-500">Marquée comme photo principale</span>
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className={`inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
              {loading ? 'Envoi...' : 'Ajouter la photo'}
            </button>
          </div>
        </div>
      </form>

      {/* Galerie */}
      <section aria-labelledby="gallery-title">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="gallery-title" className="text-base font-semibold text-slate-900">
            Photos de l’hôtel
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {photos.length} {photos.length > 1 ? 'photos' : 'photo'}
          </span>
        </div>

        {photos.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <ImageOff size={22} />
            </span>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">Aucune photo pour cet hôtel</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Ajoutez une première image avec le formulaire ci-dessus.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((p) => (
              <li
                key={p.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="relative aspect-[4/3] bg-slate-100">
                  <img
                    src={`http://localhost:5000${p.url_photo}`}
                    alt={p.legende || 'Hôtel'}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  {p.est_principale && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-md bg-amber-400 px-2.5 py-1 text-xs font-semibold text-slate-900 shadow">
                      <Star size={12} fill="currentColor" /> Principale
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <p
                    className="min-w-0 truncate text-sm font-medium text-slate-800"
                    title={p.legende || 'Sans légende'}
                  >
                    {p.legende || 'Sans légende'}
                  </p>
                  <div className="flex shrink-0 items-center gap-1">
                    {!p.est_principale && (
                      <button
                        type="button"
                        onClick={async () => {
                          await api.put(`/photos/${p.id}/main`);
                          fetchPhotos(selectedHotelId);
                        }}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-blue-600 transition hover:bg-blue-50 ${focusRing}`}
                      >
                        <Star size={13} /> Définir principale
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Supprimer la photo"
                      title="Supprimer la photo"
                      onClick={async () => {
                        await api.delete(`/photos/${p.id}`);
                        fetchPhotos(selectedHotelId);
                      }}
                      className={`rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 ${focusRing}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default Photos;