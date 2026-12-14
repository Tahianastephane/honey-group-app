const pool = require('../config/db');
const { logAction } = require('../utils/logger');


// ====================== LISTE DES HÔTELS ======================
const getAllHotels = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT h.*, u.nom AS created_by_name
       FROM hotels h
       LEFT JOIN users u ON h.created_by = u.id
       ORDER BY h.created_at DESC`
    );
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ====================== DÉTAIL D'UN HÔTEL ======================
const getHotelById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT h.*, u.nom AS created_by_name
       FROM hotels h
       LEFT JOIN users u ON h.created_by = u.id
       WHERE h.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Hôtel non trouvé' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ====================== CRÉER UN HÔTEL ======================
const createHotel = async (req, res) => {
  try {
    const {
      nom_hotel,
      type_hebergement = 'Hôtel',
      categorie,
      ville,
      region,
      adresse,
      latitude,
      longitude,
      telephone,
      email,
      site_web,
      description,
      wifi = false,
      piscine = false,
      parking = false,
      climatisation = false,
      restaurant = false,
      navette_aeroport = false,
      spa_bien_etre = false,
      distance_aeroport_km,
      duree_trajet_aeroport_min,
      heure_checkin = '14:00',
      heure_checkout = '11:00',
      devise_principale = 'EUR',
    } = req.body;

    if (!nom_hotel || !ville) {
      return res.status(400).json({ message: 'Le nom et la ville sont obligatoires' });
    }

    const result = await pool.query(
      `INSERT INTO hotels (
        nom_hotel, type_hebergement, categorie, ville, region, adresse,
        latitude, longitude, telephone, email, site_web, description,
        wifi, piscine, parking, climatisation, restaurant, navette_aeroport, spa_bien_etre,
        distance_aeroport_km, duree_trajet_aeroport_min, heure_checkin, heure_checkout,
        devise_principale, created_by
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,
        $13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25
      ) RETURNING *`,
      [
        nom_hotel,
        type_hebergement,
        categorie || null,
        ville,
        region || null,
        adresse || null,
        latitude || null,
        longitude || null,
        telephone || null,
        email || null,
        site_web || null,
        description || null,
        wifi,
        piscine,
        parking,
        climatisation,
        restaurant,
        navette_aeroport,
        spa_bien_etre,
        distance_aeroport_km || null,
        duree_trajet_aeroport_min || null,
        heure_checkin,
        heure_checkout,
        devise_principale,
        req.user.id,
      ]
    );
    await logAction(req, 'hotels', 'INSERT', `Création de l'hôtel "${nom_hotel}"`);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur lors de la création de l\'hôtel' });
  }
};

// ====================== MODIFIER UN HÔTEL ======================
const updateHotel = async (req, res) => {
  const hotelId = parseInt(req.params.id, 10);
  const {
    nom_hotel,
    type_hebergement,
    categorie,
    ville,
    region,
    adresse,
    telephone,
    email,
    site_web,
    description,
    wifi,
    piscine,
    parking,
    climatisation,
    restaurant,
    navette_aeroport,
    spa_bien_etre,
    distance_aeroport_km,
    duree_trajet_aeroport_min,
    heure_checkin,
    heure_checkout,
    devise_principale,
    is_active,
  } = req.body;

  try {
    const typeClean = (type_hebergement || 'Hotel')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    const catValue =
      categorie !== '' && categorie !== null && categorie !== undefined
        ? parseInt(categorie, 10)
        : null;

    const distValue =
      distance_aeroport_km !== '' && distance_aeroport_km !== null && distance_aeroport_km !== undefined
        ? parseFloat(distance_aeroport_km)
        : null;

    const dureeValue =
      duree_trajet_aeroport_min !== '' && duree_trajet_aeroport_min !== null && duree_trajet_aeroport_min !== undefined
        ? parseInt(duree_trajet_aeroport_min, 10)
        : null;

    const result = await pool.query(
      `UPDATE hotels SET
        nom_hotel = $1,
        type_hebergement = $2,
        categorie = $3,
        ville = $4,
        region = $5,
        adresse = $6,
        telephone = $7,
        email = $8,
        site_web = $9,
        description = $10,
        wifi = $11,
        piscine = $12,
        parking = $13,
        climatisation = $14,
        restaurant = $15,
        navette_aeroport = $16,
        spa_bien_etre = $17,
        distance_aeroport_km = $18,
        duree_trajet_aeroport_min = $19,
        heure_checkin = $20,
        heure_checkout = $21,
        devise_principale = $22,
        is_active = COALESCE($23, is_active)
      WHERE id = $24
      RETURNING *`,
      [
        nom_hotel?.trim(),
        typeClean,
        Number.isNaN(catValue) ? null : catValue,
        ville?.trim(),
        region || null,
        adresse || null,
        telephone || null,
        email || null,
        site_web || null,
        description || null,
        Boolean(wifi),
        Boolean(piscine),
        Boolean(parking),
        Boolean(climatisation),
        Boolean(restaurant),
        Boolean(navette_aeroport),
        Boolean(spa_bien_etre),
        Number.isNaN(distValue) ? null : distValue,
        Number.isNaN(dureeValue) ? null : dureeValue,
        heure_checkin || '14:00',
        heure_checkout || '11:00',
        devise_principale || 'EUR',
        is_active !== undefined ? Boolean(is_active) : null,
        hotelId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Hôtel introuvable' });
    }
 await logAction(req, 'hotels', 'UPDATE', `Modification de l'hôtel "${nom_hotel}" (ID #${req.params.id})`);

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erreur SQL updateHotel :', error);
    res.status(500).json({ message: error.message || 'Erreur lors de la modification' });
  }
};

// ====================== SUPPRIMER UN HÔTEL ======================
const deleteHotel = async (req, res) => {
  try {
    const { id } = req.params;

    // Soft delete (recommandé)
    const result = await pool.query(
      `UPDATE hotels SET is_active = false WHERE id = $1 RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Hôtel non trouvé' });
    }
 
await logAction(req, 'hotels', 'DELETE', `Suppression de l'hôtel ID #${req.params.id}`);
    res.json({ message: 'Hôtel supprimé avec succès' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur lors de la suppression' });
  }
};

module.exports = {
  getAllHotels,
  getHotelById,
  createHotel,
  updateHotel,
  deleteHotel,
};