import { useState, useEffect } from 'react';
import { History, Filter, RefreshCw, Trash2, User } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const ACTION_BADGES = {
  INSERT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  UPDATE: 'bg-amber-50 text-amber-800 border-amber-200',
  DELETE: 'bg-red-50 text-red-700 border-red-200',
};

function Historique() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [filterAction, setFilterAction] = useState('');
  const [filterTable, setFilterTable] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterAction) params.append('action', filterAction);
      if (filterTable) params.append('table', filterTable);
      const res = await api.get(`/historique?${params.toString()}`);
      setLogs(res.data);
    } catch (err) {
      console.error('Erreur chargement historique :', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [filterAction, filterTable]);

  const handleClear = async () => {
    if (!window.confirm('Voulez-vous vraiment vider tout l’historique des modifications ?')) return;
    await api.delete('/historique');
    fetchLogs();
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Historique des Modifications</h1>
          <p className="text-sm text-gray-500">
            Journal d’audit et de traçabilité des créations, mises à jour et suppressions de données.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchLogs}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={15} /> Actualiser
          </button>

          {user?.role === 'admin' && logs.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 hover:bg-red-100"
            >
              <Trash2 size={15} /> Vider le journal
            </button>
          )}
        </div>
      </div>

      {/* Barre de filtres */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600">
          <Filter size={14} /> Filtrer par :
        </span>

        <select
          value={filterAction}
          onChange={(e) => setFilterAction(e.target.value)}
          className="text-sm border rounded-lg px-3 py-1.5"
        >
          <option value="">Toutes les actions</option>
          <option value="INSERT">INSERT (Création)</option>
          <option value="UPDATE">UPDATE (Modification)</option>
          <option value="DELETE">DELETE (Suppression)</option>
        </select>

        <select
          value={filterTable}
          onChange={(e) => setFilterTable(e.target.value)}
          className="text-sm border rounded-lg px-3 py-1.5"
        >
          <option value="">Toutes les tables</option>
          <option value="hotels">hotels</option>
          <option value="chambres">chambres</option>
          <option value="tarifs_chambres">tarifs_chambres</option>
          <option value="disponibilites">disponibilites</option>
          <option value="promotions">promotions</option>
          <option value="activites_touristiques">activites_touristiques</option>
          <option value="users">users</option>
        </select>
      </div>

      {/* Tableau des logs */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
            <tr>
              <th className="px-4 py-3 font-medium">Date & Heure</th>
              <th className="px-4 py-3 font-medium">Utilisateur</th>
              <th className="px-4 py-3 font-medium">Table</th>
              <th className="px-4 py-3 font-medium">Action</th>
              <th className="px-4 py-3 font-medium">Détails de l’opération</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  Chargement du journal...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-gray-400">
                  <History size={28} className="mx-auto mb-2 opacity-50" />
                  Aucune opération enregistrée dans l’historique pour le moment.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString('fr-FR')}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    <span className="inline-flex items-center gap-1.5">
                      <User size={14} className="text-gray-400" />
                      {log.utilisateur_nom}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-blue-700">{log.table_modifiee}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                        ACTION_BADGES[log.action_effectuee] || 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {log.action_effectuee}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{log.details || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Historique;
