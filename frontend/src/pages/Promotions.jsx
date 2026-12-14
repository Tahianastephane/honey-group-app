import { useState, useEffect } from 'react';
import { Tag, Plus, Trash2, Building2, Percent, Calendar } from 'lucide-react';
import api from '../services/api';

function Promotions() {
  const [hotels, setHotels] = useState([]);
  const [selectedHotelId, setSelectedHotelId] = useState('');
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    titre: '',
    description: '',
    remise_pourcent: 15,
    code_promo: '',
    date_debut: '',
    date_fin: '',
  });

  useEffect(() => {
    api.get('/hotels').then((res) => {
      setHotels(res.data);
      if (res.data.length > 0) setSelectedHotelId(String(res.data.at(0).id));
      setLoading(false);
    });
  }, []);

  const fetchPromos = async (hotelId) => {
    if (!hotelId) return;
    const res = await api.get(`/promotions?hotel_id=${hotelId}`);
    setPromos(res.data);
  };

  useEffect(() => {
    if (selectedHotelId) fetchPromos(selectedHotelId);
  }, [selectedHotelId]);

const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);
  try {
    const res = await createPromotion(formData);
    // Ajoute immédiatement la nouvelle promotion active en haut de la liste sans recharger
    setPromotions((prev) => [res.data, ...prev]);
    // Réinitialise le formulaire
    setFormData({
      hotel_id: '',
      titre: '',
      description: '',
      remise_pourcent: '',
      code_promo: '',
      date_debut: '',
      date_fin: '',
    });
    setShowModal(false);
  } catch (err) {
    alert(err.response?.data?.message || 'Erreur lors de la création de la promotion');
  } finally {
    setLoading(false);
  }
};


  const handleToggle = async (id) => {
    await api.put(`/promotions/${id}/toggle`);
    fetchPromos(selectedHotelId);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cette promotion ?')) return;
    await api.delete(`/promotions/${id}`);
    fetchPromos(selectedHotelId);
  };

  if (loading) return <p className="p-6 text-gray-500">Chargement...</p>;
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Promotions & Offres Spéciales</h1>
          <p className="text-sm text-gray-500">
            Configurez les remises saisonnières et offres Early Booking visibles par les forfaitistes et voyageurs.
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
          <label className="block text-xs font-medium text-gray-700 mb-1">Titre de l’offre *</label>
          <input
            type="text"
            placeholder="Ex : Offre Early Booking -15 %"
            value={form.titre}
            onChange={(e) => setForm({ ...form, titre: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Remise (%) *</label>
          <input
            type="number"
            min={1}
            max={100}
            value={form.remise_pourcent}
            onChange={(e) => setForm({ ...form, remise_pourcent: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Du *</label>
          <input
            type="date"
            value={form.date_debut}
            onChange={(e) => setForm({ ...form, date_debut: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Au *</label>
          <input
            type="date"
            value={form.date_fin}
            onChange={(e) => setForm({ ...form, date_fin: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2"
            required
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
        >
          <Plus size={16} /> Ajouter
        </button>

        <div className="md:col-span-4">
          <input
            type="text"
            placeholder="Conditions / description (ex : Valable pour tout séjour de 4 nuits minimum)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2"
          />
        </div>

        <div className="md:col-span-2">
          <input
            type="text"
            placeholder="Code promo optionnel (ex : HONEY15)"
            value={form.code_promo}
            onChange={(e) => setForm({ ...form, code_promo: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2 uppercase"
          />
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {promos.length === 0 ? (
          <div className="col-span-full bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-400">
            <Tag size={28} className="mx-auto mb-2 opacity-50" />
            Aucune promotion configurée pour cet établissement.
          </div>
        ) : (
          promos.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                    <Percent size={12} /> -{Number(p.remise_pourcent)} %
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      p.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {p.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h3 className="mt-2 font-semibold text-gray-900">{p.titre}</h3>
                {p.description && <p className="mt-1 text-xs text-gray-600">{p.description}</p>}
                {p.code_promo && (
                  <p className="mt-2 text-xs font-mono text-blue-700 bg-blue-50 inline-block px-2 py-0.5 rounded">
                    Code : {p.code_promo}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span className="inline-flex items-center gap-1">
                  <Calendar size={13} />
                  {new Date(p.date_debut).toLocaleDateString('fr-FR')} → {new Date(p.date_fin).toLocaleDateString('fr-FR')}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggle(p.id)}
                    className="text-blue-600 hover:underline font-medium"
                  >
                    {p.is_active ? 'Désactiver' : 'Activer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Promotions;
