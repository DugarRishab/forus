import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoadingScreen from './components/LoadingScreen';
import AppLock from './components/AppLock';


// Pages
import Login from './pages/auth/Login';
import Verify from './pages/auth/Verify';
import Dashboard from './pages/Dashboard';
import Chat from './pages/Chat';
import Letters from './pages/Letters';
import Calendar from './pages/Calendar';
import Gallery from './pages/Memories';
import Memories from './pages/Memories';
import Stories from './pages/Stories';
import Todos from './pages/Todos';
import Settings from './pages/Settings';
import Profile from './pages/Profile';

// Protected route wrapper
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return <LoadingScreen />;
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace />;
  }
  
  return children;
}

// Public route (redirect if authenticated)
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return <LoadingScreen />;
  }
  
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  
  return children;
}

export default function App() {
  return (
    <Routes>
      {/* Auth routes */}
      <Route path="/auth/login" element={
        <PublicRoute>
          <Login />
        </PublicRoute>
      } />
      <Route path="/auth/verify" element={<Verify />} />
      
      {/* Protected routes with layout */}
      <Route path="/" element={
        <ProtectedRoute>
          <AppLock>
            <Layout />
          </AppLock>
        </ProtectedRoute>
      }>
        <Route index element={<Dashboard />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="chat" element={<Chat />} />
        <Route path="letters" element={<Letters />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="memories" element={<Memories />} />
        <Route path="gallery" element={<Memories />} />
        <Route path="stories" element={<Stories />} />
        <Route path="todos" element={<Todos />} />
        <Route path="settings" element={<Settings />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      
      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
