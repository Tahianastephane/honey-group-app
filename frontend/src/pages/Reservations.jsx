import { useState, useEffect, useCallback, useRef } from 'react';
import {
  CalendarCheck, CheckCircle2, XCircle, Clock, Phone, Mail, Users, Search, RefreshCw, X
} from 'lucide-react';
import api from '../services/api';


const POLL_MS = 10000; // actualisation automatique toutes les 10 secondes

const BADGES = {
  'En attente': { cls: 'bg-amber-50 text-amber-700 ring-amber-200', Icon: Clock },
  'Confirmée': { cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', Icon: CheckCircle2 },
  'Annulée': { cls: 'bg-red-50 text-red-700 ring-red-200', Icon: XCircle },
};

const TABS = [
  { key: 'ALL', label: 'Toutes' },
  { key: 'En attente', label: 'En attente' },
  { key: 'Confirmée', label: 'Confirmées' },
  { key: 'Annulée', label: 'Annulées' },
];

const fmtDate = (d) => new Date(d).toLocaleDateString('fr-FR');
const nuits = (a, b) => {
  const n = Math.round((new Date(b) - new Date(a)) / 86400000);
  return n > 0 ? n : null;
};

function Reservations() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [connectionLost, setConnectionLost] = useState(false);
  const [newIds, setNewIds] = useState(new Set());
  const [notice, setNotice] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  

  const knownIds = useRef(new Set());
  const firstLoad = useRef(true);

  const fetchReservations = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await api.get('/public/admin/reservations');
      const data = res.data;

      // Détecte les réservations arrivées depuis la dernière actualisation
      if (!firstLoad.current) {
        const fresh = data.filter((r) => !knownIds.current.has(r.id)).map((r) => r.id);
        if (fresh.length > 0) {
          setNewIds((prev) => new Set([...prev, ...fresh]));
          setNotice(
            fresh.length === 1
              ? 'Nouvelle demande de réservation reçue.'
              : `${fresh.length} nouvelles demandes de réservation reçues.`
          );
          setTimeout(() => {
            setNewIds((prev) => {
              const next = new Set(prev);
              fresh.forEach((id) => next.delete(id));
              return next;
            });
          }, 20000);
        }
      }

      knownIds.current = new Set(data.map((r) => r.id));
      firstLoad.current = false;
      setReservations(data);
      setLastUpdate(new Date());
      setConnectionLost(false);
    } catch (err) {
      if (firstLoad.current) {
        setError('Erreur lors du chargement des réservations');
        firstLoad.current = false;
      }
      setConnectionLost(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Chargement initial + actualisation automatique (en pause quand l'onglet est masqué)
  useEffect(() => {
    fetchReservations();
    const tick = () => {
      if (document.visibilityState === 'visible') fetchReservations();
    };
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [fetchReservations]);

  // Masque la notification de nouvelle réservation après 8 secondes
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 8000);
    return () => clearTimeout(t);
  }, [notice]);

  const handleUpdateStatus = async (id, statut) => {
    setMessage('');
    setError('');
    setUpdatingId(id);
    try {
      await api.put(`/public/admin/reservations/${id}`, { statut });
      setMessage(`Réservation marquée comme « ${statut} »`);
      fetchReservations();
        } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la mise à jour du statut');
    }
 finally {
      setUpdatingId(null);
    }
  };

  const filteredReservations = reservations.filter((r) => {
    const matchStatus = statusFilter === 'ALL' ? true : r.statut === statusFilter;
    const matchText =
      r.client_nom?.toLowerCase().includes(search.toLowerCase()) ||
      r.nom_hotel?.toLowerCase().includes(search.toLowerCase()) ||
      r.client_email?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchText;
  });

  const countByStatus = (st) =>
    st === 'ALL' ? reservations.length : reservations.filter((r) => r.statut === st).length;

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-96 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Réservations clients</h1>
          <p className="mt-1 text-sm text-slate-500">
            Traitez et validez les demandes de séjour envoyées depuis le portail client.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500" role="status">
            <span className="relative flex h-2.5 w-2.5">
              {!connectionLost && (
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 motion-safe:animate-ping" />
              )}
              <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${connectionLost ? 'bg-red-500' : 'bg-emerald-500'}`} />
            </span>
            {connectionLost
              ? 'Connexion perdue, nouvelle tentative...'
              : `Actualisation automatique${lastUpdate ? `, mis à jour à ${lastUpdate.toLocaleTimeString('fr-FR')}` : ''}`}
          </div>
          <button
            type="button"
            onClick={fetchReservations}
            disabled={refreshing}
            aria-label="Actualiser maintenant"
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Notifications */}
      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Fermer la notification">
            <X size={16} />
          </button>
        </div>
      )}
      {message && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}
      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {/* Filtres */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const active = statusFilter === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setStatusFilter(t.key)}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {t.label}
                <span className={`rounded-md px-1.5 py-0.5 text-xs ${active ? 'bg-white/20' : 'bg-slate-100 text-slate-600'}`}>
                  {countByStatus(t.key)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:max-w-sm">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            aria-label="Rechercher une réservation"
            placeholder="Rechercher par client, email ou hôtel"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>
      </div>

      {/* Tableau */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Client</th>
              <th className="px-4 py-3 font-medium">Hôtel et chambre</th>
              <th className="px-4 py-3 font-medium">Dates et voyageurs</th>
              <th className="px-4 py-3 font-medium">Tarif et formule</th>
              <th className="px-4 py-3 font-medium">Remarque</th>
              <th className="px-4 py-3 font-medium">Statut</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredReservations.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-14 text-center">
                  <CalendarCheck size={32} className="mx-auto text-slate-300" />
                  <p className="mt-3 font-medium text-slate-700">Aucune réservation trouvée</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Les nouvelles demandes du portail client apparaîtront ici automatiquement.
                  </p>
                </td>
              </tr>
            ) : (
              filteredReservations.map((r) => {
                const badge = BADGES[r.statut] || BADGES['En attente'];
                const BadgeIcon = badge.Icon;
                const n = nuits(r.date_arrivee, r.date_depart);
                const isNew = newIds.has(r.id);
                const busy = updatingId === r.id;
                return (
                  <tr key={r.id} className={`align-top transition-colors ${isNew ? 'bg-blue-50/70' : 'hover:bg-slate-50'}`}>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-900">{r.client_nom}</p>
                        {isNew && (
                          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white">Nouveau</span>
                        )}
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><Mail size={12} /> {r.client_email}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500"><Phone size={12} /> {r.client_telephone}</p>
                    </td>

                    <td className="px-4 py-4">
                      <p className="font-medium text-slate-900">{r.nom_hotel}</p>
                      <p className="text-xs text-slate-500">{r.ville}</p>
                      <p className="mt-1 text-xs font-medium text-blue-600">{r.type_chambre || 'Chambre standard'}</p>
                    </td>

                    <td className="space-y-1 px-4 py-4 text-xs text-slate-700">
                      <p className="font-medium">
                        Du {fmtDate(r.date_arrivee)} au {fmtDate(r.date_depart)}
                        {n && <span className="font-normal text-slate-500"> ({n} nuit{n > 1 ? 's' : ''})</span>}
                      </p>
                      <p className="flex items-center gap-1.5 text-slate-500">
                        <Users size={12} /> {r.nombre_adultes} adulte(s), {r.nombre_enfants} enfant(s)
                      </p>
                    </td>

                    <td className="px-4 py-4 text-xs">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">{r.formule}</span>
                      <p className="mt-1.5 font-bold text-slate-900">
                        {r.montant_estime
                          ? `${Number(r.montant_estime).toLocaleString('fr-FR')} ${r.devise} / nuit`
                          : 'Sur devis'}
                      </p>
                    </td>

                    <td className="max-w-[200px] px-4 py-4 text-xs text-slate-600">
                      {r.commentaire || <span className="italic text-slate-400">Aucune</span>}
                    </td>

                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${badge.cls}`}>
                        <BadgeIcon size={12} /> {r.statut}
                      </span>
                    </td>

                   <td className="px-4 py-4 text-right">
                        {r.statut === 'En attente' ? (
                            <div className="inline-flex items-center gap-1.5">
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleUpdateStatus(r.id, 'Confirmée')}
                                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                            >
                                Confirmer
                            </button>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleUpdateStatus(r.id, 'Annulée')}
                                className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                            >
                                Annuler
                            </button>
                            </div>
                        ) : (
                            <span className="text-xs italic text-gray-400">Traitée</span>
                        )}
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

export default Reservations;