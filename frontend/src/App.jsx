import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import { ToastProvider } from './components/Toast';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSpinner from './components/LoadingSpinner';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Scenario from './pages/Scenario';
import Admin from './pages/Admin';
import RiskCheck from './pages/RiskCheck';
import ReportPhish from './pages/ReportPhish';
import Profile from './pages/Profile';
import Assistant from './pages/Assistant';
import RealEmailAnalysis from './pages/RealEmailAnalysis';

function ProtectedRoute({ children, adminOnly }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading"><LoadingSpinner size="large" /></div>;
  if (!user) return <Navigate to="/login" />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/" />;
  return children;
}

function Nav() {
  const { user, logout } = useAuth();
  if (!user) return null;

  return (
    <nav className="nav">
      <Link to="/" className="logo">
        PhishLens
      </Link>
      <div className="nav-links">
        <Link to="/">Dashboard</Link>
        <Link to="/scenario">Training</Link>
        <Link to="/risk">Risk Check</Link>
        <Link to="/analyze">Analyze Email</Link>
        <Link to="/assistant">AI Copilot</Link>
        <Link to="/report">Report</Link>
        {user.role === 'admin' && <Link to="/admin">Admin</Link>}
        <Link to="/profile">Profile</Link>
        <button className="logout-btn" onClick={logout}>
          Logout
        </button>
      </div>
    </nav>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <a href="#main-content" className="skip-to-main">Skip to main content</a>
            <Nav />
            <main id="main-content">
              <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/scenario"
                element={
                  <ProtectedRoute>
                    <Scenario />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/risk"
                element={
                  <ProtectedRoute>
                    <RiskCheck />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analyze"
                element={
                  <ProtectedRoute>
                    <RealEmailAnalysis />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/report"
                element={
                  <ProtectedRoute>
                    <ReportPhish />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute adminOnly>
                    <Admin />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assistant"
                element={
                  <ProtectedRoute>
                    <Assistant />
                  </ProtectedRoute>
                }
              />
            </Routes>
            </main>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
