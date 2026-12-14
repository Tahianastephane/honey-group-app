import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  BedDouble,
  CalendarCheck2,
  Users,
  Tag,
  Star,
  Plus,
  Sparkles,
  ExternalLink,
  History,
  ArrowUpRight,
  MapPin,
  Clock,
  Check,
  X,
  Mail,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const ACTION_COLORS = {
  INSERT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  UPDATE: 'bg-amber-50 text-amber-800 border-amber-200',
  DELETE: 'bg-red-50 text-red-700 border-red-200',
};

const ACTION_LABELS = {
  INSERT: 'Ajout',
  UPDATE: 'Modification',
  DELETE: 'Suppression',
};

const STATUT_RESERVATION = {
  en_attente: { label: 'En attente', style: 'bg-amber-50 text-amber-800 border-amber-200' },
  confirmee: { label: 'Confirmée', style: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  annulee: { label: 'Annulée / Refusée', style: 'bg-red-50 text-red-700 border-red-200' },
};

const normStatut = (s = '') =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '_');

function KpiCard({ label, value, hint, hintClass = 'text-slate-500', Icon, tint }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <span className={`rounded-lg p-2 ${tint}`}>
          <Icon size={18} />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
      <p className={`mt-1 text-xs font-medium ${hintClass}`}>{hint}</p>
    </div>
  );
}

