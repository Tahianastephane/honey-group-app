import { useState } from 'react';
import { Sparkles, Search, RotateCcw, Loader2 } from 'lucide-react';
import api from '../../services/api';

function AiHotelSearch({ onResults, onReset }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeFilters, setActiveFilters] = useState(null);
  const [error, setError] = useState('');

  const handleAiSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setError('');
    setLoading(true);
    try {
      const res = await api.post('/ai/search', { query });
      setActiveFilters(res.data.filters);
      onResults(res.data.hotels);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la recherche IA');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setQuery('');
    setActiveFilters(null);
    setError('');
    onReset();
  };

  return (
    <div className="bg-gradient-to-r from-slate-900 to-blue-950 p-4 rounded-xl text-white shadow-sm space-y-3">
      <div className="flex items-center gap-2 text-xs font-medium text-blue-300">
        <Sparkles size={15} />
        <span>Recherche intelligente IA (langage naturel)</span>
      </div>

      <form onSubmit={handleAiSearch} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex : Lodge 4 étoiles avec piscine et spa à Ranohira ou Nosy Be..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white/10 border border-white/20 rounded-lg text-white placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:bg-white/15"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition disabled:opacity-50"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          <span>{loading ? 'Analyse IA...' : 'Rechercher'}</span>
        </button>

        {activeFilters && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-sm rounded-lg transition"
          >
            <RotateCcw size={15} />
            <span>Réinitialiser</span>
          </button>
        )}
      </form>

      {error && <p className="text-xs text-red-300">{error}</p>}

      {activeFilters && (
        <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
          <span className="text-slate-300">Critères extraits :</span>
          {Object.entries(activeFilters)
            .filter(([, val]) => val !== null && val !== false && val !== '')
            .map(([key, val]) => (
              <span
                key={key}
                className="px-2.5 py-0.5 rounded-full bg-blue-500/30 border border-blue-400/40 text-blue-100"
              >
                {key} : {val === true ? 'Oui' : val}
              </span>
            ))}
        </div>
      )}
    </div>
  );
}

export default AiHotelSearch;
