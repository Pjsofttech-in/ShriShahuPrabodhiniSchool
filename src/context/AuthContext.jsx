import React, { createContext, useContext, useState } from "react";
import { loginUser, getMyProfile, clearExamBrowserCache } from "../services/backendService.js";
import { hasActiveSession, setAuthToken } from "../utils/api.js";

const AuthContext = createContext(null);

function normalizeRole(rawRole) {
  const role = String(rawRole || "student").toLowerCase();
  if (role.includes("admin")) return "admin";
  if (role.includes("coordinator")) return "coordinator";
  return "student";
}

// The JWT lives only in sessionStorage under ssp_token. It is never copied into the saved user object.
function toSessionUser(data) {
  const { token, accessToken, access_token, jwt, message, ...rest } = data || {};
  return {
    ...rest,
    name: rest.name ?? rest.fullName,
    role: normalizeRole(rest.role ?? rest.userRole ?? rest.type),
  };
}

function readSavedUser() {
  try {
    const saved = JSON.parse(sessionStorage.getItem("ssp_user") || "null");
    // An expired or missing token means the saved user is no longer signed in.
    if (!saved || !hasActiveSession()) {
      sessionStorage.removeItem("ssp_user");
      return null;
    }
    return toSessionUser(saved);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSavedUser);

  function saveUser(next) {
    setUser(next);
    sessionStorage.setItem("ssp_user", JSON.stringify(next));
  }

  function persistUser(authResponse) {
    const payload = authResponse?.data ?? authResponse;
    const userData = payload?.user ?? payload?.student ?? payload;

    let token = payload?.token ?? payload?.accessToken ?? payload?.access_token ?? userData?.token;
    if (typeof token === "string") {
      token = token.replace(/^Bearer\s+/i, "").trim();
    }

    if (token && userData) {
      const sessionUser = toSessionUser(userData);
      setAuthToken(token);
      saveUser(sessionUser);
      return { success: true, user: sessionUser };
    }

    return { success: false, message: payload?.message || payload?.error || "Login failed. Please try again." };
  }

  // One login for every role. allowedRoles keeps staff and students on their own login pages.
  async function login(identifier, password, loginMethod, allowedRoles) {
    const value = String(identifier || "").trim();
    const isEmail = loginMethod === "email" || (!loginMethod && value.includes("@"));

    try {
      const response = await loginUser(isEmail ? { email: value, password } : { mobile: value, password });
      const persisted = persistUser(response);
      if (!persisted.success) return persisted;

      if (!allowedRoles.includes(persisted.user.role)) {
        logout();
        return {
          success: false,
          message: allowedRoles.includes("student")
            ? "This is a staff account. Please use the Staff Login page."
            : "This login is for staff only. Students, please use the Student Login page.",
        };
      }

      // Keep what the student typed so later screens can still match by email or mobile.
      const enriched = { ...persisted.user, ...(isEmail ? { email: persisted.user.email ?? value } : { mobile: persisted.user.mobile ?? value }) };
      saveUser(enriched);
      return { ...persisted, user: enriched };
    } catch (error) {
      const data = error?.response?.data;
      const backendMessage = typeof data === "string" ? data : data?.message || data?.error;
      const message = error?.response
        ? backendMessage || "Invalid credentials. Please check your details and try again."
        : "Unable to reach the server. Please check your connection and try again.";
      return { success: false, message };
    }
  }

  function loginStudent(identifier, password, loginMethod) {
    return login(identifier, password, loginMethod, ["student"]);
  }

  function loginStaff(identifier, password, loginMethod) {
    return login(identifier, password, loginMethod, ["admin", "coordinator"]);
  }

  async function refreshProfile() {
    try {
      const profile = await getMyProfile();
      if (profile && typeof profile === "object") {
        // Merge so the role and ids from login are never lost if /me returns fewer fields.
        saveUser(toSessionUser({ ...(user || {}), ...profile, role: user?.role ?? profile.role }));
      }
    } catch (err) {
      if (err?.response?.status === 401) logout();
    }
  }

  function logout() {
    setAuthToken(null);
    setUser(null);
    sessionStorage.removeItem("ssp_user");
    sessionStorage.removeItem("ssp_demo_mode");
    clearExamBrowserCache();
  }

  return (
    <AuthContext.Provider value={{ user, loginStudent, loginStaff, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
