import { useEffect, useMemo, useState } from "react";
import { fetchStations } from "../api/stations.js";
import FilterPanel from "../components/FilterPanel.jsx";
import StationCard from "../components/StationCard.jsx";
import StationsMap from "../components/StationsMap.jsx";
import { filterStations, uniqueFuelTypes } from "../utils/filterStations.js";
import StationLocation from "../components/StationLocation.jsx";
import { distanceKm } from "../utils/geo.js";

export default function StationsPage() {
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userPoint, setUserPoint] = useState(null);
  const [filters, setFilters] = useState({
    fuelType: "",
    status: "",
    address: "",
    radiusKm: "",
  });

  useEffect(() => {
    fetchStations()
      .then(setStations)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const matches = filterStations(stations, filters, userPoint);
    if (!userPoint) return matches;
    return matches
      .map((station) => ({ ...station, distance: distanceKm(userPoint, station) }))
      .sort((a, b) => a.distance - b.distance);
  }, [stations, filters, userPoint]);

  if (loading) return <p className="message">Загрузка заправок…</p>;
  if (error) return <p className="message error">{error}</p>;

  return (
    <div className="page">
      <h1>Заправки Москвы</h1>
      <StationLocation onPosition={setUserPoint} />
      <p className="subtitle">Найдено: {filtered.length}{userPoint && " · Сначала ближайшие"}</p>
      <FilterPanel
        fuelTypes={uniqueFuelTypes(stations)}
        filters={filters}
        onChange={setFilters}
        hasLocation={Boolean(userPoint)}
      />
      <StationsMap stations={filtered} userPoint={userPoint} />
      <ul className="station-list">
        {filtered.map((station) => (
          <StationCard key={station.id} station={station} />
        ))}
      </ul>
    </div>
  );
}
