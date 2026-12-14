import { useState, useEffect } from 'react';
import { UserCheck, Mail, Phone, Search, Trash2, Calendar } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const AVATAR_TONES = [
  'bg-blue-100 text-blue-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-violet-100 text-violet-700',
  'bg-rose-100 text-rose-700',
  'bg-cyan-100 text-cyan-700',
];
const avatarTone = (nom = '') => AVATAR_TONES[(nom.charCodeAt(0) || 0) % AVATAR_TONES.length];

function Clients() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const fetchClients = async (silent = false) => {
    try {
      const res = await api.get('/auth/users');
      setClients((res.data || []).filter((u) => u.role === 'client'));
    } catch (err) {
      console.error('Erreur chargement clients :', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients(false);

    const interval = setInterval(() => fetchClients(true), 4000);
    const onFocus = () => fetchClients(true);
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const handleDeleteClient = async (id, nom) => {
    if (!window.confirm(`Supprimer le compte client de ${nom} ?`)) return;
    try {
      await api.delete(`/auth/users/${id}`);
      setMessage(`Compte de ${nom} supprimé.`);
      fetchClients(true);
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = clients.filter(
    (c) =>
      c.nom?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase()) ||
      c.telephone?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-80 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-900">Clients inscrits</h1>
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-sm font-semibold text-blue-700 ring-1 ring-inset ring-blue-200">
              {clients.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Liste des voyageurs inscrits depuis le portail public pour effectuer des réservations.
          </p>
        </div>
      </div>

      {message && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700" role="status">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage('')} aria-label="Fermer le message" className="text-emerald-700/70 hover:text-emerald-800">
            ×
          </button>
        </div>
      )}

      {/* Recherche */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            aria-label="Rechercher un client"
            placeholder="Rechercher par nom, email ou téléphone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>
        <p className="text-sm text-slate-500">
          {filtered.length} résultat{filtered.length > 1 ? 's' : ''}
        </p>
      </div>

      {/* Tableau */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Client</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Téléphone</th>
              <th className="px-4 py-3 font-medium">Date d'inscription</th>
              {isAdmin && <th className="px-4 py-3 text-right font-medium">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 5 : 4} className="px-4 py-14 text-center">
                  <UserCheck size={32} className="mx-auto text-slate-300" />
                  <p className="mt-3 font-medium text-slate-700">Aucun client trouvé</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {search
                      ? 'Modifiez votre recherche pour élargir les résultats.'
                      : 'Les voyageurs qui créent un compte sur le portail apparaîtront ici.'}
                  </p>
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-slate-50">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      {c.photo ? (
                        <img
                          src={`http://localhost:5000${c.photo}`}
                          alt={c.nom}
                          className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
                        />
                      ) : (
                        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${avatarTone(c.nom)}`}>
                          {c.nom?.charAt(0)?.toUpperCase()}
                        </div>
                      )}
                      <span className="font-medium text-slate-900">{c.nom}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail size={14} className="text-slate-400" /> {c.email}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone size={14} className="text-slate-400" /> {c.telephone || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={14} className="text-slate-400" />
                      {c.created_at ? new Date(c.created_at).toLocaleDateString('fr-FR') : '—'}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteClient(c.id, c.nom)}
                        title="Supprimer le client"
                        aria-label={`Supprimer le client ${c.nom}`}
                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Clients;
