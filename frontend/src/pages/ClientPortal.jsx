import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Star,
  Wifi,
  Waves,
  Car,
  Utensils,
  Sparkles,
  Plane,
  Wind,
  CheckCircle2,
  XCircle,
  LogIn,
  UserPlus,
  X,
  Hotel,
  Eye,
  EyeOff,
  Clock,
  BedDouble,
  ChevronLeft,
  ChevronRight,
  Bell,
  Camera,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const FORMULE_NOMS = {
  RO: 'Chambre seule',
  BB: 'Petit-déjeuner inclus',
  HB: 'Demi-pension',
  FB: 'Pension complète',
  AI: 'Tout inclus',
};

/* ---------- Design : lagon profond + or miel ---------- */
const STYLE = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Figtree:wght@400;500;600;700&display=swap');
.hg-root{font-family:'Figtree',system-ui,sans-serif}
.hg-serif{font-family:'Fraunces',Georgia,serif;letter-spacing:-0.01em}
.hg-root :focus-visible{outline:2px solid #D9A441;outline-offset:2px}
@media (prefers-reduced-motion:reduce){.hg-root *{transition:none!important}}
`;

const C = {
  btn: 'inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0E5C5C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0A4646] disabled:opacity-60',
  ghost: 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D5DEDB] bg-white px-4 py-2.5 text-sm font-medium text-[#14262A] transition-colors hover:bg-[#EEF3F1]',
  field: 'w-full rounded-lg border border-[#C9D4D1] bg-white px-3 py-2.5 text-sm text-[#14262A] placeholder:text-[#8A9899] focus:border-[#0E5C5C] focus:outline-none',
  label: 'mb-1.5 block text-sm font-medium text-[#14262A]',
  alert: 'rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700',
};

const TONES = [
  ['#0E5C5C', '#0F2A2E'],
  ['#1F5E4B', '#10302B'],
  ['#7A5A1E', '#2A2412'],
  ['#2B5876', '#10242E'],
];

const AMENITIES = [
  ['wifi', Wifi, 'Wi-Fi'],
  ['piscine', Waves, 'Piscine'],
  ['restaurant', Utensils, 'Restaurant'],
  ['climatisation', Wind, 'Climatisation'],
  ['navette_aeroport', Plane, 'Navette aéroport'],
  ['spa_bien_etre', Sparkles, 'Spa'],
];

const NOTIF = {
  'En attente': { Icon: Clock, tone: 'bg-amber-100 text-amber-700', texte: 'Votre demande est en cours de traitement.' },
  'Confirmée': { Icon: CheckCircle2, tone: 'bg-emerald-100 text-emerald-700', texte: 'Votre réservation est confirmée.' },
  'Annulée': { Icon: XCircle, tone: 'bg-red-100 text-red-700', texte: "Votre demande n'a pas été acceptée." },
};

const price = (n, devise) => `${Number(n).toLocaleString('fr-FR')} ${devise}`;

function Modal({ label, size = 'max-w-md', children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F2A2E]/70 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={label}
    >
      <div className={`max-h-[92vh] w-full ${size} overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl`}>
        {children}
      </div>
    </div>
  );
}

function CloseButton({ onClick, light }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Fermer"
      className={`rounded-lg p-1.5 transition-colors ${light ? 'text-white/70 hover:bg-white/10 hover:text-white' : 'text-[#5B6B6E] hover:bg-[#EEF3F1]'}`}
    >
      <X size={20} />
    </button>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className={C.label}>{label}</label>
      {children}
    </div>
  );
}

// Rangée d'étoiles en lecture seule (note sur 5)
function Stars({ value = 0, size = 14 }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`Note : ${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          fill={i <= rounded ? '#D9A441' : 'none'}
          className={i <= rounded ? 'text-[#D9A441]' : 'text-[#C9D4D1]'}
        />
      ))}
    </span>
  );
}

const formatAvisDate = (d) => {
  if (!d) return null;
  const date = new Date(d);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};

