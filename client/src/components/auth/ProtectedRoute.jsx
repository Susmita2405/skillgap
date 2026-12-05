import {
  Navigate,
  Outlet,
  useLocation
} from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";

import LoadingScreen from "../ui/LoadingScreen.jsx";

function ProtectedRoute({ children }) {
  const {
    isAuthenticated,
    loading
  } = useAuth();

  const location =
    useLocation();

  if (loading) {
    return (
      <LoadingScreen />
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location
        }}
      />
    );
  }

  return children || (
    <Outlet />
  );
}

export default ProtectedRoute;