const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { logAction } = require('../utils/logger');



// ====================== PUBLIC : CATALOGUE HÔTELS, PHOTOS, AVIS & TARIFS PUBLICS ======================
const getPublicHotels = async (req, res) => {
  try {
    const hotelsResult = await pool.query(`
      SELECT 
        h.id, h.nom_hotel, h.type_hebergement, h.categorie, h.ville, h.region,
        h.adresse, h.telephone, h.email, h.site_web, h.description,
        h.wifi, h.piscine, h.parking, h.climatisation,
        h.restaurant, h.navette_aeroport, h.spa_bien_etre,
        h.distance_aeroport_km, h.duree_trajet_aeroport_min,
        h.heure_checkin, h.heure_checkout, h.devise_principale,
        (
          SELECT url_photo
          FROM hotel_photos hp
          WHERE hp.hotel_id = h.id
          ORDER BY hp.est_principale DESC, hp.id ASC
          LIMIT 1
        ) AS photo_principale
      FROM hotels h
      WHERE h.is_active = true
      ORDER BY h.categorie DESC NULLS LAST, h.nom_hotel ASC
    `);

    const roomsResult = await pool.query(`
      SELECT 
        c.id, c.hotel_id, c.type_chambre, c.capacite_adultes, c.capacite_enfants,
        c.superficie_m2, c.type_lit, c.description AS chambre_description,
        tc.id AS tarif_id, tc.formule, tc.prix_public, tc.devise,
        s.nom_saison, s.date_debut AS saison_debut, s.date_fin AS saison_fin
      FROM chambres c
      LEFT JOIN tarifs_chambres tc ON tc.chambre_id = c.id
      LEFT JOIN saisons s ON s.id = tc.saison_id
      WHERE c.is_active = true
      ORDER BY tc.prix_public ASC NULLS LAST
    `);

    const photosResult = await pool.query(`
      SELECT id, hotel_id, url_photo, legende, est_principale
      FROM hotel_photos
      ORDER BY est_principale DESC, id ASC
    `);

        const reviewsResult = await pool.query(`
      SELECT id, hotel_id, auteur_nom, note, commentaire, reponse_admin, created_at
      FROM avis_clients
      WHERE is_approved = true
      ORDER BY created_at DESC
    `);

    const dispoResult = await pool.query(`
          SELECT id, hotel_id, chambre_id, date_debut, date_fin, chambres_allouees, statut
          FROM disponibilites
          WHERE date_fin >= CURRENT_DATE
          ORDER BY date_debut ASC
        `);

            const promosResult = await pool.query(`
      SELECT id, hotel_id, titre, description, remise_pourcent, code_promo, date_debut, date_fin
      FROM promotions
      WHERE is_active = true AND date_fin >= CURRENT_DATE
      ORDER BY remise_pourcent DESC
    `);

     const activitesResult = await pool.query(`
      SELECT id, hotel_id, nom_activite, categorie, duree, tarif, devise, description
      FROM activites_touristiques
      ORDER BY id ASC
    `)


    const fullCatalogue = hotelsResult.rows.map((hotel) => {
      const hotelRooms = roomsResult.rows.filter((r) => r.hotel_id === hotel.id);
      const validPrices = hotelRooms
        .map((r) => Number(r.prix_public))
        .filter((p) => !Number.isNaN(p) && p > 0);

      const hotelReviews = reviewsResult.rows.filter((rev) => rev.hotel_id === hotel.id);
      const avgRating =
        hotelReviews.length > 0
          ? Number(
              (hotelReviews.reduce((acc, r) => acc + Number(r.note), 0) / hotelReviews.length).toFixed(1)
            )
          : null;

                return {
        ...hotel,
        prix_public_min: validPrices.length > 0 ? Math.min(...validPrices) : null,
        chambres: hotelRooms,
        photos: photosResult.rows.filter((p) => p.hotel_id === hotel.id),
        avis: hotelReviews,
        note_moyenne: avgRating,
        disponibilites: dispoResult.rows.filter((d) => d.hotel_id === hotel.id),
        promotions: promosResult.rows.filter((pr) => pr.hotel_id === hotel.id),
        activites: activitesResult.rows.filter((a) => a.hotel_id === hotel.id),
      };

    });

    res.json(fullCatalogue);
  } catch (error) {
    console.error('Erreur getPublicHotels :', error);
    res.status(500).json({ message: 'Erreur lors du chargement du catalogue' });
  }
};
    


