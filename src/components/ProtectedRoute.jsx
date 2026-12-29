import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { hasActiveSession } from "../utils/api.js";

export default function ProtectedRoute({ role, children }) {
  const { user } = useAuth();
  const location = useLocation();
  let storedUser = null;

  try {
    storedUser = JSON.parse(sessionStorage.getItem("ssp_user") || "null");
  } catch {
    storedUser = null;
  }

  const activeUser = user || storedUser;
  const currentRole = String(activeUser?.role || activeUser?.userRole || "").toLowerCase();
  const expectedRole = String(role || "").toLowerCase();

  if (!activeUser || !hasActiveSession() || (currentRole !== expectedRole && !currentRole.includes(expectedRole))) {
    const loginPath = expectedRole === "admin" || expectedRole === "coordinator" ? "/staff-login" : "/login";
    return <Navigate to={loginPath} replace state={{ next: `${location.pathname}${location.search}`, nextState: location.state }} />;
  }

  return children;
}
