import { useState, useEffect } from 'react';
import { Compass, Plus, Trash2, Building2, Clock } from 'lucide-react';
import api from '../services/api';

function Activites() {
  const [hotels, setHotels] = useState([]);
  const [selectedHotelId, setSelectedHotelId] = useState('');
  const [activites, setActivites] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    nom_activite: '',
    categorie: 'Excursion',
    duree: 'Demi-journée',
    tarif: '',
    devise: 'MGA',
    description: '',
  });

  useEffect(() => {
    api.get('/hotels').then((res) => {
      setHotels(res.data);
      if (res.data.length > 0) setSelectedHotelId(String(res.data.at(0).id));
      setLoading(false);
    });
  }, []);

  const fetchActivites = async (hotelId) => {
    if (!hotelId) return;
    const res = await api.get(`/activites?hotel_id=${hotelId}`);
    setActivites(res.data);
  };

  useEffect(() => {
    if (selectedHotelId) fetchActivites(selectedHotelId);
  }, [selectedHotelId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedHotelId) return;
    try {
      await api.post('/activites', { ...form, hotel_id: selectedHotelId });
      setForm({ nom_activite: '', categorie: 'Excursion', duree: 'Demi-journée', tarif: '', devise: 'MGA', description: '' });
      fetchActivites(selectedHotelId);
    } catch (err) {
      alert(err.response?.data?.message || 'Erreur lors de l’ajout');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cette activité ?')) return;
    await api.delete(`/activites/${id}`);
    fetchActivites(selectedHotelId);
  };

  if (loading) return <p className="p-6 text-gray-500">Chargement...</p>;
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Activités Touristiques & Loisirs</h1>
          <p className="text-sm text-gray-500">
            Référencez les excursions, randonnées et activités proposées autour de chaque établissement.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3.5 py-2 shadow-sm min-w-[260px]">
          <Building2 size={18} className="text-blue-600" />
          <select
            value={selectedHotelId}
            onChange={(e) => setSelectedHotelId(e.target.value)}
            className="w-full text-sm font-medium bg-transparent focus:outline-none"
          >
            {hotels.map((h) => (
              <option key={h.id} value={h.id}>
                {h.nom_hotel} ({h.ville})
              </option>
            ))}
          </select>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
      >
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-gray-700 mb-1">Nom de l’activité *</label>
          <input
            type="text"
            placeholder="Ex : Excursion Réserve de Lokobe"
            value={form.nom_activite}
            onChange={(e) => setForm({ ...form, nom_activite: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Catégorie</label>
          <select
            value={form.categorie}
            onChange={(e) => setForm({ ...form, categorie: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2"
          >
            <option value="Excursion">Excursion</option>
            <option value="Randonnée">Randonnée / Parc</option>
            <option value="Nautique">Activité nautique</option>
            <option value="Bien-être">Bien-être & Spa</option>
            <option value="Culture">Découverte culturelle</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Durée</label>
          <input
            type="text"
            placeholder="Ex : 3 heures / Journée"
            value={form.duree}
            onChange={(e) => setForm({ ...form, duree: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Tarif indicatif (0 = inclus)</label>
          <input
            type="number"
            min={0}
            placeholder="Ex : 80000"
            value={form.tarif}
            onChange={(e) => setForm({ ...form, tarif: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
        >
          <Plus size={16} /> Ajouter
        </button>

        <div className="md:col-span-6">
          <input
            type="text"
            placeholder="Description détaillée de l'activité (programme, équipements inclus...)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2"
          />
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {activites.length === 0 ? (
          <div className="col-span-full bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-400">
            <Compass size={28} className="mx-auto mb-2 opacity-50" />
            Aucune activité touristique enregistrée pour cet établissement.
          </div>
        ) : (
          activites.map((a) => (
            <div key={a.id} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                    {a.categorie}
                  </span>
                  <span className="text-xs font-bold text-gray-800">
                    {Number(a.tarif) > 0 ? `${Number(a.tarif).toLocaleString('fr-FR')} ${a.devise}` : 'Inclus / Gratuit'}
                  </span>
                </div>
                <h3 className="mt-2 font-semibold text-gray-900">{a.nom_activite}</h3>
                {a.description && <p className="mt-1 text-xs text-gray-600">{a.description}</p>}
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span className="inline-flex items-center gap-1">
                  <Clock size={13} /> {a.duree || 'Durée libre'}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(a.id)}
                  className="text-red-500 hover:text-red-700"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Activites;
