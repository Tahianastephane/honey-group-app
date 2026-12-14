const pool = require('../config/db');
const { sendReservationStatusEmail } = require('../services/emailService');
const { logAction } = require('../utils/logger');

// Lister toutes les réservations
const getReservations = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*, h.nom_hotel, h.ville
      FROM reservations r
      JOIN hotels h ON h.id = r.hotel_id
      ORDER BY r.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur getReservations :', error);
    res.status(500).json({ message: 'Erreur chargement des réservations' });
  }
};

// Créer une réservation (depuis le Portail Client)
const createReservation = async (req, res) => {
  const {
    hotel_id,
    user_id,
    client_nom,
    client_email,
    client_telephone,
    date_arrivee,
    date_depart,
    nombre_personnes,
    commentaire,
  } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO reservations (hotel_id, client_nom, client_email, client_telephone, date_arrivee, date_depart, nombre_personnes, commentaire, statut)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'en_attente')
       RETURNING *`,
      [
        hotel_id,
        client_nom,
        client_email,
        client_telephone || null,
        date_arrivee,
        date_depart,
        nombre_personnes || 1,
        commentaire || null,
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Erreur createReservation :', error);
    res.status(500).json({ message: 'Erreur création réservation' });
  }
};

// Accepter ou Refuser + Envoi automatique de l'e-mail et facture au client
const updateReservationStatus = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { statut, motif_refus } = req.body; // 'confirmee' ou 'annulee'

  try {
    // 1. Mise à jour du statut en base
    const updateRes = await pool.query(
      'UPDATE reservations SET statut = $1 WHERE id = $2 RETURNING *',
      [statut, id]
    );

    if (updateRes.rows.length === 0) {
      return res.status(404).json({ message: 'Réservation introuvable' });
    }

    // 2. Récupérer l'hôtel, le tarif chambre et la promotion active
    const detailsRes = await pool.query(
      `SELECT r.*, 
              h.nom_hotel, h.ville, COALESCE(h.devise_principale, 'EUR') AS devise,
              COALESCE(
                (SELECT tarif_haute_saison FROM chambres_tarifs ct WHERE ct.hotel_id = h.id ORDER BY id ASC LIMIT 1),
                0
              ) AS tarif_nuit,
              p.titre AS promo_titre,
              COALESCE(p.remise_pourcent, 0) AS remise_pourcent
       FROM reservations r
       JOIN hotels h ON h.id = r.hotel_id
       LEFT JOIN promotions p ON p.hotel_id = h.id 
         AND p.is_active = TRUE 
         AND CURRENT_DATE <= p.date_fin
       WHERE r.id = $1
       ORDER BY p.remise_pourcent DESC NULLS LAST
       LIMIT 1`,
      [id]
    );

    const reservation = detailsRes.rows[0];

    // 3. Détecter automatiquement l'e-mail et le nom du client (peu importe la colonne)
    let emailDestinataire = reservation.client_email || reservation.email_client || reservation.email;
    let nomDestinataire = reservation.client_nom || reservation.nom_client || reservation.nom;

    if (!emailDestinataire && reservation.user_id) {
      const userRes = await pool.query('SELECT email, nom FROM users WHERE id = $1', [reservation.user_id]);
      if (userRes.rows.length > 0) {
        emailDestinataire = userRes.rows[0].email;
        nomDestinataire = nomDestinataire || userRes.rows[0].nom;
      }
    }

    console.log('Tentative envoi facture e-mail vers :', emailDestinataire);

    // 4. Calculer le nombre de nuits et la facture avec remise
    const d1 = new Date(reservation.date_arrivee);
    const d2 = new Date(reservation.date_depart);
    const nbNuits = Math.max(1, Math.ceil(Math.abs(d2 - d1) / (1000 * 60 * 60 * 24)));

    const tarifUnitaire = parseFloat(reservation.tarif_nuit || 0);
    const sousTotal = tarifUnitaire * nbNuits;
    const remisePourcent = parseFloat(reservation.remise_pourcent || 0);
    const montantRemise = Math.round((sousTotal * remisePourcent) / 100);
    const totalNet = sousTotal - montantRemise;

    const facture = {
      numeroFacture: `FAC-${new Date().getFullYear()}-${String(id).padStart(4, '0')}`,
      nbNuits,
      tarifUnitaire,
      sousTotal,
      titrePromo: reservation.promo_titre || 'Offre promotionnelle',
      remisePourcent,
      montantRemise,
      totalNet,
      devise: reservation.devise,
    };

    // 5. Envoyer l'e-mail avec la facture incluse
    if (emailDestinataire && (statut === 'confirmee' || statut === 'annulee')) {
      await sendReservationStatusEmail({
        clientEmail: emailDestinataire,
        clientNom: nomDestinataire,
        hotelNom: reservation.nom_hotel,
        ville: reservation.ville,
        dateDebut: reservation.date_arrivee,
        dateFin: reservation.date_depart,
        nombrePersonnes: reservation.nombre_personnes,
        statut,
        motifRefus: motif_refus,
        facture,
      });
      console.log('✅ E-mail et facture envoyés avec succès à', emailDestinataire);
    } else {
      console.log('⚠️ Aucun e-mail trouvé pour cette réservation :', reservation);
    }

    await logAction(
      req,
      'reservations',
      'UPDATE',
      `Réservation #${id} (${statut}) — Facture ${facture.numeroFacture} envoyée`
    );

    res.json({
      message: `Réservation ${statut === 'confirmee' ? 'confirmée' : 'refusée'} et facture ${facture.numeroFacture} envoyée à ${emailDestinataire || 'client'}.`,
      reservation,
      facture,
    });
  } catch (error) {
    console.error('Erreur updateReservationStatus :', error);
    res.status(500).json({ message: 'Erreur lors de la mise à jour du statut' });
  }
};

module.exports = {
  getReservations,
  createReservation,
  updateReservationStatus,
};
