import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { Box, CircularProgress } from '@mui/material';

// Layouts
import AdminLayout from './components/Layout/AdminLayout';
import ClientLayout from './components/Layout/ClientLayout';

// Auth
import LoginPage from './pages/auth/LoginPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';

// Landing
import LandingPage from './pages/LandingPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import MembersPage from './pages/admin/MembersPage';
import MemberDetailPage from './pages/admin/MemberDetailPage';
import PlansPage from './pages/admin/PlansPage';
import PaymentsPage from './pages/admin/PaymentsPage';
import ClassesPage from './pages/admin/ClassesPage';
import CheckinsPage from './pages/admin/CheckinsPage';
import CreateStaffPage from './pages/admin/CreateStaffPage';
import SupportPage from './pages/admin/SupportPage';
import BannersPage from './pages/admin/BannersPage';

// Client Pages
import ClientDashboard from './pages/client/ClientDashboard';
import ClientPayments from './pages/client/ClientPayments';
import ClientProfile from './pages/client/ClientProfile';
import ClientHelp from './pages/client/ClientHelp';

const LoadingScreen = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', bgcolor: '#0B0A0F' }}>
    <CircularProgress sx={{ color: '#FFC107' }} size={48} />
  </Box>
);

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'Member' ? '/client' : '/admin'} />;
  }
  return children;
};

function App() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  return (
    <Routes>
      {/* Landing Page */}
      <Route path="/" element={user ? <Navigate to={user.role === 'Member' ? '/client' : '/admin'} /> : <LandingPage />} />

      {/* Auth Routes */}
      <Route path="/login" element={user ? <Navigate to={user.role === 'Member' ? '/client' : '/admin'} /> : <LoginPage />} />
      <Route path="/forgot-password" element={user ? <Navigate to={user.role === 'Member' ? '/client' : '/admin'} /> : <ForgotPasswordPage />} />

      {/* Admin Routes */}
      <Route path="/admin" element={
        <ProtectedRoute allowedRoles={['SuperAdmin', 'RegionalManager', 'BranchManager', 'Trainer', 'FrontDesk']}>
          <AdminLayout />
        </ProtectedRoute>
      }>
        <Route index element={<AdminDashboard />} />
        <Route path="members" element={<MembersPage />} />
        <Route path="members/:id" element={<MemberDetailPage />} />
        <Route path="plans" element={<PlansPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="classes" element={<ClassesPage />} />
        <Route path="checkins" element={<CheckinsPage />} />
        <Route path="staff" element={<CreateStaffPage />} />
        <Route path="banners" element={<BannersPage />} />
        <Route path="support" element={<SupportPage />} />
      </Route>

      {/* Client Routes */}
      <Route path="/client" element={
        <ProtectedRoute allowedRoles={['Member']}>
          <ClientLayout />
        </ProtectedRoute>
      }>
        <Route index element={<ClientDashboard />} />
        <Route path="payments" element={<ClientPayments />} />
        <Route path="profile" element={<ClientProfile />} />
        <Route path="help" element={<ClientHelp />} />
      </Route>

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default App;
