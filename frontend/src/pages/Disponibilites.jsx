import { useState, useEffect } from 'react';
import { CalendarCheck, Plus, Trash2, Building2, AlertTriangle, CheckCircle2, Ban } from 'lucide-react';
import api from '../services/api';

const STATUT_STYLES = {
  Disponible: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  'Stock limité': { badge: 'bg-amber-50 text-amber-700 border-amber-200', Icon: AlertTriangle },
  'Stop-Sale': { badge: 'bg-red-50 text-red-700 border-red-200', Icon: Ban },
};

function Disponibilites() {
  const [hotels, setHotels] = useState([]);
  const [selectedHotelId, setSelectedHotelId] = useState('');
  const [rooms, setRooms] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    chambre_id: '',
    date_debut: '',
    date_fin: '',
    chambres_allouees: 5,
    statut: 'Disponible',
    notes: '',
  });

  useEffect(() => {
    api.get('/hotels').then((res) => {
      setHotels(res.data);
      if (res.data.length > 0) setSelectedHotelId(String(res.data.at(0).id));
      setLoading(false);
    });
  }, []);

     const fetchHotelData = async (hotelId) => {
    if (!hotelId) return;
    try {
      const [dispRes, publicHotelsRes] = await Promise.all([
        api.get(`/disponibilites?hotel_id=${hotelId}`),
        api.get('/public/hotels'),
      ]);

      setItems(dispRes.data);

      const currentHotel = publicHotelsRes.data.find(
        (h) => String(h.id) === String(hotelId)
      );

      // Dédoublonne les chambres par leur id (une seule entrée par type de chambre)
      const uniqueRooms = Array.from(
        new Map((currentHotel?.chambres || []).map((r) => [r.id, r])).values()
      );

      setRooms(uniqueRooms);
      setForm((prev) => ({
        ...prev,
        chambre_id: uniqueRooms.length > 0 ? String(uniqueRooms.at(0).id) : '',
      }));
    } catch (err) {
      console.error('Erreur chargement données hôtel :', err);
    }
  };



  useEffect(() => {
    if (selectedHotelId) fetchHotelData(selectedHotelId);
  }, [selectedHotelId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedHotelId || !form.chambre_id) return;
    try {
      await api.post('/disponibilites', {
        ...form,
        hotel_id: selectedHotelId,
      });
      setForm((prev) => ({ ...prev, date_debut: '', date_fin: '', notes: '' }));
      fetchHotelData(selectedHotelId);
    } catch (err) {
      alert(err.response?.data?.message || 'Erreur lors de l’ajout');
    }
  };

  const handleQuickStatut = async (item, newStatut) => {
    await api.put(`/disponibilites/${item.id}/statut`, {
      statut: newStatut,
      chambres_allouees: newStatut === 'Stop-Sale' ? 0 : item.chambres_allouees || 5,
    });
    fetchHotelData(selectedHotelId);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cette période ?')) return;
    await api.delete(`/disponibilites/${id}`);
    fetchHotelData(selectedHotelId);
  };

  if (loading) return <p className="p-6 text-gray-500">Chargement...</p>;
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Disponibilités & Stop-Sale</h1>
          <p className="text-sm text-gray-500">
            Pilotez les contingents de chambres alloués et bloquez les dates complètes.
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
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Chambre *</label>
          <select
            value={form.chambre_id}
            onChange={(e) => setForm({ ...form, chambre_id: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2"
            required
          >
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.type_chambre}
              </option>
            ))}
          </select>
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

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Statut *</label>
          <select
            value={form.statut}
            onChange={(e) => setForm({ ...form, statut: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2"
          >
            <option value="Disponible">Disponible</option>
            <option value="Stock limité">Stock limité</option>
            <option value="Stop-Sale">Stop-Sale (Complet)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Contingent (chambres)</label>
          <input
            type="number"
            min={0}
            disabled={form.statut === 'Stop-Sale'}
            value={form.statut === 'Stop-Sale' ? 0 : form.chambres_allouees}
            onChange={(e) => setForm({ ...form, chambres_allouees: e.target.value })}
            className="w-full text-sm border rounded-lg px-3 py-2 disabled:bg-gray-100"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
        >
          <Plus size={16} /> Enregistrer
        </button>
      </form>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
            <tr>
              <th className="px-4 py-3 font-medium">Chambre</th>
              <th className="px-4 py-3 font-medium">Période</th>
              <th className="px-4 py-3 font-medium">Contingent</th>
              <th className="px-4 py-3 font-medium">Statut</th>
              <th className="px-4 py-3 font-medium text-right">Actions rapides</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-gray-400">
                  <CalendarCheck size={28} className="mx-auto mb-2 opacity-50" />
                  Aucune période enregistrée pour cet établissement.
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const st = STATUT_STYLES[item.statut] || STATUT_STYLES.Disponible;
                const Icon = st.Icon;
                return (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{item.type_chambre}</td>
                    <td className="px-4 py-3 text-gray-600">
                      Du {new Date(item.date_debut).toLocaleDateString('fr-FR')} au{' '}
                      {new Date(item.date_fin).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-4 py-3 font-semibold text-gray-800">
                      {item.statut === 'Stop-Sale' ? '0 (Complet)' : `${item.chambres_allouees} ch.`}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${st.badge}`}
                      >
                        <Icon size={13} /> {item.statut}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {item.statut !== 'Stop-Sale' ? (
                        <button
                          type="button"
                          onClick={() => handleQuickStatut(item, 'Stop-Sale')}
                          className="text-xs px-2.5 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                        >
                          Passer en Stop-Sale
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleQuickStatut(item, 'Disponible')}
                          className="text-xs px-2.5 py-1 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                        >
                          Rouvrir
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="text-red-500 hover:text-red-700 p-1 align-middle"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Disponibilites;
