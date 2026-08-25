import { Navigate } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import { Layout } from "./Layout";

export function ProtectedRoute() {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return <Layout />;
}
