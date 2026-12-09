import { useState } from "react";
import "./App.css";
import AuthPage from "./AuthPage";
import App from "./App";
import PimpinanApp from "./PimpinanApp";
import { logoutUser } from "./services/api";
import { isLeadershipRole } from "./utils/workConfig";

export default function Root() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  const handleLogin = (userData) => {
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    const currentUser = user;
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user");
    setUser(null);
    void logoutUser(currentUser);
  };

  if (!user) {
    return <AuthPage onLogin={handleLogin} />;
  }

  if (isLeadershipRole(user.role)) {
    return <PimpinanApp user={user} onLogout={handleLogout} />;
  }

  return <App onLogout={handleLogout} />;
}
