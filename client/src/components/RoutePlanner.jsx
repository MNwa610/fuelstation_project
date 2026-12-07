import { useEffect, useRef, useState } from "react";
import { reverseGeocode } from "../api/maps.js";
import useRoute from "../hooks/useRoute.js";
import { getCurrentPosition } from "../utils/geo.js";
import AddressField from "./AddressField.jsx";
import RouteMap from "./RouteMap.jsx";

export default function RoutePlanner({ station }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(station.address);
  const [coords, setCoords] = useState(null);
  const [locationError, setLocationError] = useState("");
  const location = useRef(null);
  const { route, error } = useRoute(from, coords, to, station);

  async function locateMe() {
    location.current?.abort();
    const controller = new AbortController();
    location.current = controller;
    setLocationError("");
    try {
      const point = await getCurrentPosition();
      if (controller.signal.aborted) return;
      const position = [point.lat, point.lng];
      const result = await reverseGeocode(position, controller.signal);
      if (controller.signal.aborted) return;
      setCoords(position);
      setFrom(result.address);
    } catch {
      if (!controller.signal.aborted) {
        setLocationError("Не удалось определить местоположение. Введите адрес вручную.");
      }
    }
  }

  useEffect(() => {
    locateMe();
    return () => location.current?.abort();
  }, []);

  function changeFrom(value) {
    location.current?.abort();
    setCoords(null);
    setLocationError("");
    setFrom(value);
  }

  return (
    <div className="route-planner">
      <div className="route-inputs">
        <AddressField id="route-from" label="Откуда" value={from} onChange={changeFrom} />
        <AddressField id="route-to" label="Куда" value={to} onChange={setTo} />
        <button type="button" className="btn-small" onClick={locateMe}>Моё местоположение</button>
      </div>
      <p className="hint">Автомобильные маршруты доступны по Москве и ближайшему Подмосковью.</p>
      <RouteMap station={station} route={route} />
      {route && (
        <p>
          {(route.meters / 1000).toLocaleString("ru-RU", { maximumFractionDigits: 2 })} км · {Math.ceil(route.seconds / 60)} мин
          <small> · Маршрут по данным <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a></small>
        </p>
      )}
      {(error || locationError) && <p className="table-error" role="status">{error || locationError}</p>}
    </div>
  );
}
