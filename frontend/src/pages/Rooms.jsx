import { useState, useEffect } from 'react';
import { BedDouble, CalendarRange, Coins, Plus, Trash2, Pencil, Building2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import AiTarifImporter from '../components/rooms/AiTarifImporter';



const FORMULES_LABELS = {
  RO: 'RO — Chambre seule',
  BB: 'BB — Petit-déjeuner inclus',
  HB: 'HB — Demi-pension',
  FB: 'FB — Pension complète',
  AI: 'AI — Tout inclus (All Inclusive)',
};

function Rooms() {
  const { user } = useAuth();
  const canEdit = ['admin', 'forfaitiste'].includes(user?.role);

  const [hotels, setHotels] = useState([]);
  const [selectedHotelId, setSelectedHotelId] = useState('');
  const [activeTab, setActiveTab] = useState('tarifs');
   const [aiAutoLoading, setAiAutoLoading] = useState(false);
  const [rooms, setRooms] = useState([]);
  const [seasons, setSeasons] = useState([]);
  const [tarifs, setTarifs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // États d'édition pour les 3 onglets
  const [editingTarifId, setEditingTarifId] = useState(null);
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [editingSeasonId, setEditingSeasonId] = useState(null);

  const initialRoomForm = {
    type_chambre: '',
    capacite_adultes: 2,
    capacite_enfants: 0,
    superficie_m2: '',
    type_lit: '',
    nombre_unites: 1,
    description: '',
  };

  const initialSeasonForm = {
    nom_saison: '',
    date_debut: '',
    date_fin: '',
  };

  const initialTarifForm = {
    chambre_id: '',
    saison_id: '',
    formule: 'BB',
    prix_achat_net: '',
    prix_public: '',
    devise: 'MGA',
    taxe_sejour: '0',
    vignette_touristique: '0',
  };

  const [roomForm, setRoomForm] = useState(initialRoomForm);
  const [seasonForm, setSeasonForm] = useState(initialSeasonForm);
  const [tarifForm, setTarifForm] = useState(initialTarifForm);

  useEffect(() => {
    const loadHotels = async () => {
      try {
        const res = await api.get('/hotels');
        setHotels(res.data);
        if (res.data.length > 0) {
          setSelectedHotelId(String(res.data.at(0).id));
        }
      } catch (err) {
        setError('Erreur lors du chargement des hôtels');
      } finally {
        setLoading(false);
      }
    };
    loadHotels();
  }, []);

  const fetchHotelData = async (hotelId) => {
    if (!hotelId) return;
    try {
      const [roomsRes, seasonsRes, tarifsRes] = await Promise.all([
        api.get(`/rooms?hotel_id=${hotelId}`),
        api.get(`/rooms/seasons?hotel_id=${hotelId}`),
        api.get(`/rooms/tarifs?hotel_id=${hotelId}`),
      ]);
      setRooms(roomsRes.data);
      setSeasons(seasonsRes.data);
      setTarifs(tarifsRes.data);
    } catch (err) {
      setError('Erreur lors du chargement des données tarifaires');
    }
  };

  const handleAutoGenerateByAI = async () => {
    if (!selectedHotelId) return;
    setAiAutoLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await api.post('/ai/auto-generate-rates', {
        hotel_id: selectedHotelId,
        devise: 'MGA',
      });
      setMessage(res.data.message);
      fetchHotelData(selectedHotelId);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la génération IA');
    } finally {
      setAiAutoLoading(false);
    }
  };

  useEffect(() => {
    if (selectedHotelId) {
      setEditingTarifId(null);
      setEditingRoomId(null);
      setEditingSeasonId(null);
      setTarifForm(initialTarifForm);
      setRoomForm(initialRoomForm);
      setSeasonForm(initialSeasonForm);
      fetchHotelData(selectedHotelId);
    }
  }, [selectedHotelId]);

  // --- CHAMBRES ---
  const startEditRoom = (r) => {
    setEditingRoomId(r.id);
    setMessage('');
    setError('');
    setRoomForm({
      type_chambre: r.type_chambre || '',
      capacite_adultes: r.capacite_adultes ?? 2,
      capacite_enfants: r.capacite_enfants ?? 0,
      superficie_m2: r.superficie_m2 ?? '',
      type_lit: r.type_lit || '',
      nombre_unites: r.nombre_unites ?? 1,
      description: r.description || '',
    });
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      if (editingRoomId) {
        await api.put(`/rooms/${editingRoomId}`, roomForm);
        setMessage('Type de chambre modifié avec succès');
      } else {
        await api.post('/rooms', { ...roomForm, hotel_id: selectedHotelId });
        setMessage('Type de chambre ajouté avec succès');
      }
      setEditingRoomId(null);
      setRoomForm(initialRoomForm);
      fetchHotelData(selectedHotelId);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de l\'enregistrement de la chambre');
    }
  };

  // --- SAISONS ---
  const startEditSeason = (s) => {
    setEditingSeasonId(s.id);
    setMessage('');
    setError('');
    setSeasonForm({
      nom_saison: s.nom_saison || '',
      date_debut: s.date_debut ? s.date_debut.slice(0, 10) : '',
      date_fin: s.date_fin ? s.date_fin.slice(0, 10) : '',
    });
  };

  const handleSaveSeason = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      if (editingSeasonId) {
        await api.put(`/rooms/seasons/${editingSeasonId}`, seasonForm);
        setMessage('Saison modifiée avec succès');
      } else {
        await api.post('/rooms/seasons', { ...seasonForm, hotel_id: selectedHotelId });
        setMessage('Saison tarifaire ajoutée');
      }
      setEditingSeasonId(null);
      setSeasonForm(initialSeasonForm);
      fetchHotelData(selectedHotelId);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de l\'enregistrement de la saison');
    }
  };

  // --- TARIFS ---
  const startEditTarif = (t) => {
    setEditingTarifId(t.id);
    setMessage('');
    setError('');
    setTarifForm({
      chambre_id: String(t.chambre_id),
      saison_id: t.saison_id ? String(t.saison_id) : '',
      formule: t.formule || 'BB',
      prix_achat_net: t.prix_achat_net ?? '',
      prix_public: t.prix_public ?? '',
      devise: t.devise || 'MGA',
      taxe_sejour: t.taxe_sejour ?? '0',
      vignette_touristique: t.vignette_touristique ?? '0',
    });
  };

  const handleSaveTarif = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      if (editingTarifId) {
        await api.put(`/rooms/tarifs/${editingTarifId}`, tarifForm);
        setMessage('Tarif modifié avec succès');
      } else {
        await api.post('/rooms/tarifs', tarifForm);
        setMessage('Tarif enregistré avec succès');
      }
      setEditingTarifId(null);
      setTarifForm(initialTarifForm);
      fetchHotelData(selectedHotelId);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de l\'enregistrement du tarif');
    }
  };

  const handleDeleteTarif = async (id) => {
    await api.delete(`/rooms/tarifs/${id}`);
    fetchHotelData(selectedHotelId);
  };

  const handleDeleteRoom = async (id) => {
    await api.delete(`/rooms/${id}`);
    fetchHotelData(selectedHotelId);
  };

  const handleDeleteSeason = async (id) => {
    await api.delete(`/rooms/seasons/${id}`);
    fetchHotelData(selectedHotelId);
  };

  if (loading) {
    return <p className="text-gray-500 p-6">Chargement...</p>;
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Chambres & Tarifs</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gérez les catégories de chambres, les saisons et les tarifs nets TO / publics.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3.5 py-2 shadow-sm min-w-[280px]">
          <Building2 size={18} className="text-blue-600 flex-shrink-0" />
          <select
            value={selectedHotelId}
            onChange={(e) => setSelectedHotelId(e.target.value)}
            className="w-full text-sm font-medium text-gray-800 bg-transparent focus:outline-none"
          >
            {hotels.map((h) => (
              <option key={h.id} value={h.id}>
                {h.nom_hotel} ({h.ville})
              </option>
            ))}
          </select>
        </div>
        {canEdit && (
            <button
              type="button"
              onClick={handleAutoGenerateByAI}
              disabled={aiAutoLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-xl shadow-sm transition disabled:opacity-50"
            >
              <span>
                {aiAutoLoading
                  ? 'Génération IA en cours...'
                  : ' Générer Chambres, Saisons & Tarifs par IA'}
              </span>
            </button>
          )}
      </div>

      {message && <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg">{message}</div>}
      {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg">{error}</div>}

      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('tarifs')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition ${
            activeTab === 'tarifs' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Coins size={16} /> Grille des Tarifs ({tarifs.length})
        </button>

        <button
          onClick={() => setActiveTab('chambres')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition ${
            activeTab === 'chambres' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <BedDouble size={16} /> Types de Chambres ({rooms.length})
        </button>

        <button
          onClick={() => setActiveTab('saisons')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition ${
            activeTab === 'saisons' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <CalendarRange size={16} /> Saisons ({seasons.length})
        </button>
      </div>

      {activeTab === 'tarifs' && (
        <div className="space-y-6">
          {canEdit && (
             <>
              <AiTarifImporter
                hotelId={selectedHotelId}
                existingRooms={rooms}
                onImported={() => {
                  setMessage('Tarifs importés par IA avec succès !');
                  fetchHotelData(selectedHotelId);
                }}
              />
            <form onSubmit={handleSaveTarif} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
             
              <h3 className="font-semibold text-gray-800 text-sm">
                {editingTarifId ? 'Modifier le tarif' : 'Ajouter un tarif'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <select value={tarifForm.chambre_id} onChange={(e) => setTarifForm({ ...tarifForm, chambre_id: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" required>
                  <option value="">-- Type de chambre --</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>{r.type_chambre}</option>
                  ))}
                </select>

                <select value={tarifForm.saison_id} onChange={(e) => setTarifForm({ ...tarifForm, saison_id: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                  <option value="">Toutes saisons / Annuel</option>
                  {seasons.map((s) => (
                    <option key={s.id} value={s.id}>{s.nom_saison}</option>
                  ))}
                </select>

                <select value={tarifForm.formule} onChange={(e) => setTarifForm({ ...tarifForm, formule: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                  {Object.entries(FORMULES_LABELS).map(([code, label]) => (
                    <option key={code} value={code}>{label}</option>
                  ))}
                </select>

                <select value={tarifForm.devise} onChange={(e) => setTarifForm({ ...tarifForm, devise: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                  <option value="MGA">MGA (Ar)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="USD">USD ($)</option>
                </select>

                <input type="number" step="0.01" placeholder="Prix Achat Net TO *" value={tarifForm.prix_achat_net} onChange={(e) => setTarifForm({ ...tarifForm, prix_achat_net: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" required />
                <input type="number" step="0.01" placeholder="Prix Public (optionnel)" value={tarifForm.prix_public} onChange={(e) => setTarifForm({ ...tarifForm, prix_public: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                <input type="number" step="0.01" placeholder="Taxe séjour / nuit" value={tarifForm.taxe_sejour} onChange={(e) => setTarifForm({ ...tarifForm, taxe_sejour: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                <input type="number" step="0.01" placeholder="Vignette touristique" value={tarifForm.vignette_touristique} onChange={(e) => setTarifForm({ ...tarifForm, vignette_touristique: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>

              <div className="flex items-center gap-2">
                <button type="submit" className="inline-flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
                  <Plus size={16} /> {editingTarifId ? 'Enregistrer la modification' : 'Ajouter le tarif'}
                </button>
                {editingTarifId && (
                  <button
                    type="button"
                    onClick={() => { setEditingTarifId(null); setTarifForm(initialTarifForm); }}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>
             </>
          )}

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 border-b">
                <tr>
                  <th className="px-4 py-3 font-medium">Chambre</th>
                  <th className="px-4 py-3 font-medium">Saison</th>
                  <th className="px-4 py-3 font-medium">Formule</th>
                  <th className="px-4 py-3 font-medium">Achat Net TO</th>
                  <th className="px-4 py-3 font-medium">Prix Public</th>
                  <th className="px-4 py-3 font-medium">Taxes + Vignette</th>
                  <th className="px-4 py-3 font-medium">Total Net / Nuit</th>
                  {canEdit && <th className="px-4 py-3 text-right font-medium">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {tarifs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                      Aucun tarif enregistré pour cet hôtel.
                    </td>
                  </tr>
                ) : (
                  tarifs.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">{t.type_chambre}</td>
                      <td className="px-4 py-3 text-gray-600">{t.nom_saison || 'Annuel'}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-semibold">{t.formule}</span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-emerald-700">{t.prix_achat_net} {t.devise}</td>
                      <td className="px-4 py-3 text-gray-600">{t.prix_public ? `${t.prix_public} ${t.devise}` : '—'}</td>
                      <td className="px-4 py-3 text-gray-500">
                        {(Number(t.taxe_sejour || 0) + Number(t.vignette_touristique || 0)).toFixed(2)} {t.devise}
                      </td>
                      <td className="px-4 py-3 font-bold text-gray-900">{Number(t.total_net_nuit).toFixed(2)} {t.devise}</td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button type="button" onClick={() => startEditTarif(t)} title="Modifier" className="text-blue-600 hover:text-blue-800 p-1">
                              <Pencil size={16} />
                            </button>
                            <button type="button" onClick={() => handleDeleteTarif(t.id)} title="Supprimer" className="text-red-500 hover:text-red-700 p-1">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {activeTab === 'chambres' && (
        <div className="space-y-6">
          {canEdit && (
            <form onSubmit={handleSaveRoom} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
              <h3 className="font-semibold text-gray-800 text-sm">
                {editingRoomId ? 'Modifier le type de chambre' : 'Nouveau type de chambre'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input type="text" placeholder="Type (ex: Bungalow Vue Mer) *" value={roomForm.type_chambre} onChange={(e) => setRoomForm({ ...roomForm, type_chambre: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" required />
                <input type="text" placeholder="Literie (ex: 1 Lit King Size)" value={roomForm.type_lit} onChange={(e) => setRoomForm({ ...roomForm, type_lit: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                <input type="number" placeholder="Superficie (m²)" value={roomForm.superficie_m2} onChange={(e) => setRoomForm({ ...roomForm, superficie_m2: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                <input type="number" min={1} placeholder="Adultes max" value={roomForm.capacite_adultes} onChange={(e) => setRoomForm({ ...roomForm, capacite_adultes: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                <input type="number" min={0} placeholder="Enfants max" value={roomForm.capacite_enfants} onChange={(e) => setRoomForm({ ...roomForm, capacite_enfants: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                <input type="number" min={1} placeholder="Nombre d'unités" value={roomForm.nombre_unites} onChange={(e) => setRoomForm({ ...roomForm, nombre_unites: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div className="flex items-center gap-2">
                <button type="submit" className="inline-flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
                  <Plus size={16} /> {editingRoomId ? 'Enregistrer la modification' : 'Ajouter la chambre'}
                </button>
                {editingRoomId && (
                  <button
                    type="button"
                    onClick={() => { setEditingRoomId(null); setRoomForm(initialRoomForm); }}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rooms.map((r) => (
              <div key={r.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between">
                    <h4 className="font-semibold text-gray-900">{r.type_chambre}</h4>
                    {canEdit && (
                      <div className="inline-flex items-center gap-2">
                        <button type="button" onClick={() => startEditRoom(r)} title="Modifier" className="text-blue-600 hover:text-blue-800">
                          <Pencil size={16} />
                        </button>
                        <button type="button" onClick={() => handleDeleteRoom(r.id)} title="Supprimer" className="text-red-500 hover:text-red-700">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Capacité : {r.capacite_adultes} adulte(s), {r.capacite_enfants} enfant(s)</p>
                  {r.type_lit && <p className="text-xs text-gray-600 mt-1">Literie : {r.type_lit}</p>}
                  {r.superficie_m2 && <p className="text-xs text-gray-600">Superficie : {r.superficie_m2} m²</p>}
                </div>
                <div className="mt-3 pt-2 border-t text-xs text-gray-400">{r.nombre_unites} unité(s) dans l'établissement</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'saisons' && (
        <div className="space-y-6">
          {canEdit && (
            <form onSubmit={handleSaveSeason} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-1 w-full">
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  {editingSeasonId ? 'Modifier la saison' : 'Nom de la saison'}
                </label>
                <input type="text" placeholder="Ex: Haute Saison" value={seasonForm.nom_saison} onChange={(e) => setSeasonForm({ ...seasonForm, nom_saison: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Date début</label>
                <input type="date" value={seasonForm.date_debut} onChange={(e) => setSeasonForm({ ...seasonForm, date_debut: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Date fin</label>
                <input type="date" value={seasonForm.date_fin} onChange={(e) => setSeasonForm({ ...seasonForm, date_fin: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" required />
              </div>
              <div className="flex items-center gap-2">
                <button type="submit" className="inline-flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
                  <Plus size={16} /> {editingSeasonId ? 'Enregistrer' : 'Ajouter'}
                </button>
                {editingSeasonId && (
                  <button
                    type="button"
                    onClick={() => { setEditingSeasonId(null); setSeasonForm(initialSeasonForm); }}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm divide-y">
            {seasons.length === 0 ? (
              <p className="p-6 text-center text-sm text-gray-400">Aucune saison définie.</p>
            ) : (
              seasons.map((s) => (
                <div key={s.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{s.nom_saison}</p>
                    <p className="text-xs text-gray-500">
                      Du {new Date(s.date_debut).toLocaleDateString('fr-FR')} au {new Date(s.date_fin).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  {canEdit && (
                    <div className="inline-flex items-center gap-2">
                      <button type="button" onClick={() => startEditSeason(s)} title="Modifier" className="text-blue-600 hover:text-blue-800">
                        <Pencil size={16} />
                      </button>
                      <button type="button" onClick={() => handleDeleteSeason(s.id)} title="Supprimer" className="text-red-500 hover:text-red-700">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Rooms;
