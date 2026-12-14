const pool = require('../config/db');

// Lister les activités (filtrable par hotel_id)
const getActivites = async (req, res) => {
  const { hotel_id } = req.query;
  try {
    let query = `
      SELECT a.*, h.nom_hotel, h.ville
      FROM activites_touristiques a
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
    console.error('Erreur getActivites :', error);
    res.status(500).json({ message: 'Erreur chargement des activités' });
  }
};

// Ajouter une activité touristique
const createActivite = async (req, res) => {
  const { hotel_id, nom_activite, categorie, duree, tarif, devise, description } = req.body;
  try {
    if (!hotel_id || !nom_activite) {
      return res.status(400).json({ message: 'Hôtel et nom de l’activité obligatoires.' });
    }

    const result = await pool.query(
      `INSERT INTO activites_touristiques (hotel_id, nom_activite, categorie, duree, tarif, devise, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [
        parseInt(hotel_id, 10),
        nom_activite.trim(),
        categorie || 'Excursion',
        duree || null,
        tarif ? parseFloat(tarif) : 0,
        devise || 'MGA',
        description || null,
      ]
    );
    res.status(201).json(result.rows.at(0));
  } catch (error) {
    console.error('Erreur createActivite :', error);
    res.status(500).json({ message: 'Erreur création activité' });
  }
};

// Supprimer une activité
const deleteActivite = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  try {
    await pool.query('DELETE FROM activites_touristiques WHERE id = $1', [id]);
    res.json({ message: 'Activité supprimée' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur suppression activité' });
  }
};

module.exports = {
  getActivites,
  createActivite,
  deleteActivite,
};
