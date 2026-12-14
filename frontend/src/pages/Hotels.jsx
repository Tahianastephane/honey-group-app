import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Search, X, Tag, Eye } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import AiDescriptionButton from '../components/hotels/AiDescriptionButton';
import AiHotelSearch from '../components/hotels/AiHotelSearch';
import { getPromotions, getActivePromotionsByHotel } from '../services/promotionService';

function Hotels() {
  const { user } = useAuth();
  const [hotels, setHotels] = useState([]);
  const [allPromotions, setAllPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingHotel, setEditingHotel] = useState(null);
  const [selectedHotel, setSelectedHotel] = useState(null);
  const [activePromos, setActivePromos] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [aiFilling, setAiFilling] = useState(false);

  const activePromo = activePromos.length > 0 ? activePromos[0] : null;

  const initialForm = {
    nom_hotel: '',
    type_hebergement: 'Hôtel',
    categorie: '',
    ville: '',
    region: '',
    adresse: '',
    telephone: '',
    email: '',
    site_web: '',
    description: '',
    wifi: false,
    piscine: false,
    parking: false,
    climatisation: false,
    restaurant: false,
    navette_aeroport: false,
    spa_bien_etre: false,
    distance_aeroport_km: '',
    duree_trajet_aeroport_min: '',
    heure_checkin: '14:00',
    heure_checkout: '11:00',
    devise_principale: 'EUR',
  };

  const [form, setForm] = useState(initialForm);

  // Charger les hôtels et les promotions actives globales
  const fetchHotelsAndPromos = async () => {
    try {
      const [hotelsRes, promosRes] = await Promise.all([
        api.get('/hotels'),
        getPromotions().catch(() => ({ data: [] })),
      ]);
      setHotels(hotelsRes.data);
      setAllPromotions(promosRes.data || []);
    } catch (err) {
      console.error(err);
      setError('Erreur lors du chargement des hôtels');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHotelsAndPromos();
  }, []);

  // Charger les promotions actives quand on ouvre la fiche d'un hôtel
  useEffect(() => {
    if (selectedHotel?.id) {
      getActivePromotionsByHotel(selectedHotel.id)
        .then((res) => setActivePromos(res.data))
        .catch((err) => console.error('Erreur chargement promotions :', err));
    } else {
      setActivePromos([]);
    }
  }, [selectedHotel]);

  // Récupérer la promotion active d'un hôtel pour le badge dans le tableau
  const getHotelActivePromo = (hotelId) => {
    const today = new Date().toISOString().split('T')[0];
    return allPromotions.find(
      (p) => p.hotel_id === hotelId && p.is_active && p.date_fin >= today
    );
  };

  // Filtrage
  const filteredHotels = hotels.filter(
    (h) =>
      h.nom_hotel?.toLowerCase().includes(search.toLowerCase()) ||
      h.ville?.toLowerCase().includes(search.toLowerCase()) ||
      h.region?.toLowerCase().includes(search.toLowerCase())
  );

  // Ouvrir modal de création
  const openCreate = () => {
    setEditingHotel(null);
    setForm(initialForm);
    setShowModal(true);
    setMessage('');
    setError('');
  };

  // Ouvrir modal d'édition
  const openEdit = (hotel) => {
    setEditingHotel(hotel);
    setForm({
      nom_hotel: hotel.nom_hotel || '',
      type_hebergement: hotel.type_hebergement || 'Hôtel',
      categorie: hotel.categorie || '',
      ville: hotel.ville || '',
      region: hotel.region || '',
      adresse: hotel.adresse || '',
      telephone: hotel.telephone || '',
      email: hotel.email || '',
      site_web: hotel.site_web || '',
      description: hotel.description || '',
      wifi: hotel.wifi || false,
      piscine: hotel.piscine || false,
      parking: hotel.parking || false,
      climatisation: hotel.climatisation || false,
      restaurant: hotel.restaurant || false,
      navette_aeroport: hotel.navette_aeroport || false,
      spa_bien_etre: hotel.spa_bien_etre || false,
      distance_aeroport_km: hotel.distance_aeroport_km || '',
      duree_trajet_aeroport_min: hotel.duree_trajet_aeroport_min || '',
      heure_checkin: hotel.heure_checkin?.slice(0, 5) || '14:00',
      heure_checkout: hotel.heure_checkout?.slice(0, 5) || '11:00',
      devise_principale: hotel.devise_principale || 'EUR',
    });
    setShowModal(true);
    setMessage('');
    setError('');
  };

  // Soumettre création ou modification
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    try {
      if (editingHotel) {
        await api.put(`/hotels/${editingHotel.id}`, form);
        setMessage('Hôtel modifié avec succès');
      } else {
        await api.post('/hotels', form);
        setMessage('Hôtel créé avec succès');
      }

      setShowModal(false);
      fetchHotelsAndPromos();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'enregistrement");
    }
  };

  // Supprimer
  const handleDelete = async (id) => {
    if (!window.confirm('Voulez-vous vraiment désactiver cet hôtel ?')) return;

    try {
      await api.delete(`/hotels/${id}`);
      setMessage('Hôtel désactivé');
      fetchHotelsAndPromos();
    } catch (err) {
      setError('Erreur lors de la suppression');
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  // IA Champ auto
  const handleAutoFillHotel = async () => {
    if (!form.nom_hotel.trim()) {
      setError("Saisissez d'abord le nom de l'hôtel pour le pré-remplir par IA.");
      return;
    }
    setError('');
    setAiFilling(true);
    try {
      const res = await api.post('/ai/auto-fill-hotel', {
        nom_hotel: form.nom_hotel,
        ville: form.ville,
      });
      setForm((prev) => ({
        ...prev,
        ...res.data.hotel,
        nom_hotel: prev.nom_hotel,
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du pré-remplissage IA');
    } finally {
      setAiFilling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Chargement des hôtels...</p>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Hôtels</h1>
          <p className="text-sm text-gray-500 mt-1">
            {filteredHotels.length} hôtel{filteredHotels.length > 1 ? 's' : ''} trouvé
            {filteredHotels.length > 1 ? 's' : ''}
          </p>
        </div>

        {user?.role === 'admin' && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg hover:bg-blue-700 transition"
          >
            <Plus size={18} />
            Ajouter un hôtel
          </button>
        )}
      </div>

      {message && (
        <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg">{message}</div>
      )}
      {error && (
        <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg">{error}</div>
      )}

      {/* Barre de recherche IA + filtre rapide */}
      <div className="space-y-3">
        <AiHotelSearch
          onResults={(aiHotels) => {
            setHotels(aiHotels);
            setSearch('');
          }}
          onReset={() => {
            setSearch('');
            fetchHotelsAndPromos();
          }}
        />

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Filtrer rapidement par nom, ville ou région..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Nom</th>
                <th className="text-left px-4 py-3 font-medium">Type</th>
                <th className="text-left px-4 py-3 font-medium">Catégorie</th>
                <th className="text-left px-4 py-3 font-medium">Ville</th>
                <th className="text-left px-4 py-3 font-medium">Région</th>
                <th className="text-left px-4 py-3 font-medium">Statut</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredHotels.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                    Aucun hôtel trouvé
                  </td>
                </tr>
              ) : (
                filteredHotels.map((hotel) => {
                  const promo = getHotelActivePromo(hotel.id);
                  return (
                    <tr key={hotel.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">
                        <div className="flex items-center gap-2">
                          <span>{hotel.nom_hotel}</span>
                          {promo && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                              <Tag size={12} />-{promo.remise_pourcent}%
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{hotel.type_hebergement}</td>
                      <td className="px-4 py-3">
                        {hotel.categorie ? (
                          <span className="inline-flex items-center gap-1">
                            {hotel.categorie} ★
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{hotel.ville}</td>
                      <td className="px-4 py-3 text-gray-600">{hotel.region || '—'}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                            hotel.is_active
                              ? 'bg-green-50 text-green-700'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {hotel.is_active ? 'Actif' : 'Inactif'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedHotel(hotel)}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md"
                            title="Voir la fiche & promotions"
                          >
                            <Eye size={16} />
                          </button>
                          {user?.role === 'admin' && (
                            <>
                              <button
                                onClick={() => openEdit(hotel)}
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                                title="Modifier"
                              >
                                <Pencil size={16} />
                              </button>
                              <button
                                onClick={() => handleDelete(hotel.id)}
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                                title="Désactiver"
                              >
                                <Trash2 size={16} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      {/* ========== MODAL FICHE DÉTAILLÉE + PROMOTION ACTIVE ========== */}
      {selectedHotel && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {selectedHotel.nom_hotel} {selectedHotel.categorie ? `(${selectedHotel.categorie} ★)` : ''}
                </h2>
                <p className="text-xs text-gray-500">
                  {selectedHotel.ville} {selectedHotel.region ? `— ${selectedHotel.region}` : ''}
                </p>
              </div>
              <button
                onClick={() => setSelectedHotel(null)}
                className="p-1 hover:bg-gray-100 rounded-md"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              {/* Bandeau Promotion Active automatique */}
              {activePromo && (
                <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg flex items-start gap-3">
                  <Tag className="text-amber-600 shrink-0 mt-0.5" size={18} />
                  <div>
                    <p className="font-bold text-amber-900">
                      Promotion active : {activePromo.titre} (-{activePromo.remise_pourcent}%)
                    </p>
                    {activePromo.description && (
                      <p className="text-xs text-amber-800 mt-1">{activePromo.description}</p>
                    )}
                    <p className="text-xs text-amber-700 mt-1">
                      Valable du {new Date(activePromo.date_debut).toLocaleDateString('fr-FR')} au{' '}
                      {new Date(activePromo.date_fin).toLocaleDateString('fr-FR')}
                      {activePromo.code_promo ? ` • Code : ${activePromo.code_promo}` : ''}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 bg-gray-50 p-4 rounded-lg">
                <div>
                  <span className="text-gray-500 block text-xs">Adresse</span>
                  <span className="font-medium">{selectedHotel.adresse || '—'}</span>
                </div>
                <div>
                  <span className="text-gray-500 block text-xs">Téléphone / Email</span>
                  <span className="font-medium">
                    {selectedHotel.telephone || '—'} • {selectedHotel.email || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block text-xs">Distance Aéroport</span>
                  <span className="font-medium">
                    {selectedHotel.distance_aeroport_km ? `${selectedHotel.distance_aeroport_km} km` : '—'}
                    {selectedHotel.duree_trajet_aeroport_min ? ` (${selectedHotel.duree_trajet_aeroport_min} min)` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block text-xs">Devise principale</span>
                  <span className="font-medium">{selectedHotel.devise_principale || 'EUR'}</span>
                </div>
              </div>

              {selectedHotel.description && (
                <div>
                  <span className="text-gray-500 block text-xs mb-1">Description</span>
                  <p className="text-gray-700 leading-relaxed">{selectedHotel.description}</p>
                </div>
              )}

              <div className="flex justify-end pt-3 border-t">
                <button
                  onClick={() => setSelectedHotel(null)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ========== MODAL CRÉATION / ÉDITION ========== */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h2 className="text-lg font-semibold">
                {editingHotel ? "Modifier l'hôtel" : 'Ajouter un hôtel'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 hover:bg-gray-100 rounded-md"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Infos principales */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom de l'hôtel *
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      name="nom_hotel"
                      value={form.nom_hotel}
                      onChange={handleChange}
                      required
                      className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={handleAutoFillHotel}
                      disabled={aiFilling || !form.nom_hotel.trim()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition disabled:opacity-50"
                    >
                      <span>{aiFilling ? 'Remplissage IA...' : '✨ Remplir par IA'}</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type d'hébergement
                  </label>
                  <select
                    name="type_hebergement"
                    value={form.type_hebergement}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Hôtel">Hôtel</option>
                    <option value="Lodge">Lodge</option>
                    <option value="Resort">Resort</option>
                    <option value="Maison d'hôtes">Maison d'hôtes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Catégorie (Étoiles)
                  </label>
                  <input
                    type="number"
                    name="categorie"
                    min="1"
                    max="5"
                    value={form.categorie}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ville *</label>
                  <input
                    type="text"
                    name="ville"
                    value={form.ville}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Région</label>
                  <input
                    type="text"
                    name="region"
                    value={form.region}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Adresse</label>
                  <input
                    type="text"
                    name="adresse"
                    value={form.adresse}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
                  <input
                    type="text"
                    name="telephone"
                    value={form.telephone}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Distance aéroport (km)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="distance_aeroport_km"
                    value={form.distance_aeroport_km}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Durée trajet (min)
                  </label>
                  <input
                    type="number"
                    name="duree_trajet_aeroport_min"
                    value={form.duree_trajet_aeroport_min}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <AiDescriptionButton
                  hotelData={form}
                  onGenerated={(text) => setForm((prev) => ({ ...prev, description: text }))}
                />
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={3}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Équipements</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { name: 'wifi', label: 'Wi-Fi' },
                    { name: 'piscine', label: 'Piscine' },
                    { name: 'parking', label: 'Parking' },
                    { name: 'climatisation', label: 'Climatisation' },
                    { name: 'restaurant', label: 'Restaurant' },
                    { name: 'navette_aeroport', label: 'Navette aéroport' },
                    { name: 'spa_bien_etre', label: 'Spa / Bien-être' },
                  ].map((eq) => (
                    <label key={eq.name} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        name={eq.name}
                        checked={form[eq.name]}
                        onChange={handleChange}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      {eq.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingHotel ? 'Enregistrer' : "Créer l'hôtel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Hotels;
