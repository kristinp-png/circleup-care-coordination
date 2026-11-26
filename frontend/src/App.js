import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner';

// Pages
import SplashScreen from './pages/SplashScreen';
import AuthPage from './pages/AuthPage';
import OnboardingTutorial from './pages/OnboardingTutorial';
import Dashboard from './pages/Dashboard';
import CircleManagement from './pages/CircleManagement';
import CircleDetail from './pages/CircleDetail';
import ResourceLibrary from './pages/ResourceLibrary';
import NotificationsPage from './pages/NotificationsPage';
import IntegrationsPage from './pages/IntegrationsPage';
import MedicalProvidersPage from './pages/MedicalProvidersPage';
import CalendarPage from './pages/CalendarPage';
import EmergencyPlanPage from './pages/EmergencyPlanPage';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
export const AuthContext = React.createContext();

// Protected Route
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/auth" replace />;
  }
  return children;
};

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(response.data);
      
      // Check if user needs onboarding
      const hasSeenOnboarding = localStorage.getItem('hasSeenOnboarding');
      if (!hasSeenOnboarding) {
        setShowOnboarding(true);
      }
    } catch (error) {
      console.error('Failed to fetch user:', error);
      localStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  };

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('hasSeenOnboarding');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-600"></div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, fetchUser }}>
      <BrowserRouter>
        <div className="App min-h-screen">
          <Toaster position="top-right" richColors />
          
          {showOnboarding && user && (
            <OnboardingTutorial onComplete={() => {
              setShowOnboarding(false);
              localStorage.setItem('hasSeenOnboarding', 'true');
            }} />
          )}
          
          <Routes>
            <Route path="/" element={!user ? <SplashScreen /> : <Navigate to="/dashboard" replace />} />
            <Route path="/auth" element={!user ? <AuthPage /> : <Navigate to="/dashboard" replace />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/circles"
              element={
                <ProtectedRoute>
                  <CircleManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/circles/:circleId"
              element={
                <ProtectedRoute>
                  <CircleDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/resources"
              element={
                <ProtectedRoute>
                  <ResourceLibrary />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/circles/:circleId/integrations"
              element={
                <ProtectedRoute>
                  <IntegrationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/circles/:circleId/medical-providers"
              element={
                <ProtectedRoute>
                  <MedicalProvidersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/circles/:circleId/calendar"
              element={
                <ProtectedRoute>
                  <CalendarPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/circles/:circleId/emergency-plan"
              element={
                <ProtectedRoute>
                  <EmergencyPlanPage />
                </ProtectedRoute>
              }
            />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}

export default App;
export { API, BACKEND_URL };