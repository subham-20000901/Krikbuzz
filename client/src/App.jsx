import { lazy, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Spinner from './components/common/Spinner';
import { loadCurrentUser } from './features/auth/authSlice';
import Home from './pages/Home';

const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const Login = lazy(() => import('./pages/Login'));
const MatchDetails = lazy(() => import('./pages/MatchDetails'));
const Signup = lazy(() => import('./pages/Signup'));

function RequireAuth({ children, adminOnly = false }) {
  const { user, token } = useSelector((state) => state.auth);
  const location = useLocation();
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (adminOnly && user && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  const dispatch = useDispatch();
  const { token, user, status } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token && !user) dispatch(loadCurrentUser());
  }, [dispatch, token, user]);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="/match/:matchId" element={<MatchDetails />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route
          path="/admin"
          element={
            status === 'loading' && token && !user ? (
              <Spinner label="Verifying session..." />
            ) : (
              <RequireAuth adminOnly>
                <AdminDashboard />
              </RequireAuth>
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
