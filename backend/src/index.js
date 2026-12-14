const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 5000;
const path = require('path');
const hotelsRoutes = require('./routes/hotels');
const aiRoutes = require('./routes/ai');
const roomRoutes = require('./routes/rooms');
const publicRoutes = require('./routes/public');
 
app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.get('/', (req, res) => {
  res.json({ message: 'Honey Group API is running' });
});
app.use('/api/hotels', hotelsRoutes);
app.use('/api/ai', aiRoutes);
// Servir les fichiers uploadés
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
  
// Route Chambre&Tarifs
app.use('/api/rooms', roomRoutes);

// Route Public
app.use('/api/public', publicRoutes);

// Photo
app.use('/api/photos', require('./routes/photos'));

// View 
app.use('/api/reviews', require('./routes/reviews'));

// Dispo
app.use('/api/disponibilites', require('./routes/disponibilites'));

app.use('/api/promotions', require('./routes/promotions'));

app.use('/api/activites', require('./routes/activites'));

app.use('/api/historique', require('./routes/historique'));

const auth = require('./middlewares/auth');
const { getDashboardStats } = require('./controllers/dashboardController');
app.get('/api/dashboard/stats', auth(['admin', 'forfaitiste']), getDashboardStats);

const reservationRoutes = require('./routes/reservations');
app.use('/api/reservations', reservationRoutes);




app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});