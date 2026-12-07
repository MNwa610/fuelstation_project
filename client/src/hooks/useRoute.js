import { track } from "../api/insights.js";
import { useEffect, useRef, useState } from "react";
import { fetchRoute, geocode } from "../api/maps.js";

export default function useRoute(fromText, fromCoords, toText, station) {
  const [route, setRoute] = useState(null);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  useEffect(() => {
    const id = ++requestId.current;
    setRoute(null);
    setError("");
    const from = fromText.trim();
    const to = toText.trim();
    if ((!from && !fromCoords) || !to) return;

    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const [start, end] = await Promise.all([
          fromCoords ?? geocode(from, signal),
          to === station.address.trim() ? [station.lat, station.lng] : geocode(to, signal),
        ]);
        const nextRoute = await fetchRoute(start, end, signal);
        if (nextRoute.points.length < 2) throw new Error("Нет линии маршрута");
        if (id === requestId.current) {
          setRoute(nextRoute);
          track("route_ready", "station");
        }
      } catch (failure) {
        if (id === requestId.current) {
          track("route_failed", "station");
          setError([502, 503].includes(failure.status)
            ? "Сервис маршрутов временно недоступен."
            : failure.status === 422 ? failure.message : "Не удалось построить маршрут. Проверьте адреса.");
        }
      }
    }, 600);
    return () => {
      requestId.current++;
      clearTimeout(timer);
      controller.abort();
    };
  }, [fromText, fromCoords, toText, station]);

  return { route, error };
}
