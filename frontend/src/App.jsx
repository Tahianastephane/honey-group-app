import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Register from './pages/Register';
import Hotels from './pages/Hotels';
import Rooms from './pages/Rooms';
import ClientPortal from './pages/ClientPortal';
import Reservations from './pages/Reservations';
import Clients from './pages/Clients';
import Photos from './pages/Photos';
import Reviews from './pages/Reviews';
import Disponibilites from './pages/Disponibilites';
import Promotions from './pages/Promotions';
import Activites from './pages/Activites';
import Historique from './pages/Historique';

// Protège le Dashboard : uniquement Admin et Forfaitiste
function PrivateRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Chargement...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Si un client connecté tente d'accéder au Dashboard, il est redirigé vers le catalogue
  if (!['admin', 'forfaitiste'].includes(user.role)) {
    return <Navigate to="/catalogue" replace />;
  }

  return children;
}

// Protège les routes réservées exclusivement à l'Admin (gestion des comptes staff)
function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return user.role === 'admin' ? children : <Navigate to="/dashboard" replace />;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* ========== Espace Public / Client (aucune connexion requise) ========== */}
          <Route path="/" element={<ClientPortal />} />
          <Route path="/catalogue" element={<ClientPortal />} />

          {/* ========== Routes publiques (Authentification) ========== */}
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* ========== Routes protégées (Dashboard Admin & Forfaitiste) ========== */}
          <Route
            element={
              <PrivateRoute>
                <Layout />
              </PrivateRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/hotels" element={<Hotels />} />
            <Route path="/rooms" element={<Rooms />} />
            <Route path="/reservations" element={<Reservations />} />
            <Route path="/clients" element={<Clients />} />
            <Route path="/Photos" element={<Photos />} />
            <Route path="/Reviews" element={<Reviews />} />
            <Route path="/Disponibilites" element={<Disponibilites />} />
            <Route path="/promotions" element={<Promotions />} /> 
            <Route path="/activites" element={<Activites />} />
            <Route path="/historique" element={<Historique />} />
            <Route
              path="/users"
              element={
                <AdminRoute>
                  <Register />
                </AdminRoute>
              }
            />
          </Route>

          {/* Redirection par défaut */}
          <Route path="*" element={<Navigate to="/catalogue" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
