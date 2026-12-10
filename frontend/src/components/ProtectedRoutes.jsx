import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

const AuthSpinner = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <div className="h-9 w-9 animate-spin rounded-full border-2 border-gold border-t-transparent" />
  </div>
);

export const ProtectedCustomerRoute = () => {
  const { customer, customerLoading } = useAuth();
  const location = useLocation();

  if (customerLoading) return <AuthSpinner />;
  if (!customer) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  return <Outlet />;
};

export const ProtectedAdminRoute = () => {
  const { admin, adminLoading } = useAuth();

  if (adminLoading) return <AuthSpinner />;
  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }
  return <Outlet />;
};
