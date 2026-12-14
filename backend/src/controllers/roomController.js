const pool = require('../config/db');
const { logAction } = require('../utils/logger');

// ====================== CHAMBRES ======================
const getRoomsByHotel = async (req, res) => {
  const { hotel_id } = req.query;

  try {
    let query = `
      SELECT c.*, h.nom_hotel, h.ville, h.devise_principale
      FROM chambres c
      JOIN hotels h ON h.id = c.hotel_id
      WHERE c.is_active = true
    `;
    const params = [];

    if (hotel_id) {
      query += ' AND c.hotel_id = $1';
      params.push(parseInt(hotel_id, 10));
    }

    query += ' ORDER BY h.nom_hotel ASC, c.type_chambre ASC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur getRoomsByHotel :', error);
    res.status(500).json({ message: 'Erreur lors du chargement des chambres' });
  }
};

const createRoom = async (req, res) => {
  const {
    hotel_id,
    type_chambre,
    capacite_adultes,
    capacite_enfants,
    superficie_m2,
    type_lit,
    description,
    nombre_unites,
  } = req.body;

  try {
    if (!hotel_id || !type_chambre) {
      return res.status(400).json({ message: 'Hôtel et type de chambre obligatoires' });
    }

    const result = await pool.query(
      `INSERT INTO chambres (
        hotel_id, type_chambre, capacite_adultes, capacite_enfants,
        superficie_m2, type_lit, description, nombre_unites
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        parseInt(hotel_id, 10),
        type_chambre.trim(),
        capacite_adultes ? parseInt(capacite_adultes, 10) : 2,
        capacite_enfants ? parseInt(capacite_enfants, 10) : 0,
        superficie_m2 !== '' && superficie_m2 !== null ? parseFloat(superficie_m2) : null,
        type_lit || null,
        description || null,
        nombre_unites ? parseInt(nombre_unites, 10) : 1,
      ]
    );
    await logAction(req, 'chambres', 'INSERT', `Ajout chambre "${type_chambre}" (Hôtel #${hotel_id})`);

    res.status(201).json(result.rows.at(0));
  } catch (error) {
    console.error('Erreur createRoom :', error);
    res.status(500).json({ message: error.message || 'Erreur création chambre' });
  }
};

const updateRoom = async (req, res) => {
  const roomId = parseInt(req.params.id, 10);
  const {
    type_chambre,
    capacite_adultes,
    capacite_enfants,
    superficie_m2,
    type_lit,
    description,
    nombre_unites,
  } = req.body;

  try {
    const result = await pool.query(
      `UPDATE chambres SET
        type_chambre = $1,
        capacite_adultes = $2,
        capacite_enfants = $3,
        superficie_m2 = $4,
        type_lit = $5,
        description = $6,
        nombre_unites = $7
      WHERE id = $8
      RETURNING *`,
      [
        type_chambre.trim(),
        parseInt(capacite_adultes, 10) || 2,
        parseInt(capacite_enfants, 10) || 0,
        superficie_m2 !== '' && superficie_m2 !== null ? parseFloat(superficie_m2) : null,
        type_lit || null,
        description || null,
        parseInt(nombre_unites, 10) || 1,
        roomId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Chambre introuvable' });
    }
    await logAction(req, 'chambres', 'UPDATE', `Modification chambre "${type_chambre}" (ID #${roomId})`);

    res.json(result.rows.at(0));
  } catch (error) {
    console.error('Erreur updateRoom :', error);
    res.status(500).json({ message: 'Erreur modification chambre' });
  }
};

const deleteRoom = async (req, res) => {
  const roomId = parseInt(req.params.id, 10);

  try {
    await pool.query('UPDATE chambres SET is_active = false WHERE id = $1', [roomId]);
    res.json({ message: 'Chambre supprimée' });
  } catch (error) {
    console.error('Erreur deleteRoom :', error);
        await logAction(req, 'chambres', 'DELETE', `Suppression chambre ID #${roomId}`);

    res.status(500).json({ message: 'Erreur suppression chambre' });
  }
};

// ====================== SAISONS ======================
const getSeasonsByHotel = async (req, res) => {
  const { hotel_id } = req.query;

  try {
    let query = 'SELECT * FROM saisons';
    const params = [];

    if (hotel_id) {
      query += ' WHERE hotel_id = $1';
      params.push(parseInt(hotel_id, 10));
    }

    query += ' ORDER BY date_debut ASC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur getSeasonsByHotel :', error);
    res.status(500).json({ message: 'Erreur chargement saisons' });
  }
};

const createSeason = async (req, res) => {
  const { hotel_id, nom_saison, date_debut, date_fin } = req.body;

  try {
    if (!hotel_id || !nom_saison || !date_debut || !date_fin) {
      return res.status(400).json({ message: 'Tous les champs de la saison sont obligatoires' });
    }

    const result = await pool.query(
      `INSERT INTO saisons (hotel_id, nom_saison, date_debut, date_fin)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [parseInt(hotel_id, 10), nom_saison.trim(), date_debut, date_fin]
    );
    await logAction(req, 'saisons', 'INSERT', `Ajout saison "${nom_saison}" (Hôtel #${hotel_id})`);

    res.status(201).json(result.rows.at(0));
  } catch (error) {
    console.error('Erreur createSeason :', error);
    res.status(500).json({ message: error.message || 'Erreur création saison' });
  }
};

const deleteSeason = async (req, res) => {
  const seasonId = parseInt(req.params.id, 10);
  try {
    await pool.query('DELETE FROM saisons WHERE id = $1', [seasonId]);
    res.json({ message: 'Saison supprimée' });
  } catch (error) {
        await logAction(req, 'saisons', 'DELETE', `Suppression saison ID #${seasonId}`);

    res.status(500).json({ message: 'Erreur suppression saison' });
  }
};

// ====================== TARIFS ======================
const getTarifs = async (req, res) => {
  const { hotel_id } = req.query;

  try {
    let query = `
      SELECT
        t.*,
        c.type_chambre,
        c.hotel_id,
        h.nom_hotel,
        s.nom_saison,
        s.date_debut AS saison_debut,
        s.date_fin AS saison_fin,
        (t.prix_achat_net + COALESCE(t.taxe_sejour, 0) + COALESCE(t.vignette_touristique, 0)) AS total_net_nuit
      FROM tarifs_chambres t
      JOIN chambres c ON c.id = t.chambre_id AND c.is_active = true
      JOIN hotels h ON h.id = c.hotel_id
      LEFT JOIN saisons s ON s.id = t.saison_id
      WHERE 1=1
    `;
    const params = [];

    if (hotel_id) {
      query += ' AND c.hotel_id = $1';
      params.push(parseInt(hotel_id, 10));
    }

    query += ' ORDER BY h.nom_hotel ASC, c.type_chambre ASC, s.date_debut ASC NULLS FIRST';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur getTarifs :', error);
    res.status(500).json({ message: 'Erreur chargement des tarifs' });
  }
};

const createTarif = async (req, res) => {
  const {
    chambre_id,
    saison_id,
    formule,
    prix_achat_net,
    prix_public,
    devise,
    taxe_sejour,
    vignette_touristique,
  } = req.body;

  try {
    if (!chambre_id || prix_achat_net === undefined || prix_achat_net === '') {
      return res.status(400).json({ message: 'Chambre et prix achat net sont obligatoires' });
    }

    const result = await pool.query(
      `INSERT INTO tarifs_chambres (
        chambre_id, saison_id, formule, prix_achat_net, prix_public,
        devise, taxe_sejour, vignette_touristique
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        parseInt(chambre_id, 10),
        saison_id ? parseInt(saison_id, 10) : null,
        formule || 'BB',
        parseFloat(prix_achat_net),
        prix_public !== '' && prix_public !== null ? parseFloat(prix_public) : null,
        devise || 'EUR',
        taxe_sejour !== '' && taxe_sejour !== null ? parseFloat(taxe_sejour) : 0,
        vignette_touristique !== '' && vignette_touristique !== null ? parseFloat(vignette_touristique) : 0,
      ]
    );
    await logAction(
      req,
      'tarifs_chambres',
      'UPDATE',
      `Modification tarif ID #${req.params.id} (${req.body.formule || ''} : ${req.body.prix_achat_net || ''} ${req.body.devise || ''})`
    );

    res.status(201).json(result.rows.at(0));
  } catch (error) {
    console.error('Erreur createTarif :', error);
    res.status(500).json({ message: error.message || 'Erreur création tarif' });
  }
};

const deleteTarif = async (req, res) => {
  const tarifId = parseInt(req.params.id, 10);
  try {
    await pool.query('DELETE FROM tarifs_chambres WHERE id = $1', [tarifId]);
    res.json({ message: 'Tarif supprimé' });
  } catch (error) {       await logAction(req, 'tarifs_chambres', 'DELETE', `Suppression tarif ID #${req.params.id}`);
    res.status(500).json({ message: 'Erreur suppression tarif' });
  }
};
const updateSeason = async (req, res) => {
  const seasonId = parseInt(req.params.id, 10);
  const { nom_saison, date_debut, date_fin } = req.body;

  try {
    const result = await pool.query(
      `UPDATE saisons 
       SET nom_saison = $1, date_debut = $2, date_fin = $3
       WHERE id = $4
       RETURNING *`,
      [nom_saison.trim(), date_debut, date_fin, seasonId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Saison introuvable' });
    }
        await logAction(
      req,
      'saisons',
      'UPDATE',
      `Modification saison "${req.body.nom_saison || ''}" (ID #${req.params.id})`
    );

    res.json(result.rows.at(0));
  } catch (error) {
    console.error('Erreur updateSeason :', error);
    res.status(500).json({ message: 'Erreur modification saison' });
  }
};

const updateTarif = async (req, res) => {
  const tarifId = parseInt(req.params.id, 10);
  const {
    chambre_id,
    saison_id,
    formule,
    prix_achat_net,
    prix_public,
    devise,
    taxe_sejour,
    vignette_touristique,
  } = req.body;

  try {
    const result = await pool.query(
      `UPDATE tarifs_chambres SET
        chambre_id = $1,
        saison_id = $2,
        formule = $3,
        prix_achat_net = $4,
        prix_public = $5,
        devise = $6,
        taxe_sejour = $7,
        vignette_touristique = $8,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $9
      RETURNING *`,
      [
        parseInt(chambre_id, 10),
        saison_id ? parseInt(saison_id, 10) : null,
        formule || 'BB',
        parseFloat(prix_achat_net),
        prix_public !== '' && prix_public !== null ? parseFloat(prix_public) : null,
        devise || 'EUR',
        taxe_sejour !== '' && taxe_sejour !== null ? parseFloat(taxe_sejour) : 0,
        vignette_touristique !== '' && vignette_touristique !== null ? parseFloat(vignette_touristique) : 0,
        tarifId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Tarif introuvable' });
    }
     await logAction(
      req,
      'tarifs_chambres',
      'UPDATE',
      `Modification tarif ID #${req.params.id} (${req.body.formule || ''} : ${req.body.prix_achat_net || ''} ${req.body.devise || ''})`
    );
    res.json(result.rows.at(0));
  } catch (error) {
    console.error('Erreur updateTarif :', error);
    res.status(500).json({ message: 'Erreur modification tarif' });
  }
};



module.exports = {
  getRoomsByHotel,
  createRoom,
  updateRoom,
  deleteRoom,
  getSeasonsByHotel,
  createSeason,
  deleteSeason,
  getTarifs,
  createTarif,
  deleteTarif,
  updateSeason,
  updateTarif
};
