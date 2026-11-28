import { useState, useEffect } from 'react';
import { Star, Trash2, Eye, EyeOff, Building2, MessageSquare, Sparkles, Loader2, Copy, X } from 'lucide-react';
import api from '../services/api';

// Rangée d'étoiles en lecture seule (note sur 5)
function Stars({ value = 0, size = 14 }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`Note : ${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          fill={i <= rounded ? 'currentColor' : 'none'}
          className={i <= rounded ? 'text-amber-500' : 'text-slate-300'}
        />
      ))}
    </span>
  );
}

function Stat({ label, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [selectedHotelId, setSelectedHotelId] = useState('');
  const [loading, setLoading] = useState(true);
  const [aiSummary, setAiSummary] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [replies, setReplies] = useState({});
  const [replyingId, setReplyingId] = useState(null);

  const fetchAll = async (silent = false) => {
    try {
      const [revRes, hotRes] = await Promise.all([
        api.get(selectedHotelId ? `/reviews?hotel_id=${selectedHotelId}` : '/reviews'),
        api.get('/hotels'),
      ]);
      setReviews(revRes.data);
      setHotels(hotRes.data);
    } catch (err) {
      console.error('Erreur chargement avis :', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleAnalyzeReviews = async () => {
    setAnalyzing(true);
    setAiSummary('');
    try {
      const res = await api.post('/ai/analyze-reviews', {
        hotel_id: selectedHotelId || null,
      });
      setAiSummary(res.data.summary);
    } catch (err) {
      alert(err.response?.data?.message || "Erreur lors de l'analyse IA");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSuggestReply = async (review) => {
    setReplyingId(review.id);
    try {
      const res = await api.post('/ai/reply-review', review);
      setReplies((prev) => ({ ...prev, [review.id]: res.data.reply }));
    } finally {
      setReplyingId(null);
    }
  };

  useEffect(() => {
    fetchAll(false);
    const interval = setInterval(() => {
      fetchAll(true);
    }, 4000);
    const onFocus = () => fetchAll(true);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [selectedHotelId]);

  const handleToggle = async (id) => {
    await api.put(`/reviews/${id}/toggle`);
    fetchAll();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cet avis client ?')) return;
    await api.delete(`/reviews/${id}`);
    fetchAll();
  };

  const handlePublishReply = async (reviewId) => {
    const text = replies[reviewId];
    if (!text || !text.trim()) return;
    try {
      await api.put(`/reviews/${reviewId}/reply`, { reponse_admin: text });
      setReplies((prev) => {
        const copy = { ...prev };
        delete copy[reviewId];
        return copy;
      });
      fetchAll(true);
    } catch (err) {
      alert("Erreur lors de la publication de la réponse");
    }
  };

  const avgNote =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + Number(r.note), 0) / reviews.length).toFixed(1)
      : '—';

  const publishedCount = reviews.filter((r) => r.is_approved).length;
  const hiddenCount = reviews.length - publishedCount;

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-900">Avis clients</h1>
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-sm font-semibold text-blue-700 ring-1 ring-inset ring-blue-200">
              {reviews.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Modérez les avis des voyageurs et répondez-leur au nom de l'établissement.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm sm:min-w-[260px]">
            <Building2 size={17} className="shrink-0 text-blue-600" />
            <select
              aria-label="Filtrer par établissement"
              value={selectedHotelId}
              onChange={(e) => setSelectedHotelId(e.target.value)}
              className="w-full bg-transparent text-sm font-medium text-slate-800 focus:outline-none"
            >
              <option value="">Tous les établissements</option>
              {hotels.map((h) => (
                <option key={h.id} value={h.id}>{h.nom_hotel} ({h.ville})</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleAnalyzeReviews}
            disabled={analyzing || reviews.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 disabled:opacity-50"
          >
            {analyzing ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            <span>{analyzing ? 'Analyse...' : 'Synthèse IA des avis'}</span>
          </button>
        </div>
      </div>

      {/* Indicateurs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Note moyenne globale">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-semibold text-slate-900">{avgNote}</span>
            <span className="text-sm text-slate-500">/ 5</span>
            {avgNote !== '—' && <Stars value={avgNote} size={15} />}
          </div>
        </Stat>
        <Stat label="Avis au total">
          <span className="text-2xl font-semibold text-slate-900">{reviews.length}</span>
        </Stat>
        <Stat label="Publiés sur le portail">
          <span className="text-2xl font-semibold text-emerald-600">{publishedCount}</span>
        </Stat>
        <Stat label="Masqués">
          <span className="text-2xl font-semibold text-amber-600">{hiddenCount}</span>
        </Stat>
      </div>

      {/* Synthèse IA */}
      {(analyzing || aiSummary) && (
        <section className="rounded-xl border border-violet-200 bg-violet-50/60 p-5" aria-live="polite">
          <div className="flex items-start justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-violet-900">
              <Sparkles size={16} /> Synthèse IA des avis
            </h2>
            {aiSummary && (
              <button
                type="button"
                onClick={() => setAiSummary('')}
                aria-label="Fermer la synthèse"
                className="rounded p-1 text-violet-600 transition-colors hover:bg-violet-100"
              >
                <X size={16} />
              </button>
            )}
          </div>
          {analyzing ? (
            <p className="mt-3 text-sm text-violet-700">Analyse des avis en cours...</p>
          ) : (
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">{aiSummary}</p>
          )}
        </section>
      )}

      {/* Liste des avis */}
      {reviews.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <MessageSquare size={32} className="mx-auto text-slate-300" />
          <p className="mt-3 font-medium text-slate-700">Aucun avis client enregistré pour le moment</p>
          <p className="mt-1 text-sm text-slate-500">Les avis déposés depuis le portail apparaîtront ici automatiquement.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
          {reviews.map((r) => (
            <article
              key={r.id}
              className={`flex flex-col rounded-xl border shadow-sm ${
                r.is_approved ? 'border-slate-200 bg-white' : 'border-amber-200 bg-amber-50/40'
              }`}
            >
              <div className="space-y-4 p-5">
                {/* Auteur et note */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
                      {r.auteur_nom?.charAt(0)?.toUpperCase() || '?'}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">{r.auteur_nom}</p>
                      <p className="truncate text-xs font-medium text-blue-600">{r.nom_hotel} ({r.ville})</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Stars value={r.note} />
                    <span className="text-xs font-semibold text-slate-500">{r.note} / 5</span>
                  </div>
                </div>

                {!r.is_approved && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    <EyeOff size={12} /> Masqué sur le portail
                  </span>
                )}

                {/* Commentaire */}
                <p className="text-sm leading-relaxed text-slate-700">« {r.commentaire} »</p>

                {/* Réponse déjà publiée, en sous-commentaire */}
                {r.reponse_admin && (
                  <div className="flex gap-2.5 border-l-2 border-blue-200 pl-3.5">
                    <img
                        src="/logo .png"
                        alt="Honey Group"
                        className="mt-0.5 h-8 w-8 shrink-0 rounded-full ring-1 ring-[#D5DEDB]"
                        />
                    <div className="min-w-0 flex-1 rounded-xl rounded-tl-sm bg-slate-50 px-3.5 py-2.5">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                        Honey Group
                        <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                          Réponse publiée
                        </span>
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-700">{r.reponse_admin}</p>
                    </div>
                  </div>
                )}

                {/* Rédaction / suggestion IA */}
                <div>
                  <button
                    type="button"
                    onClick={() => handleSuggestReply(r)}
                    disabled={replyingId === r.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-3 py-1.5 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-50 disabled:opacity-60"
                  >
                    {replyingId === r.id ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                    <span>
                      {replyingId === r.id
                        ? 'Rédaction IA...'
                        : r.reponse_admin
                        ? 'Modifier la réponse avec IA'
                        : 'Suggérer une réponse IA'}
                    </span>
                  </button>

                  {replies[r.id] !== undefined && (
                    <div className="mt-3 space-y-2.5 rounded-xl border border-violet-200 bg-violet-50/60 p-3.5">
                      <label htmlFor={`reply-${r.id}`} className="block text-xs font-semibold text-violet-900">
                        Réponse proposée par l'IA (modifiable avant publication)
                      </label>
                      <textarea
                        id={`reply-${r.id}`}
                        rows={3}
                        value={replies[r.id]}
                        onChange={(e) => setReplies({ ...replies, [r.id]: e.target.value })}
                        className="w-full rounded-lg border border-violet-200 bg-white p-2.5 text-sm text-slate-800 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => navigator.clipboard.writeText(replies[r.id])}
                          title="Copier la réponse"
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-violet-700 transition-colors hover:bg-violet-100"
                        >
                          <Copy size={14} /> Copier
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setReplies((prev) => {
                                const copy = { ...prev };
                                delete copy[r.id];
                                return copy;
                              })
                            }
                            className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-white"
                          >
                            Annuler
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePublishReply(r.id)}
                            disabled={!replies[r.id]?.trim()}
                            className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                          >
                            Publier la réponse
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Pied de carte : date et modération */}
              <div className="mt-auto flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                <span>
                  {new Date(r.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggle(r.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    {r.is_approved ? <><EyeOff size={13} /> Masquer</> : <><Eye size={13} /> Publier</>}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    title="Supprimer l'avis"
                    aria-label="Supprimer l'avis"
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default Reviews;