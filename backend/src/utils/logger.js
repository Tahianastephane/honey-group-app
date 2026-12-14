const pool = require('../config/db');

const logAction = async (req, tableModifiee, actionEffectuee, details) => {
  try {
    const userId = req?.user?.id || null;
    const userNom = req?.user?.nom || req?.user?.email || 'Administrateur';
    await pool.query(
      `INSERT INTO historique_modifications (user_id, utilisateur_nom, table_modifiee, action_effectuee, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, userNom, tableModifiee, actionEffectuee, details || null]
    );
  } catch (err) {
    console.error('Erreur logAction :', err.message);
  }
};

module.exports = { logAction };