function Panel({ title, Icon, iconClass, action, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Icon size={16} className={iconClass} /> {title}
        </h2>
        {action}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function PanelLink({ to, children }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-0.5 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-700 hover:underline"
    >
      {children} <ArrowUpRight size={13} />
    </Link>
  );
}

function Empty({ Icon, text }) {
  return (
    <div className="py-8 text-center">
      <Icon size={28} className="mx-auto text-slate-300" />
      <p className="mt-2 text-sm text-slate-500">{text}</p>
    </div>
  );
}
function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifMessage, setNotifMessage] = useState('');
  const [processingId, setProcessingId] = useState(null);

  const fetchStats = () => {
    api
      .get('/dashboard/stats')
      .then((res) => setData(res.data))
      .catch((err) => console.error('Erreur dashboard :', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStats();
  }, []);

  // Accepter ou Refuser une réservation + Envoi automatique de l'e-mail et facture
  const handleDecision = async (id, statut) => {
    const motif_refus =
      statut === 'annulee' ? window.prompt('Motif du refus (optionnel) :') : null;
    if (statut === 'annulee' && motif_refus === null) return;

    setProcessingId(id);
    setNotifMessage('');
    try {
      const res = await api.patch(`/reservations/${id}/status`, { statut, motif_refus });
      setNotifMessage(res.data.message || 'Décision enregistrée et client notifié par e-mail.');
      fetchStats();
    } catch (err) {
      alert(err.response?.data?.message || 'Erreur lors de la mise à jour de la réservation');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Chargement des indicateurs du tableau de bord">
        <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const maxRegion = Math.max(...(data?.byRegion?.map((r) => r.count) || [1]), 1);
  const maxCategory = Math.max(...(data?.byCategory?.map((c) => Number(c.count)) || [1]), 1);
  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return (
    <div className="space-y-6">
      {/* En-tête de bienvenue */}
      <div className="flex flex-col justify-between gap-5 rounded-2xl bg-gradient-to-r from-[#0F2A2E] via-[#133A3E] to-[#0E5C5C] p-6 text-white shadow-sm lg:flex-row lg:items-start">
        <div className="min-w-0">
          <span className="mb-3 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#F4D078]">
            Pôle Tourisme • Référentiel Hôtelier Centralisé
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">
            Bonjour, {user?.nom || 'Administrateur'}
          </h1>
          <p className="mt-1 text-sm capitalize text-white/60">{today}</p>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80">
            Vue d’ensemble des établissements partenaires, tarifs saisonniers, réservations et activités récentes.
          </p>
        </div>

        {/* Raccourcis rapides */}
        <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:flex-nowrap">
          <Link
            to="/hotels"
            className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-transparent bg-[#D9A441] px-4 text-sm font-semibold text-[#0F2A2E] transition-colors hover:bg-[#E5B55A]"
          >
            <Plus size={16} /> Nouvel hôtel
          </Link>
          <Link
            to="/hotels"
            className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-transparent bg-white/10 px-4 text-sm font-medium text-white transition-colors hover:bg-white/20"
          >
            <Sparkles size={15} className="text-[#F4D078]" /> Recherche IA
          </Link>
          <a
            href="/catalogue"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/25 px-4 text-sm font-medium text-white transition-colors hover:bg-white/10"
          >
            Portail client <ExternalLink size={14} />
          </a>
        </div>
      </div>

      {/* Les 6 indicateurs principaux */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          label="Hôtels partenaires"
          value={kpis.hotels ?? 0}
          hint="Établissements actifs"
          hintClass="text-emerald-600"
          Icon={Building2}
          tint="bg-teal-50 text-[#0E5C5C]"
        />
        <KpiCard
          label="Types de chambres"
          value={kpis.chambres ?? 0}
          hint="Grilles saisonnières liées"
          Icon={BedDouble}
          tint="bg-blue-50 text-blue-600"
        />
        <KpiCard
          label="Réservations"
          value={kpis.reservations_total ?? 0}
          hint={`${kpis.reservations_attente ?? 0} en attente • ${kpis.reservations_confirmees ?? 0} confirmée(s)`}
          hintClass="text-amber-700"
          Icon={CalendarCheck2}
          tint="bg-amber-50 text-amber-600"
        />
        <KpiCard
          label="Clients inscrits"
          value={kpis.clients ?? 0}
          hint="Comptes portail voyageurs"
          Icon={Users}
          tint="bg-indigo-50 text-indigo-600"
        />
        <KpiCard
          label="Promotions actives"
          value={kpis.promotions_actives ?? 0}
          hint="Offres en cours de validité"
          Icon={Tag}
          tint="bg-orange-50 text-orange-600"
        />
        <KpiCard
          label="Satisfaction clients"
          value={kpis.note_moyenne ? `${kpis.note_moyenne} / 5` : '—'}
          hint={`${kpis.avis_total ?? 0} avis approuvé(s)`}
          Icon={Star}
          tint="bg-yellow-50 text-yellow-600"
        />
      </div>

      {/* Section analytique : répartition régionale et standing */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel
          title="Répartition des hôtels par région"
          Icon={MapPin}
          iconClass="text-[#0E5C5C]"
          action={<PanelLink to="/hotels">Voir tout</PanelLink>}
        >
          {!data?.byRegion?.length ? (
            <Empty Icon={MapPin} text="Aucune donnée régionale disponible." />
          ) : (
            <div className="space-y-4">
              {data.byRegion.map((item, idx) => (
                <div key={idx}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{item.region}</span>
                    <span className="font-semibold text-slate-900">{item.count} hôtel(s)</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0E5C5C]"
                      style={{ width: `${Math.round((item.count / maxRegion) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Répartition par standing (étoiles)"
          Icon={Star}
          iconClass="text-[#D9A441]"
          action={<span className="text-xs text-slate-400">Classement officiel</span>}
        >
          <div className="space-y-4">
            {[5, 4, 3, 2, 1].map((stars) => {
              const found = data?.byCategory?.find((c) => Number(c.categorie) === stars);
              const count = found ? found.count : 0;
              return (
                <div key={stars}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      {stars}
                      <Star size={14} className="text-[#D9A441]" fill="currentColor" />
                      <span className="text-slate-500">{stars > 1 ? 'étoiles' : 'étoile'}</span>
                    </span>
                    <span className="font-semibold text-slate-900">{count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#D9A441]"
                      style={{ width: `${Math.round((Number(count) / maxCategory) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>
      {/* Section inférieure : dernières réservations et journal des modifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel
          title="Dernières demandes de réservation"
          Icon={Clock}
          iconClass="text-amber-600"
          action={<PanelLink to="/reservations">Gérer</PanelLink>}
        >
          {notifMessage && (
            <div className="mb-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-medium text-emerald-800">
              <Mail size={15} className="shrink-0" />
              <span>{notifMessage}</span>
            </div>
          )}

          {!data?.recentReservations?.length ? (
            <Empty Icon={CalendarCheck2} text="Aucune réservation enregistrée." />
          ) : (
            <div className="-my-1 divide-y divide-slate-100">
              {data.recentReservations.map((r) => {
                const statutNorm = normStatut(r.statut);
                const st = STATUT_RESERVATION[statutNorm] || STATUT_RESERVATION.en_attente;
                return (
                  <div key={r.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
                        {r.client_nom?.charAt(0)?.toUpperCase() || '?'}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{r.client_nom}</p>
                        <p className="truncate text-xs text-slate-500">
                          {r.nom_hotel || 'Hôtel'} • {new Date(r.date_arrivee).toLocaleDateString('fr-FR')} →{' '}
                          {new Date(r.date_depart).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {statutNorm === 'en_attente' && user?.role === 'admin' ? (
                        <>
                          <button
                            onClick={() => handleDecision(r.id, 'confirmee')}
                            disabled={processingId === r.id}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            title="Accepter et envoyer la facture par e-mail"
                          >
                            <Check size={13} /> Accepter
                          </button>
                          <button
                            onClick={() => handleDecision(r.id, 'annulee')}
                            disabled={processingId === r.id}
                            className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
                            title="Refuser et notifier le client"
                          >
                            <X size={13} /> Refuser
                          </button>
                        </>
                      ) : (
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.style}`}>
                          {st.label}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel
          title="Journal récent des modifications"
          Icon={History}
          iconClass="text-blue-600"
          action={<PanelLink to="/historique">Historique complet</PanelLink>}
        >
          {!data?.recentLogs?.length ? (
            <Empty Icon={History} text="Aucune modification récente tracée." />
          ) : (
            <div className="-my-1 divide-y divide-slate-100">
              {data.recentLogs.map((log) => (
                <div key={log.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{log.details || log.table_modifiee}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Par {log.utilisateur_nom} • {new Date(log.created_at).toLocaleString('fr-FR')}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      ACTION_COLORS[log.action_effectuee] || 'border-slate-200 bg-slate-100 text-slate-700'
                    }`}
                  >
                    {ACTION_LABELS[log.action_effectuee] || log.action_effectuee}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

export default Dashboard;
