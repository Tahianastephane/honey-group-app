const pool = require('../config/db');

// Lister les avis (Admin/Forfaitiste : tous, ou filtrés par hotel_id)
const getReviews = async (req, res) => {
  const { hotel_id } = req.query;
  try {
    let query = `
      SELECT a.*, h.nom_hotel, h.ville
      FROM avis_clients a
      JOIN hotels h ON h.id = a.hotel_id
    `;
    const params = [];
    if (hotel_id) {
      query += ' WHERE a.hotel_id = $1';
      params.push(parseInt(hotel_id, 10));
    }
    query += ' ORDER BY a.created_at DESC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur getReviews :', error);
    res.status(500).json({ message: 'Erreur chargement des avis clients' });
  }
};

// Ajouter un avis (Client connecté depuis /catalogue, ou Staff)
const createReview = async (req, res) => {
  const { hotel_id, note, commentaire } = req.body;
  try {
    if (!hotel_id || !note || !commentaire?.trim()) {
      return res.status(400).json({ message: 'Hôtel, note et commentaire obligatoires.' });
    }

    const userRes = await pool.query('SELECT nom FROM users WHERE id = $1', [req.user.id]);
    const auteurNom = userRes.rows.at(0)?.nom || req.user.nom || 'Voyageur';

    const result = await pool.query(
      `INSERT INTO avis_clients (hotel_id, user_id, auteur_nom, note, commentaire, is_approved)
       VALUES ($1, $2, $3, $4, $5, true) RETURNING *`,
      [parseInt(hotel_id, 10), req.user.id, auteurNom, parseInt(note, 10), commentaire.trim()]
    );

    res.status(201).json({
      message: 'Merci ! Votre avis a bien été publié.',
      review: result.rows.at(0),
    });
  } catch (error) {
    console.error('Erreur createReview :', error);
    res.status(500).json({ message: "Erreur lors de l'envoi de l'avis" });
  }
};

// Approuver / Masquer un avis (Modération Staff)
const toggleApproveReview = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  try {
    const result = await pool.query(
      'UPDATE avis_clients SET is_approved = NOT is_approved WHERE id = $1 RETURNING *',
      [id]
    );
    res.json(result.rows.at(0));
  } catch (error) {
    res.status(500).json({ message: 'Erreur modération avis' });
  }
};

// Supprimer un avis
const deleteReview = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  try {
    await pool.query('DELETE FROM avis_clients WHERE id = $1', [id]);
    res.json({ message: 'Avis supprimé' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur suppression avis' });
  }
};
const replyToReview = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { reponse_admin } = req.body;

  try {
    if (!reponse_admin || !reponse_admin.trim()) {
      return res.status(400).json({ message: 'La réponse ne peut pas être vide.' });
    }

    const result = await pool.query(
      `UPDATE avis_clients 
       SET reponse_admin = $1, date_reponse = CURRENT_TIMESTAMP 
       WHERE id = $2 RETURNING *`,
      [reponse_admin.trim(), id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Avis introuvable' });
    }

    res.json(result.rows.at(0));
  } catch (error) {
    console.error('Erreur replyToReview :', error);
    res.status(500).json({ message: "Erreur lors de l'enregistrement de la réponse" });
  }
};


module.exports = { getReviews, createReview, toggleApproveReview, deleteReview, replyToReview };