function ClientPortal() {
  const { user, login, logout } = useAuth();

  const [hotels, setHotels] = useState([]);
  const [myReservations, setMyReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [detailHotel, setDetailHotel] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('register');
  const [authForm, setAuthForm] = useState({ nom: '', email: '', telephone: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [reviewForm, setReviewForm] = useState({ note: 5, commentaire: '' });
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewMessage, setReviewMessage] = useState('');
  const [bookingHotel, setBookingHotel] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    chambre_id: '',
    date_arrivee: '',
    date_depart: '',
    nombre_adultes: 2,
    nombre_enfants: 0,
    formule: 'BB',
    commentaire: '',
  });
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [seen, setSeen] = useState({});
  const [highlight, setHighlight] = useState(new Set());
  const notifRef = useRef(null);

  const fetchCatalogue = useCallback(async () => {
    try {
      const res = await api.get('/public/hotels');
      // Ne met à jour que si le catalogue a changé (évite les rechargements inutiles des images)
      setHotels((prev) => (JSON.stringify(prev) === JSON.stringify(res.data) ? prev : res.data));
    } catch (err) {
      console.error('Erreur catalogue :', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const openHotelDetails = (hotel) => {
    setPhotoIndex(0);
    setDetailHotel(hotel);
  };

  // Actualisation automatique du catalogue (photos, tarifs, nouveaux hôtels) toutes les 10 secondes
  useEffect(() => {
    fetchCatalogue();
    const tick = () => { if (document.visibilityState === 'visible') fetchCatalogue(); };
    const timer = setInterval(tick, 10000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [fetchCatalogue]);

  const fetchMyReservations = async () => {
    if (!user) return;
    try {
      const res = await api.get('/public/my-reservations');
      setMyReservations(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchMyReservations();
  }, [user]);

  /* ---------- Notifications de réservation ---------- */
  const seenKey = user ? `hg_notif_seen_${user.id}` : null;

  // Retrouve ce que le client a déjà consulté (mémorisé dans le navigateur)
  useEffect(() => {
    if (!seenKey) { setSeen({}); return; }
    try { setSeen(JSON.parse(localStorage.getItem(seenKey)) || {}); } catch { setSeen({}); }
  }, [seenKey]);

  // Actualisation automatique des réservations du client (toutes les 10 secondes)
  useEffect(() => {
    if (!user) return;
    const tick = () => { if (document.visibilityState === 'visible') fetchMyReservations(); };
    const timer = setInterval(tick, 10000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [user]);

  // Ferme le panneau au clic à l'extérieur ou avec Échap
  useEffect(() => {
    if (!notifOpen) return;
    const onClick = (e) => { if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setNotifOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onClick); document.removeEventListener('keydown', onKey); };
  }, [notifOpen]);

  // Non lu = le statut a changé depuis la dernière consultation (une demande « En attente » jamais vue n'est pas une nouveauté)
  const isUnread = (r) => (seen[r.id] ? seen[r.id] !== r.statut : r.statut !== 'En attente');
  const unreadCount = myReservations.filter(isUnread).length;

  const toggleNotif = () => {
    if (!notifOpen) {
      setHighlight(new Set(myReservations.filter(isUnread).map((r) => r.id)));
      const next = Object.fromEntries(myReservations.map((r) => [r.id, r.statut]));
      setSeen(next);
      try { localStorage.setItem(seenKey, JSON.stringify(next)); } catch { /* stockage indisponible */ }
    }
    setNotifOpen(!notifOpen);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!detailHotel || !reviewForm.commentaire.trim()) return;
    setReviewLoading(true);
    setReviewMessage('');
    try {
      const res = await api.post('/reviews', {
        hotel_id: detailHotel.id,
        note: reviewForm.note,
        commentaire: reviewForm.commentaire,
      });

      const newReview = res.data.review;
      const updatedAvis = [newReview, ...(detailHotel.avis || [])];
      const updatedAvg = Number(
        (updatedAvis.reduce((sum, r) => sum + Number(r.note), 0) / updatedAvis.length).toFixed(1)
      );

      // Mettre à jour la modale et la liste globale des hôtels
      setDetailHotel({ ...detailHotel, avis: updatedAvis, note_moyenne: updatedAvg });
      setHotels((prev) =>
        prev.map((h) =>
          h.id === detailHotel.id ? { ...h, avis: updatedAvis, note_moyenne: updatedAvg } : h
        )
      );
      setReviewForm({ note: 5, commentaire: '' });
      setReviewMessage('Merci ! Votre avis a bien été publié.');
    } catch (err) {
      alert(err.response?.data?.message || "Erreur lors de l'envoi de votre avis.");
    } finally {
      setReviewLoading(false);
    }
  };

  const filteredHotels = hotels.filter((h) => {
    const matchText =
      h.nom_hotel?.toLowerCase().includes(search.toLowerCase()) ||
      h.ville?.toLowerCase().includes(search.toLowerCase()) ||
      h.region?.toLowerCase().includes(search.toLowerCase());
    const matchType = selectedType
      ? h.type_hebergement?.toLowerCase() === selectedType.toLowerCase()
      : true;
    const matchCat = selectedCategory ? String(h.categorie) === selectedCategory : true;
    return matchText && matchType && matchCat;
  });

  const handleReserveClick = (hotel) => {
    setDetailHotel(null);
    setBookingError('');
    setBookingSuccess('');
    setBookingHotel(hotel);
    const firstRoom = hotel.chambres?.at(0);
    setBookingForm({
      chambre_id: firstRoom?.id ? String(firstRoom.id) : '',
      date_arrivee: '',
      date_depart: '',
      nombre_adultes: 2,
      nombre_enfants: 0,
      formule: firstRoom?.formule || 'BB',
      commentaire: '',
    });

    if (!user) {
      setAuthMode('register');
      setShowAuthModal(true);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    try {
      let res;
      if (authMode === 'register') {
        const formData = new FormData();
        formData.append('nom', authForm.nom);
        formData.append('email', authForm.email);
        formData.append('telephone', authForm.telephone || '');
        formData.append('password', authForm.password);
        if (avatarFile) {
          formData.append('photo', avatarFile);
        }

        res = await api.post('/public/register', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        res = await api.post('/auth/login', {
          email: authForm.email,
          password: authForm.password,
        });
      }

      login(res.data.user, res.data.token);

      setAvatarFile(null);
      setShowAuthModal(false);
      // La fenêtre de réservation de l'hôtel choisi (bookingHotel) s'ouvre toute seule une fois connecté
    } catch (err) {
      setAuthError(err.response?.data?.message || 'Erreur lors de l’authentification');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setBookingError('');
    setSubmitting(true);
    try {
      const selectedRoom = bookingHotel.chambres?.find(
        (c) => String(c.id) === String(bookingForm.chambre_id)
      );
      const res = await api.post('/public/reservations', {
        ...bookingForm,
        hotel_id: bookingHotel.id,
        montant_estime: selectedRoom?.prix_public || null,
        devise: selectedRoom?.devise || bookingHotel.devise_principale || 'MGA',
      });
      setBookingSuccess(res.data.message);
      fetchMyReservations();
    } catch (err) {
      setBookingError(err.response?.data?.message || 'Erreur lors de la réservation');
    } finally {
      setSubmitting(false);
    }
  };

  const openAuth = (mode) => { setAuthMode(mode); setShowAuthModal(true); };
  const setAuth = (k) => (e) => setAuthForm({ ...authForm, [k]: e.target.value });
  const setBooking = (k) => (e) => setBookingForm({ ...bookingForm, [k]: e.target.value });

  return (
    <div translate="no" className="hg-root min-h-screen bg-[#F4F7F6] text-[#14262A]">
      <style>{STYLE}</style>

      {/* ---------- En-tête ---------- */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0F2A2E] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/logo .png"
              alt="Honey Group"
              className="h-11 w-11 shrink-0 rounded-full"
            />
            <span className="hidden h-6 w-px bg-white/20 sm:block" aria-hidden="true" />
            <span className="hidden text-sm text-white/70 sm:block">Portail voyageurs</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <>
                <div className="flex items-center gap-2.5">
                  {user.photo ? (
                    <img
                      src={`http://localhost:5000${user.photo}`}
                      alt={user.nom}
                      className="h-8 w-8 shrink-0 rounded-full border border-[#D9A441] object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D9A441] text-xs font-bold text-[#0F2A2E]">
                      {user.nom?.charAt(0)?.toUpperCase()}
                    </div>
                  )}
                  <span className="hidden text-sm text-white/70 sm:inline">
                    Bienvenue, <strong className="font-semibold text-white">{user.nom}</strong>
                  </span>
                </div>
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={toggleNotif}
                    aria-label={`Notifications${unreadCount ? `, ${unreadCount} non lue(s)` : ''}`}
                    aria-expanded={notifOpen}
                    className="relative rounded-lg p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <Bell size={20} />
                    {unreadCount > 0 && !notifOpen && (
                      <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#D9A441] px-1 text-[11px] font-bold text-[#0F2A2E]">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="fixed inset-x-3 top-[4.5rem] z-50 overflow-hidden rounded-2xl border border-[#D5DEDB] bg-white text-[#14262A] shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
                      <div className="flex items-center justify-between border-b border-[#E3EAE8] px-4 py-3">
                        <h3 className="hg-serif text-base font-semibold">Notifications</h3>
                        <span className="text-xs text-[#5B6B6E]">
                          {myReservations.length} demande{myReservations.length > 1 ? 's' : ''}
                        </span>
                      </div>

                      <div className="max-h-96 overflow-y-auto">
                        {myReservations.length === 0 ? (
                          <p className="px-4 py-8 text-center text-sm text-[#5B6B6E]">
                            Aucune notification pour le moment. L'état de vos demandes de réservation apparaîtra ici.
                          </p>
                        ) : (
                          <ul className="divide-y divide-[#E3EAE8]">
                            {myReservations.map((r) => {
                              const n = NOTIF[r.statut] || NOTIF['En attente'];
                              const NIcon = n.Icon;
                              return (
                                <li key={r.id} className={`flex gap-3 px-4 py-3.5 ${highlight.has(r.id) ? 'bg-[#FBF3E1]' : ''}`}>
                                  <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${n.tone}`}>
                                    <NIcon size={17} />
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <p className="flex items-center gap-2 text-sm font-semibold">
                                      <span className="truncate">{r.nom_hotel} ({r.ville})</span>
                                      {highlight.has(r.id) && (
                                        <span className="shrink-0 rounded-full bg-[#D9A441] px-2 py-0.5 text-[11px] font-semibold text-[#0F2A2E]">Nouveau</span>
                                      )}
                                      <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${n.tone}`}>{r.statut}</span>
                                    </p>
                                    <p className="text-sm text-[#4A5B5E]">{n.texte}</p>
                                    <p className="mt-0.5 text-xs text-[#8A9899]">
                                      {r.type_chambre || 'Chambre'}, du {new Date(r.date_arrivee).toLocaleDateString('fr-FR')} au {new Date(r.date_depart).toLocaleDateString('fr-FR')}
                                    </p>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                {['admin', 'forfaitiste'].includes(user.role) && (
                  <Link to="/dashboard" className="rounded-lg bg-[#D9A441] px-3.5 py-2 text-sm font-semibold text-[#0F2A2E] transition-colors hover:bg-[#E5B55A]">
                    Accès Dashboard
                  </Link>
                )}
                <button onClick={logout} className="rounded-lg border border-white/25 px-3.5 py-2 text-sm text-white transition-colors hover:bg-white/10">
                  Déconnexion
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="hidden text-sm text-white/60 underline-offset-4 hover:text-white hover:underline md:inline">
                  Espace Pro
                </Link>
                <button onClick={() => openAuth('login')} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-white/90 transition-colors hover:bg-white/10">
                  <LogIn size={16} /> Se connecter
                </button>
                <button onClick={() => openAuth('register')} className="inline-flex items-center gap-1.5 rounded-lg bg-[#D9A441] px-3.5 py-2 text-sm font-semibold text-[#0F2A2E] transition-colors hover:bg-[#E5B55A]">
                  <UserPlus size={16} /> S'inscrire
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-[#0F2A2E] text-white">
        <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full text-[#0E5C5C]/40" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
          <path fill="currentColor" d="M0 70c120-40 240-40 360 0s240 40 360 0 240-40 360 0 240 40 360 0v50H0z" />
        </svg>
        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-14 sm:px-6 sm:pb-28 sm:pt-20">
          <h1 className="hg-serif max-w-3xl text-4xl font-semibold leading-[1.1] sm:text-5xl">
            Trouvez votre hébergement à Madagascar
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75">
            Consultez librement les tarifs publics, les catégories de chambres et les équipements de nos établissements partenaires. Un compte est nécessaire uniquement pour réserver.
          </p>
        </div>
      </section>

      {/* ---------- Recherche ---------- */}
      <div className="relative z-10 mx-auto -mt-10 max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#D5DEDB] bg-white p-3 shadow-lg sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A9899]" />
            <input
              type="text"
              aria-label="Rechercher un hôtel, une ville ou une région"
              placeholder="Ville, région ou nom d'hôtel"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${C.field} pl-10`}
            />
          </div>
          <select aria-label="Type d'hébergement" value={selectedType} onChange={(e) => setSelectedType(e.target.value)} className={`${C.field} sm:col-span-3`}>
            <option value="">Tous les types</option>
            <option value="Hotel">Hôtel</option>
            <option value="Lodge">Lodge</option>
            <option value="Ecolodge">Écolodge</option>
            <option value="Resort">Resort</option>
            <option value="Bungalow">Bungalow</option>
          </select>
          <select aria-label="Catégorie" value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className={`${C.field} sm:col-span-3`}>
            <option value="">Toutes les catégories</option>
            <option value="5">5 étoiles</option>
            <option value="4">4 étoiles</option>
            <option value="3">3 étoiles</option>
            <option value="2">2 étoiles</option>
          </select>
        </div>
      </div>

      <main className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6">
        <h2 className="hg-serif text-2xl font-semibold">
          {filteredHotels.length} établissement{filteredHotels.length > 1 ? 's' : ''} disponible{filteredHotels.length > 1 ? 's' : ''}
        </h2>

        {loading ? (
          <p className="py-10 text-center text-[#5B6B6E]">Chargement du catalogue...</p>
        ) : filteredHotels.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#C9D4D1] bg-white py-12 text-center text-sm text-[#5B6B6E]">
            Aucun établissement ne correspond à votre recherche. Modifiez les filtres pour élargir les résultats.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredHotels.map((hotel) => {
              const [from, to] = TONES[(Number(hotel.id) || 0) % TONES.length];
              return (
                <article key={hotel.id} className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#D5DEDB] bg-white transition-shadow hover:shadow-lg">
                  <div>
                    <div
                      className="relative flex h-44 flex-col justify-between overflow-hidden p-4"
                      style={{ background: `linear-gradient(145deg, ${from}, ${to})` }}
                    >
                      {hotel.photo_principale && (
                        <>
                          <img
                            src={`http://localhost:5000${hotel.photo_principale}`}
                            alt={hotel.nom_hotel}
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/20" />
                        </>
                      )}

                      <div className="relative z-10 flex items-center justify-between">
                        <span className="rounded-md bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#0F2A2E]">
                          {hotel.type_hebergement}
                        </span>
                        {hotel.promotions?.length > 0 && (
                          <span className="rounded-md bg-[#D9A441] px-2.5 py-0.5 text-xs font-bold text-[#0F2A2E] shadow-sm">
                            Promo -{Number(hotel.promotions.at(0).remise_pourcent)} %
                          </span>
                        )}
                        {hotel.categorie && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#D9A441] px-2.5 py-1 text-xs font-semibold text-[#0F2A2E]">
                            {hotel.categorie} <Star size={12} fill="currentColor" />
                          </span>
                        )}
                      </div>

                      <div className="relative z-10 text-white">
                        <h3 className="hg-serif text-xl font-semibold leading-snug">{hotel.nom_hotel}</h3>
                        <p className="mt-1 flex items-center gap-1 text-sm text-white/75">
                          <MapPin size={14} /> {hotel.ville}{hotel.region ? `, ${hotel.region}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 p-5">
                      <p className="line-clamp-3 text-sm leading-relaxed text-[#4A5B5E]">
                        {hotel.description || 'Établissement partenaire sélectionné par Honey Group.'}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {AMENITIES.filter(([key]) => hotel[key]).map(([key, Icon, name]) => (
                          <span key={key} className="inline-flex items-center gap-1.5 rounded-md bg-[#EEF3F1] px-2 py-1 text-xs text-[#2A3F43]">
                            <Icon size={13} className="text-[#0E5C5C]" /> {name}
                          </span>
                        ))}
                      </div>
                      {hotel.chambres?.length > 0 && (
                        <p className="flex items-center gap-1.5 pt-1 text-sm font-medium text-[#0E5C5C]">
                          <BedDouble size={15} /> {hotel.chambres.length} offre(s) de chambre disponible(s)
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[#E3EAE8] bg-[#F9FBFA] px-5 py-4">
                    <div>
                      <p className="text-xs text-[#5B6B6E]">Tarif public dès</p>
                      <p className="text-base font-bold text-[#0E5C5C]">
                        {hotel.prix_public_min ? price(hotel.prix_public_min, hotel.devise_principale || 'MGA') : 'Sur demande'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setDetailHotel(hotel)} className={`${C.ghost} !px-3 !py-2`}>
                        <Eye size={15} /> Détails
                      </button>
                      <button onClick={() => handleReserveClick(hotel)} className={`${C.btn} !py-2`}>
                        Réserver
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* ---------- Détails de l'hôtel ---------- */}
      {detailHotel && (
        <Modal label={detailHotel.nom_hotel} size="max-w-2xl">
          {/* 1. En-tête : type, étoiles, nom et adresse de l'établissement */}
          <div className="flex items-start justify-between bg-[#0F2A2E] p-6 text-white">
            <div>
              <p className="text-sm text-[#D9A441]">
                {detailHotel.type_hebergement}
                {detailHotel.categorie ? `, ${detailHotel.categorie} étoiles` : ''}
              </p>
              <h3 className="hg-serif mt-1 text-2xl font-semibold">{detailHotel.nom_hotel}</h3>
              <p className="mt-1.5 flex items-center gap-1 text-sm text-white/70">
                <MapPin size={14} /> {detailHotel.adresse || detailHotel.ville}
                {detailHotel.region ? ` (${detailHotel.region})` : ''}
              </p>
            </div>
            <CloseButton light onClick={() => setDetailHotel(null)} />
          </div>

          {/* 2. Galerie photos */}
          {detailHotel.photos?.length > 0 && (() => {
            const total = detailHotel.photos.length;
            const currentPhoto = detailHotel.photos[photoIndex] || detailHotel.photos[0];
            const prevPhoto = () => setPhotoIndex((prev) => (prev - 1 + total) % total);
            const nextPhoto = () => setPhotoIndex((prev) => (prev + 1) % total);

            return (
              <div className="px-6 pt-6">
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="hg-serif text-lg font-semibold">Galerie photos</h4>
                  <span className="text-xs font-semibold text-[#0E5C5C]">
                    {photoIndex + 1} / {total}
                  </span>
                </div>

                <div className="relative h-64 w-full overflow-hidden rounded-xl border border-[#D5DEDB] bg-[#0F2A2E] sm:h-72">
                  <img
                    src={`http://localhost:5000${currentPhoto.url_photo}`}
                    alt={currentPhoto.legende || detailHotel.nom_hotel}
                    className="h-full w-full object-cover transition-all duration-300"
                  />

                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 via-black/30 to-transparent px-4 py-3">
                    <span className="truncate text-xs font-medium text-white sm:text-sm">
                      {currentPhoto.legende || detailHotel.nom_hotel}
                    </span>

                    {total > 1 && (
                      <div className="flex items-center gap-1.5">
                        {detailHotel.photos.map((_, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setPhotoIndex(i)}
                            aria-label={`Voir la photo ${i + 1}`}
                            className={`h-2 rounded-full transition-all ${
                              i === photoIndex ? 'w-5 bg-[#D9A441]' : 'w-2 bg-white/55 hover:bg-white'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {total > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={prevPhoto}
                        aria-label="Photo précédente"
                        className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/80"
                      >
                        <ChevronLeft size={20} />
                      </button>
                      <button
                        type="button"
                        onClick={nextPhoto}
                        aria-label="Photo suivante"
                        className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/80"
                      >
                        <ChevronRight size={20} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })()}

          <div className="space-y-7 p-6">
            {/* 3. Offres spéciales */}
            {detailHotel.promotions?.length > 0 && (
              <div>
                <h4 className="hg-serif mb-3 text-lg font-semibold">Offres spéciales</h4>
                <div className="space-y-2">
                  {detailHotel.promotions.map((pr) => (
                    <div
                      key={pr.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D9A441]/50 bg-[#FBF3E1] px-4 py-3 text-sm text-[#0F2A2E]"
                    >
                      <div>
                        <p className="font-bold">
                          {pr.titre} (-{Number(pr.remise_pourcent)} %)
                        </p>
                        {pr.description && <p className="mt-0.5 text-[#4A5B5E]">{pr.description}</p>}
                      </div>
                      {pr.code_promo && (
                        <span className="rounded-md bg-[#0F2A2E] px-2.5 py-1 font-mono text-xs font-semibold text-[#D9A441]">
                          Code : {pr.code_promo}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Disponibilités */}
            {detailHotel.disponibilites?.length > 0 && (
              <div>
                <h4 className="hg-serif mb-3 text-lg font-semibold">Disponibilités</h4>
                <div className="space-y-2">
                  {detailHotel.disponibilites.map((d) => {
                    const room = detailHotel.chambres?.find((c) => c.id === d.chambre_id);
                    const isStop = d.statut === 'Stop-Sale';
                    return (
                      <div
                        key={d.id}
                        className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl px-4 py-2.5 text-sm font-medium ${
                          isStop
                            ? 'border border-red-200 bg-red-50 text-red-700'
                            : d.statut === 'Stock limité'
                            ? 'border border-amber-200 bg-amber-50 text-amber-800'
                            : 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        <span>
                          <strong>{room?.type_chambre || 'Chambre'}</strong>, du{' '}
                          {new Date(d.date_debut).toLocaleDateString('fr-FR')} au{' '}
                          {new Date(d.date_fin).toLocaleDateString('fr-FR')}
                        </span>
                        <span className="font-bold">
                          {isStop ? 'Complet (Stop-Sale)' : `${d.statut} (${d.chambres_allouees} ch.)`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5. Présentation */}
            <div>
              <h4 className="hg-serif mb-2 text-lg font-semibold">Présentation</h4>
              <p className="text-sm leading-relaxed text-[#4A5B5E]">
                {detailHotel.description || 'Aucune description renseignée.'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-xl bg-[#EEF3F1] p-4 text-sm sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <Clock size={18} className="text-[#0E5C5C]" />
                <div>
                  <p className="text-[#5B6B6E]">Arrivée / départ</p>
                  <p className="font-semibold">
                    {detailHotel.heure_checkin?.slice(0, 5) || '14:00'} /{' '}
                    {detailHotel.heure_checkout?.slice(0, 5) || '11:00'}
                  </p>
                </div>
              </div>
              {detailHotel.distance_aeroport_km && (
                <div className="flex items-center gap-3">
                  <Plane size={18} className="text-[#0E5C5C]" />
                  <div>
                    <p className="text-[#5B6B6E]">Aéroport</p>
                    <p className="font-semibold">
                      {detailHotel.distance_aeroport_km} km ({detailHotel.duree_trajet_aeroport_min || '?'} min)
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* 6. Chambres et tarifs */}
            <div>
              <h4 className="hg-serif mb-3 text-lg font-semibold">Chambres et tarifs publics</h4>
              {detailHotel.chambres?.length > 0 ? (
                <div className="space-y-2.5">
                  {detailHotel.chambres.map((c, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-[#D5DEDB] p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-semibold">{c.type_chambre}</p>
                        <p className="text-sm text-[#5B6B6E]">
                          {c.capacite_adultes} adulte(s), {c.capacite_enfants} enfant(s),{' '}
                          {FORMULE_NOMS[c.formule] || c.formule}
                          {c.nom_saison ? `, ${c.nom_saison}` : ''}
                        </p>
                      </div>
                      <p className="font-bold text-[#0E5C5C]">
                        {c.prix_public ? `${price(c.prix_public, c.devise)} / nuit` : 'Sur demande'}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm italic text-[#5B6B6E]">Tarifs sur demande auprès de nos forfaitistes.</p>
              )}
            </div>

            {/* 7. Activités et excursions */}
            {detailHotel.activites?.length > 0 && (
              <div>
                <h4 className="hg-serif mb-3 text-lg font-semibold">Activités et excursions proposées</h4>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {detailHotel.activites.map((act) => (
                    <div key={act.id} className="rounded-xl border border-[#D5DEDB] bg-[#F9FBFA] p-3.5 text-sm">
                      <div className="flex items-start justify-between gap-2 font-semibold text-[#0F2A2E]">
                        <span>{act.nom_activite}</span>
                        <span className="shrink-0 text-[#0E5C5C]">
                          {Number(act.tarif) > 0 ? `${Number(act.tarif).toLocaleString('fr-FR')} ${act.devise}` : 'Inclus'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#5B6B6E]">
                        {act.categorie} {act.duree ? `• ${act.duree}` : ''}
                      </p>
                      {act.description && <p className="mt-1.5 text-[#4A5B5E]">{act.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ---------- Avis des voyageurs ---------- */}
            <div className="space-y-5 border-t border-[#E3EAE8] pt-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h4 className="hg-serif text-lg font-semibold">Avis des voyageurs</h4>
                  <p className="text-sm text-[#5B6B6E]">
                    {detailHotel.avis?.length || 0} avis publié{(detailHotel.avis?.length || 0) > 1 ? 's' : ''}
                  </p>
                </div>
                {detailHotel.note_moyenne && (
                  <div className="flex items-center gap-3 rounded-xl bg-[#FBF3E1] px-4 py-2.5">
                    <span className="hg-serif text-3xl font-semibold leading-none text-[#0F2A2E]">
                      {detailHotel.note_moyenne}
                    </span>
                    <div>
                      <Stars value={detailHotel.note_moyenne} size={15} />
                      <p className="mt-0.5 text-xs text-[#5B6B6E]">sur 5</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Formulaire d'ajout (si connecté) ou invitation à se connecter */}
              {user ? (
                <form onSubmit={handleReviewSubmit} className="space-y-3 rounded-xl border border-[#D5DEDB] bg-[#F9FBFA] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0F2A2E]">
                      Donnez votre avis en tant que {user.nom}
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setReviewForm({ ...reviewForm, note: starVal })}
                          aria-label={`${starVal} étoile${starVal > 1 ? 's' : ''}`}
                          aria-pressed={starVal === reviewForm.note}
                          className="rounded p-0.5 transition-transform hover:scale-110"
                        >
                          <Star
                            size={20}
                            fill={starVal <= reviewForm.note ? '#D9A441' : 'none'}
                            className={starVal <= reviewForm.note ? 'text-[#D9A441]' : 'text-[#C9D4D1]'}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    required
                    value={reviewForm.commentaire}
                    onChange={(e) => setReviewForm({ ...reviewForm, commentaire: e.target.value })}
                    placeholder="Partagez votre expérience sur cet établissement..."
                    aria-label="Votre commentaire"
                    className={C.field}
                  />

                  <div className="flex items-center justify-between gap-3">
                    {reviewMessage ? (
                      <span className="text-sm font-medium text-emerald-700">{reviewMessage}</span>
                    ) : (
                      <span />
                    )}
                    <button type="submit" disabled={reviewLoading} className={`${C.btn} !px-4 !py-2`}>
                      {reviewLoading ? 'Publication...' : 'Publier mon avis'}
                    </button>
                  </div>
                </form>
              ) : (
                <p className="rounded-xl border border-[#D5DEDB] bg-[#F9FBFA] px-4 py-3.5 text-sm text-[#4A5B5E]">
                  <button
                    type="button"
                    onClick={() => {
                      setDetailHotel(null);
                      setAuthMode('login');
                      setShowAuthModal(true);
                    }}
                    className="font-semibold text-[#0E5C5C] underline underline-offset-4"
                  >
                    Connectez-vous
                  </button>{' '}
                  pour laisser une note et un commentaire sur cet établissement.
                </p>
              )}

              {/* Fil de commentaires : chaque avis, avec la réponse de l'établissement en sous-commentaire */}
              {detailHotel.avis?.length > 0 ? (
                <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                  {detailHotel.avis.map((rev) => {
                    const date = formatAvisDate(rev.created_at);
                    return (
                      <article key={rev.id} className="rounded-xl border border-[#E3EAE8] bg-white p-4">
                        {/* Commentaire du client */}
                        <div className="flex gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF3F1] text-sm font-semibold text-[#0E5C5C]">
                            {rev.auteur_nom?.charAt(0)?.toUpperCase() || '?'}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                              <p className="text-sm font-semibold text-[#0F2A2E]">{rev.auteur_nom}</p>
                              <Stars value={rev.note} size={14} />
                            </div>
                            {date && <p className="text-xs text-[#8A9899]">{date}</p>}
                            <p className="mt-2 text-sm leading-relaxed text-[#4A5B5E]">{rev.commentaire}</p>

                            {/* Sous-commentaire : réponse de l'établissement */}
                            {rev.reponse_admin && (
                              <div className="mt-3 flex gap-2.5 border-l-2 border-[#CFE0DC] pl-3.5">
                                <img
                                  src="/logo .png"
                                  alt="Honey Group"
                                  className="mt-0.5 h-8 w-8 shrink-0 rounded-full ring-1 ring-[#D5DEDB]"
                                />
                                <div className="min-w-0 flex-1 rounded-xl rounded-tl-sm bg-[#F4F7F6] px-3.5 py-2.5">
                                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#0F2A2E]">
                                    Honey Group
                                    <span className="rounded-full bg-[#0E5C5C] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                                      Établissement
                                    </span>
                                  </p>
                                  <p className="mt-1 text-sm leading-relaxed text-[#2A3F43]">{rev.reponse_admin}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-[#C9D4D1] px-4 py-6 text-center text-sm text-[#5B6B6E]">
                  Aucun avis publié pour le moment. Soyez le premier à partager votre expérience.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-[#E3EAE8] pt-4">
              <button onClick={() => setDetailHotel(null)} className={C.ghost}>
                Fermer
              </button>
              <button onClick={() => handleReserveClick(detailHotel)} className={C.btn}>
                Réserver cet établissement
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ---------- Connexion / inscription ---------- */}
      {showAuthModal && (
        <Modal label={authMode === 'register' ? 'Créer un compte client' : 'Connexion client'}>
          <div className="space-y-4 p-6">
            <div className="flex items-start justify-between">
              <h3 className="hg-serif text-2xl font-semibold">
                {authMode === 'register' ? 'Créer un compte client' : 'Connexion client'}
              </h3>
              <CloseButton onClick={() => setShowAuthModal(false)} />
            </div>
            <p className="text-sm text-[#5B6B6E]">
              Inscrivez-vous ou connectez-vous pour enregistrer votre demande de réservation.
            </p>
            {authError && <div className={C.alert}>{authError}</div>}
            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {authMode === 'register' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-[#2A3F43]">
                      Photo de profil (facultatif)
                    </label>
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-dashed border-[#D5DEDB] bg-[#F4F7F6] px-3.5 py-2.5 text-xs text-[#2A3F43] hover:border-[#0E5C5C]">
                      <Camera size={16} className="shrink-0 text-[#0E5C5C]" />
                      <span className="truncate">
                        {avatarFile ? avatarFile.name : 'Choisir une image (JPG, PNG)...'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <Field label="Nom complet">
                    <input type="text" value={authForm.nom} onChange={setAuth('nom')} className={C.field} required />
                  </Field>
                  <Field label="Téléphone">
                    <input type="text" value={authForm.telephone} onChange={setAuth('telephone')} className={C.field} required />
                  </Field>
                </>
              )}
              <Field label="Email">
                <input type="email" value={authForm.email} onChange={setAuth('email')} className={C.field} required />
              </Field>
              <Field label="Mot de passe (6 caractères minimum)">
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={authForm.password}
                    onChange={setAuth('password')}
                    className={`${C.field} pr-11`}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#5B6B6E] transition-colors hover:text-[#14262A]"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </Field>
              <button type="submit" disabled={submitting} className={`${C.btn} w-full`}>
                {submitting ? 'Chargement...' : authMode === 'register' ? 'Créer mon compte et continuer' : 'Se connecter'}
              </button>
            </form>
            <p className="text-center text-sm text-[#5B6B6E]">
              {authMode === 'register' ? 'Déjà inscrit ?' : 'Pas encore de compte ?'}{' '}
              <button
                type="button"
                onClick={() => setAuthMode(authMode === 'register' ? 'login' : 'register')}
                className="font-semibold text-[#0E5C5C] underline-offset-4 hover:underline"
              >
                {authMode === 'register' ? 'Se connecter' : "S'inscrire"}
              </button>
            </p>
          </div>
        </Modal>
      )}

      {/* ---------- Réservation ---------- */}
      {bookingHotel && user && !showAuthModal && (
        <Modal label={`Réserver ${bookingHotel.nom_hotel}`} size="max-w-lg">
          <div className="flex items-start justify-between border-b border-[#E3EAE8] p-6">
            <div>
              <h3 className="hg-serif text-2xl font-semibold">Réserver : {bookingHotel.nom_hotel}</h3>
              <p className="mt-0.5 text-sm text-[#5B6B6E]">{bookingHotel.ville}</p>
            </div>
            <CloseButton onClick={() => setBookingHotel(null)} />
          </div>

          <div className="p-6">
            {bookingSuccess ? (
              <div className="space-y-3 py-4 text-center">
                <CheckCircle2 size={44} className="mx-auto text-emerald-600" />
                <p className="font-semibold">{bookingSuccess}</p>
                <p className="text-sm text-[#5B6B6E]">Un forfaitiste Honey Group va traiter votre demande rapidement.</p>
                <button onClick={() => setBookingHotel(null)} className={`${C.btn} mt-2`}>Fermer</button>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="space-y-4">
                {bookingError && <div className={C.alert}>{bookingError}</div>}
                {bookingHotel.chambres?.length > 0 && (
                  <Field label="Type de chambre">
                    <select value={bookingForm.chambre_id} onChange={setBooking('chambre_id')} className={C.field}>
                      {bookingHotel.chambres.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.type_chambre}, {c.prix_public ? `${c.prix_public} ${c.devise}` : 'Sur demande'} ({c.formule || 'BB'})
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Date d'arrivée">
                    <input type="date" value={bookingForm.date_arrivee} onChange={setBooking('date_arrivee')} className={C.field} required />
                  </Field>
                  <Field label="Date de départ">
                    <input type="date" value={bookingForm.date_depart} onChange={setBooking('date_depart')} className={C.field} required />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Adultes">
                    <input type="number" min={1} value={bookingForm.nombre_adultes} onChange={setBooking('nombre_adultes')} className={C.field} />
                  </Field>
                  <Field label="Enfants">
                    <input type="number" min={0} value={bookingForm.nombre_enfants} onChange={setBooking('nombre_enfants')} className={C.field} />
                  </Field>
                </div>
                <Field label="Demande particulière ou remarque">
                  <textarea rows={3} placeholder="Transfert aéroport, régime alimentaire, demande spéciale..." value={bookingForm.commentaire} onChange={setBooking('commentaire')} className={C.field} />
                </Field>
                <button type="submit" disabled={submitting} className={`${C.btn} w-full`}>
                  {submitting ? 'Envoi...' : 'Confirmer ma demande de réservation'}
                </button>
              </form>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

export default ClientPortal;