// ====================== PUBLIC : INSCRIPTION CLIENT ======================
const registerClient = async (req, res) => {
  const { nom, email, password, telephone } = req.body;

  try {
    if (!nom || !email || !password) {
      return res.status(400).json({ message: 'Nom, email et mot de passe obligatoires.' });
    }

    const photoPath = req.file ? `/uploads/${req.file.filename}` : null;
    const hash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (nom, email, password, role, telephone, photo, is_active)
       VALUES ($1, $2, $3, 'client', $4, $5, true)
       RETURNING id, nom, email, role, telephone, photo`,
      [nom.trim(), email.trim().toLowerCase(), hash, telephone || null, photoPath]
    );

    const client = result.rows.at(0);

    const token = jwt.sign(
      { id: client.id, email: client.email, role: client.role, nom: client.nom },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    await logAction(
      req,
      'users',
      'INSERT',
      `Inscription nouveau client "${req.body.nom || ''}" (${req.body.email})`
    );

    res.status(201).json({
      message: 'Compte client créé avec succès',
      token,
      user: client,
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ message: 'Cet email est déjà utilisé. Veuillez vous connecter.' });
    }
    console.error('Erreur registerClient :', error);
    res.status(500).json({ message: 'Erreur lors de la création du compte client' });
  }
};


// ====================== CLIENT CONNECTÉ : CRÉER UNE RÉSERVATION ======================
const createPublicReservation = async (req, res) => {
  const {
    hotel_id,
    chambre_id,
    date_arrivee,
    date_depart,
    nombre_adultes,
    nombre_enfants,
    formule,
    montant_estime,
    devise,
    commentaire,
  } = req.body;

  try {
    if (!hotel_id || !date_arrivee || !date_depart) {
      return res.status(400).json({ message: 'Hôtel et dates du séjour obligatoires.' });
    }

    if (new Date(date_depart) <= new Date(date_arrivee)) {
      return res.status(400).json({ message: 'La date de départ doit être après la date d\'arrivée.' });
    }
        if (chambre_id) {
      const stopSaleCheck = await pool.query(
        `SELECT date_debut, date_fin FROM disponibilites
         WHERE chambre_id = $1 AND statut = 'Stop-Sale'
           AND date_debut <= $3 AND date_fin >= $2
         LIMIT 1`,
        [parseInt(chambre_id, 10), date_arrivee, date_depart]
      );

      if (stopSaleCheck.rows.length > 0) {
        const p = stopSaleCheck.rows.at(0);
        return res.status(400).json({
          message: `Cette chambre est complète (Stop-Sale) du ${new Date(p.date_debut).toLocaleDateString('fr-FR')} au ${new Date(p.date_fin).toLocaleDateString('fr-FR')}. Veuillez choisir d'autres dates ou une autre catégorie.`,
        });
      }
    }


    const userRes = await pool.query(
      'SELECT id, nom, email, telephone FROM users WHERE id = $1',
      [req.user.id]
    );
    const clientUser = userRes.rows.at(0);

    const result = await pool.query(
      `INSERT INTO reservations (
        user_id, hotel_id, chambre_id, client_nom, client_email, client_telephone,
        date_arrivee, date_depart, nombre_adultes, nombre_enfants,
        formule, montant_estime, devise, commentaire
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *`,
      [
        clientUser.id,
        parseInt(hotel_id, 10),
        chambre_id ? parseInt(chambre_id, 10) : null,
        clientUser.nom,
        clientUser.email,
        clientUser.telephone || 'Non renseigné',
        date_arrivee,
        date_depart,
        nombre_adultes ? parseInt(nombre_adultes, 10) : 2,
        nombre_enfants ? parseInt(nombre_enfants, 10) : 0,
        formule || 'BB',
        montant_estime ? parseFloat(montant_estime) : null,
        devise || 'MGA',
        commentaire || null,
      ]
    );
    await logAction(
      req,
      'reservations',
      'INSERT',
      `Nouvelle demande de réservation pour l'hôtel #${req.body.hotel_id} (${req.body.client_nom || req.user?.nom || 'Client'})`
    );

    res.status(201).json({
      message: 'Votre demande de réservation a bien été envoyée !',
      reservation: result.rows.at(0),
    });
  } catch (error) {
    console.error('Erreur createPublicReservation :', error);
    res.status(500).json({ message: 'Erreur lors de l\'envoi de la réservation' });
  }
};



// ====================== CLIENT CONNECTÉ : VOIR SES RÉSERVATIONS ======================
const getMyReservations = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, h.nom_hotel, h.ville, c.type_chambre
       FROM reservations r
       JOIN hotels h ON h.id = r.hotel_id
       LEFT JOIN chambres c ON c.id = r.chambre_id
       WHERE r.user_id = $1
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur getMyReservations :', error);
    res.status(500).json({ message: 'Erreur chargement de vos réservations' });
  }
};

// ====================== STAFF : GÉRER LES RÉSERVATIONS ======================
const getAllReservations = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*, h.nom_hotel, h.ville, c.type_chambre
      FROM reservations r
      JOIN hotels h ON h.id = r.hotel_id
      LEFT JOIN chambres c ON c.id = r.chambre_id
      ORDER BY r.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'Erreur chargement réservations' });
  }
};

const updateReservationStatus = async (req, res) => {
  const reservationId = parseInt(req.params.id, 10);
  const { statut } = req.body;

  try {
    if (!statut || typeof statut !== 'string') {
      return res.status(400).json({ message: 'Statut manquant' });
    }

    
    const normalized = statut.trim().toLowerCase();
    let finalStatus = null;

    if (normalized.startsWith('confirm')) finalStatus = 'Confirmée';
    else if (normalized.startsWith('annul')) finalStatus = 'Annulée';
    else if (normalized.includes('attente')) finalStatus = 'En attente';

    if (!finalStatus) {
      return res.status(400).json({ message: `Statut non reconnu : ${statut}` });
    }
    await logAction(
      req,
      'reservations',
      'UPDATE',
      `Réservation #${req.params.id} passée au statut "${req.body.statut}"`
    );

    const result = await pool.query(
      'UPDATE reservations SET statut = $1 WHERE id = $2 RETURNING *',
      [finalStatus, reservationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Réservation introuvable' });
    }

    res.json(result.rows.at(0));
  } catch (error) {
    console.error('Erreur SQL updateReservationStatus :', error);
    res.status(500).json({ message: error.message || 'Erreur mise à jour statut' });
  }
};



module.exports = {
  getPublicHotels,
  registerClient,
  createPublicReservation,
  getMyReservations,
  getAllReservations,
  updateReservationStatus,
};