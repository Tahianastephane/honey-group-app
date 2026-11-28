const pool = require('../config/db');

const getPhotosByHotel = async (req, res) => {
  const { hotel_id } = req.query;
  try {
    let query = `
      SELECT p.*, h.nom_hotel
      FROM hotel_photos p
      JOIN hotels h ON h.id = p.hotel_id
    `;
    const params = [];
    if (hotel_id) {
      query += ' WHERE p.hotel_id = $1';
      params.push(parseInt(hotel_id, 10));
    }
    query += ' ORDER BY p.est_principale DESC, p.created_at DESC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur getPhotosByHotel :', error);
    res.status(500).json({ message: 'Erreur chargement des photos' });
  }
};

const uploadHotelPhoto = async (req, res) => {
  const { hotel_id, legende, est_principale } = req.body;

  try {
    if (!hotel_id || !req.file) {
      return res.status(400).json({ message: 'Veuillez choisir un hôtel et un fichier image.' });
    }

    const hotelIdInt = parseInt(hotel_id, 10);
    const isMain = est_principale === 'true' || est_principale === true;

    if (isMain) {
      await pool.query('UPDATE hotel_photos SET est_principale = false WHERE hotel_id = $1', [hotelIdInt]);
    }

    const urlPhoto = `/uploads/${req.file.filename}`;
    const result = await pool.query(
      `INSERT INTO hotel_photos (hotel_id, url_photo, legende, est_principale)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [hotelIdInt, urlPhoto, legende || null, isMain]
    );

    res.status(201).json(result.rows.at(0));
  } catch (error) {
    console.error('Erreur uploadHotelPhoto :', error);
    res.status(500).json({ message: 'Erreur lors de l\'ajout de la photo' });
  }
};

const setMainPhoto = async (req, res) => {
  const photoId = parseInt(req.params.id, 10);
  try {
    const photoRes = await pool.query('SELECT hotel_id FROM hotel_photos WHERE id = $1', [photoId]);
    if (photoRes.rows.length === 0) return res.status(404).json({ message: 'Photo introuvable' });

    const hotelId = photoRes.rows.at(0).hotel_id;
    await pool.query('UPDATE hotel_photos SET est_principale = false WHERE hotel_id = $1', [hotelId]);
    await pool.query('UPDATE hotel_photos SET est_principale = true WHERE id = $1', [photoId]);

    res.json({ message: 'Photo principale mise à jour' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur mise à jour photo principale' });
  }
};

const deletePhoto = async (req, res) => {
  const photoId = parseInt(req.params.id, 10);
  try {
    await pool.query('DELETE FROM hotel_photos WHERE id = $1', [photoId]);
    res.json({ message: 'Photo supprimée' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur suppression photo' });
  }
};

module.exports = { getPhotosByHotel, uploadHotelPhoto, setMainPhoto, deletePhoto };
