const pool = require('../config/db');
const { logAction } = require('../utils/logger');

// Lister les promotions (filtrable par hotel_id)
const getPromotions = async (req, res) => {
  const { hotel_id } = req.query;
  try {
    let query = `
      SELECT p.*, h.nom_hotel, h.ville
      FROM promotions p
      JOIN hotels h ON h.id = p.hotel_id
    `;
    const params = [];
    if (hotel_id) {
      query += ' WHERE p.hotel_id = $1';
      params.push(parseInt(hotel_id, 10));
    }
    query += ' ORDER BY p.is_active DESC, p.date_debut DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur getPromotions :', error);
    res.status(500).json({ message: 'Erreur chargement des promotions' });
  }
};

// Récupérer uniquement les promotions actives et valides d'un hôtel (pour fiche hôtel / portail)
const getActivePromotionsByHotel = async (req, res) => {
  const hotelId = parseInt(req.params.hotelId, 10);
  try {
    const result = await pool.query(
      `SELECT * FROM promotions
       WHERE hotel_id = $1
         AND is_active = TRUE
         AND CURRENT_DATE <= date_fin
       ORDER BY remise_pourcent DESC`,
      [hotelId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur getActivePromotionsByHotel :', error);
    res.status(500).json({ message: 'Erreur récupération promotions actives' });
  }
};

// Créer une promotion (et l'activer automatiquement dès l'ajout)
const createPromotion = async (req, res) => {
  const { hotel_id, titre, description, remise_pourcent, code_promo, date_debut, date_fin } = req.body;
  try {
    if (!hotel_id || !titre || !date_debut || !date_fin) {
      return res.status(400).json({ message: 'Hôtel, titre et dates obligatoires.' });
    }
    if (new Date(date_fin) < new Date(date_debut)) {
      return res.status(400).json({ message: 'La date de fin ne peut pas précéder la date de début.' });
    }

    const hotelIdInt = parseInt(hotel_id, 10);
    const remise = parseFloat(remise_pourcent || 0);

    // Insertion avec is_active = TRUE par défaut
    const insertResult = await pool.query(
      `INSERT INTO promotions (hotel_id, titre, description, remise_pourcent, code_promo, date_debut, date_fin, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
       RETURNING *`,
      [
        hotelIdInt,
        titre.trim(),
        description || null,
        remise,
        code_promo ? code_promo.trim().toUpperCase() : null,
        date_debut,
        date_fin,
      ]
    );

    const inserted = insertResult.rows[0];

    // Récupérer avec nom_hotel et ville pour affichage immédiat dans le frontend
    const fullResult = await pool.query(
      `SELECT p.*, h.nom_hotel, h.ville
       FROM promotions p
       JOIN hotels h ON h.id = p.hotel_id
       WHERE p.id = $1`,
      [inserted.id]
    );

    const created = fullResult.rows[0];

    await logAction(req, 'promotions', 'INSERT', `Ajout et activation promotion "${titre}" (-${remise} %)`);
    res.status(201).json(created);
  } catch (error) {
    console.error('Erreur createPromotion :', error);
    res.status(500).json({ message: 'Erreur création promotion' });
  }
};

// Activer / désactiver manuellement une promotion
const togglePromotionActive = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  try {
    const result = await pool.query(
      'UPDATE promotions SET is_active = NOT is_active WHERE id = $1 RETURNING *',
      [id]
    );
    const updated = result.rows[0];
    await logAction(req, 'promotions', 'UPDATE', `Changement statut promotion #${id} (${updated.is_active ? 'Activée' : 'Désactivée'})`);
    res.json(updated);
  } catch (error) {
    console.error('Erreur togglePromotionActive :', error);
    res.status(500).json({ message: 'Erreur mise à jour statut promotion' });
  }
};

// Supprimer une promotion (corrigé avec DELETE SQL)
const deletePromotion = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  try {
    await pool.query('DELETE FROM promotions WHERE id = $1', [id]);
    await logAction(req, 'promotions', 'DELETE', `Suppression promotion ID #${id}`);
    res.json({ message: 'Promotion supprimée' });
  } catch (error) {
    console.error('Erreur deletePromotion :', error);
    res.status(500).json({ message: 'Erreur suppression promotion' });
  }
};

module.exports = {
  getPromotions,
  getActivePromotionsByHotel,
  createPromotion,
  togglePromotionActive,
  deletePromotion,
};
