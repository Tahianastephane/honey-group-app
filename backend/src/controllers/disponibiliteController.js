const pool = require('../config/db');

// Lister les disponibilités (filtrable par hotel_id)
const getDisponibilites = async (req, res) => {
  const { hotel_id } = req.query;
  try {
    let query = `
      SELECT d.*, h.nom_hotel, h.ville, c.type_chambre
      FROM disponibilites d
      JOIN hotels h ON h.id = d.hotel_id
      JOIN chambres c ON c.id = d.chambre_id
    `;
    const params = [];
    if (hotel_id) {
      query += ' WHERE d.hotel_id = $1';
      params.push(parseInt(hotel_id, 10));
    }
    query += ' ORDER BY d.date_debut ASC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur getDisponibilites :', error);
    res.status(500).json({ message: 'Erreur chargement des disponibilités' });
  }
};

// Ajouter une période de disponibilité ou Stop-Sale
const createDisponibilite = async (req, res) => {
  const { hotel_id, chambre_id, date_debut, date_fin, chambres_allouees, statut, notes } = req.body;
  try {
    if (!hotel_id || !chambre_id || !date_debut || !date_fin) {
      return res.status(400).json({ message: 'Hôtel, chambre et dates obligatoires.' });
    }
    if (new Date(date_fin) < new Date(date_debut)) {
      return res.status(400).json({ message: 'La date de fin doit être supérieure ou égale à la date de début.' });
    }

    const result = await pool.query(
      `INSERT INTO disponibilites (hotel_id, chambre_id, date_debut, date_fin, chambres_allouees, statut, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [
        parseInt(hotel_id, 10),
        parseInt(chambre_id, 10),
        date_debut,
        date_fin,
        statut === 'Stop-Sale' ? 0 : parseInt(chambres_allouees || 0, 10),
        statut || 'Disponible',
        notes || null,
      ]
    );
    res.status(201).json(result.rows.at(0));
  } catch (error) {
    console.error('Erreur createDisponibilite :', error);
    res.status(500).json({ message: 'Erreur création disponibilité' });
  }
};

// Basculer rapidement le statut (Disponible <-> Stop-Sale)
const updateDisponibiliteStatut = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { statut, chambres_allouees } = req.body;
  try {
    const result = await pool.query(
      `UPDATE disponibilites 
       SET statut = $1, chambres_allouees = $2 
       WHERE id = $3 RETURNING *`,
      [statut, statut === 'Stop-Sale' ? 0 : parseInt(chambres_allouees || 5, 10), id]
    );
    res.json(result.rows.at(0));
  } catch (error) {
    res.status(500).json({ message: 'Erreur mise à jour statut' });
  }
};

// Supprimer une période
const deleteDisponibilite = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  try {
    await pool.query('DELETE FROM disponibilites WHERE id = $1', [id]);
    res.json({ message: 'Période supprimée' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur suppression' });
  }
};

module.exports = {
  getDisponibilites,
  createDisponibilite,
  updateDisponibiliteStatut,
  deleteDisponibilite,
};
