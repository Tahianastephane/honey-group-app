const pool = require('../config/db');

const getDashboardStats = async (req, res) => {
  try {
    const [
      hotelsRes,
      roomsRes,
      reservationsRes,
      clientsRes,
      promosRes,
      avisRes,
      byCategoryRes,
      byRegionRes,
      recentReservationsRes,
      recentLogsRes,
    ] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM hotels WHERE is_active = true'),
      pool.query('SELECT COUNT(*) FROM chambres WHERE is_active = true'),
      pool.query(`
        SELECT 
          COUNT(*) AS total,
          COUNT(*) FILTER (WHERE statut = 'en_attente') AS en_attente,
          COUNT(*) FILTER (WHERE statut = 'confirmee') AS confirmees
        FROM reservations
      `),
      pool.query("SELECT COUNT(*) FROM users WHERE role = 'client'"),
      pool.query('SELECT COUNT(*) FROM promotions WHERE is_active = true AND date_fin >= CURRENT_DATE'),
      pool.query('SELECT COUNT(*) AS total, ROUND(AVG(note), 1) AS moyenne FROM avis_clients WHERE is_approved = true'),
      pool.query(`
        SELECT COALESCE(categorie, 0) AS categorie, COUNT(*)::int AS count
        FROM hotels WHERE is_active = true
        GROUP BY categorie ORDER BY categorie DESC
      `),
      pool.query(`
        SELECT COALESCE(region, 'Non précisée') AS region, COUNT(*)::int AS count
        FROM hotels WHERE is_active = true
        GROUP BY region ORDER BY count DESC LIMIT 5
      `),
      pool.query(`
        SELECT r.id, r.client_nom, r.date_arrivee, r.date_depart, r.statut, h.nom_hotel
        FROM reservations r
        LEFT JOIN hotels h ON h.id = r.hotel_id
        ORDER BY r.created_at DESC LIMIT 5
      `),
      pool.query(`
        SELECT id, utilisateur_nom, table_modifiee, action_effectuee, details, created_at
        FROM historique_modifications
        ORDER BY created_at DESC LIMIT 6
      `),
    ]);

    res.json({
      kpis: {
        hotels: Number(hotelsRes.rows[0]?.count || 0),
        chambres: Number(roomsRes.rows[0]?.count || 0),
        reservations_total: Number(reservationsRes.rows[0]?.total || 0),
        reservations_attente: Number(reservationsRes.rows[0]?.en_attente || 0),
        reservations_confirmees: Number(reservationsRes.rows[0]?.confirmees || 0),
        clients: Number(clientsRes.rows[0]?.count || 0),
        promotions_actives: Number(promosRes.rows[0]?.count || 0),
        avis_total: Number(avisRes.rows[0]?.total || 0),
        note_moyenne: avisRes.rows[0]?.moyenne ? Number(avisRes.rows[0].moyenne) : null,
      },
      byCategory: byCategoryRes.rows,
      byRegion: byRegionRes.rows,
      recentReservations: recentReservationsRes.rows,
      recentLogs: recentLogsRes.rows,
    });
  } catch (error) {
    console.error('Erreur getDashboardStats :', error);
    res.status(500).json({ message: 'Erreur lors du chargement du tableau de bord' });
  }
};

module.exports = { getDashboardStats };
