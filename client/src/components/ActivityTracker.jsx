import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { track } from "../api/insights.js";

function publicPage(path) {
  if (path === "/stations") return "catalog";
  if (path.startsWith("/stations/")) return "station";
  if (path === "/feedback") return "feedback";
  return null;
}

export default function ActivityTracker() {
  const { pathname } = useLocation();
  const [consent, setConsent] = useState(() => localStorage.getItem("fuelstation-analytics") === "yes");

  useEffect(() => {
    const page = publicPage(pathname);
    if (!consent || !page) return;
    let started = document.hidden ? null : Date.now();
    const view = setTimeout(() => track("view", page), 0);
    function saveTime() {
      if (started === null) return;
      const seconds = Math.min(1800, Math.floor((Date.now() - started) / 1000));
      if (seconds > 0) track("active_time", page, seconds);
      started = document.hidden ? null : Date.now();
    }
    function onVisibility() {
      saveTime();
      if (!document.hidden) started = Date.now();
    }
    const timer = setInterval(saveTime, 30000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", saveTime);
    return () => {
      clearTimeout(view);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", saveTime);
      saveTime();
    };
  }, [consent, pathname]);

  function toggle(event) {
    const checked = event.target.checked;
    localStorage.setItem("fuelstation-analytics", checked ? "yes" : "no");
    if (!checked) sessionStorage.removeItem("fuelstation-session");
    setConsent(checked);
  }

  return (
    <footer className="page analytics-settings">
      <label><input type="checkbox" checked={consent} onChange={toggle} /> Разрешить обезличенную аналитику</label>
      <p>Передаются тип страницы, действия и время просмотра. Адреса и координаты не записываются.</p>
    </footer>
  );
}
