const pool = require('../config/db');

// Lister l'historique des modifications (filtrable par action ou table)
const getHistorique = async (req, res) => {
  const { action, table } = req.query;
  try {
    let query = `
      SELECT h.*, u.email AS utilisateur_email, u.role AS utilisateur_role
      FROM historique_modifications h
      LEFT JOIN users u ON u.id = h.user_id
      WHERE 1=1
    `;
    const params = [];
    if (action) {
      params.push(action);
      query += ` AND h.action_effectuee = $${params.length}`;
    }
    if (table) {
      params.push(table);
      query += ` AND h.table_modifiee = $${params.length}`;
    }
    query += ' ORDER BY h.created_at DESC LIMIT 200';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur getHistorique :', error);
    res.status(500).json({ message: 'Erreur chargement de l’historique' });
  }
};

// Vider l'historique (admin uniquement)
const clearHistorique = async (req, res) => {
  try {
    await pool.query('DELETE FROM historique_modifications');
    res.json({ message: 'Historique vidé' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur suppression historique' });
  }
};

module.exports = {
  getHistorique,
  clearHistorique,
};
