import { useEffect, useState } from "react";
import { fetchMe } from "../api/auth.js";
import { AuthContext } from "../hooks/useAuth.js";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setReady(true);
      return;
    }

    const controller = new AbortController();
    const sameSession = () => !controller.signal.aborted && localStorage.getItem("token") === token;
    fetchMe(controller.signal)
      .then((profile) => { if (sameSession()) setUser(profile); })
      .catch((error) => {
        if (sameSession() && [401, 404].includes(error.status)) localStorage.removeItem("token");
      })
      .finally(() => { if (!controller.signal.aborted) setReady(true); });
    return () => controller.abort();
  }, []);

  function setSession(token, nextUser) {
    localStorage.setItem("token", token);
    setUser(nextUser);
  }

  function logout() {
    localStorage.removeItem("token");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, ready, setSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
