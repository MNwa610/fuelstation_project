import { useState } from "react";
import { updateStationFuel } from "../api/stationFuels.js";

const statuses = ["AVAILABLE", "LOW", "OUT"];

export default function AdminFuelRow({ station, fuel, onSaved }) {
  const [status, setStatus] = useState(fuel.status);
  const [currentLiters, setCurrentLiters] = useState(fuel.currentLiters);
  const [price, setPrice] = useState(fuel.price);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function save() {
    setError(null);
    if (currentLiters === "" || price === "") {
      setError("Укажите остаток и цену.");
      return;
    }
    const changes = {};
    if (status !== fuel.status) changes.status = status;
    if (Number(currentLiters) !== fuel.currentLiters) changes.currentLiters = Number(currentLiters);
    if (Number(price) !== fuel.price) changes.price = Number(price);
    if (!Object.keys(changes).length) return;

    setBusy(true);
    try {
      const saved = await updateStationFuel(fuel.id, changes);
      setStatus(saved.status);
      setCurrentLiters(saved.currentLiters);
      setPrice(saved.price);
      onSaved(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <tr>
      <td>{station.name}</td>
      <td>{fuel.fuelType.name}</td>
      <td>
        <select aria-label="Статус" disabled={busy} value={status} onChange={(e) => setStatus(e.target.value)}>
          {statuses.map((value) => <option key={value}>{value}</option>)}
        </select>
      </td>
      <td>
        <input aria-label="Литры" type="number" min="0" max={fuel.capacityLiters} step="any"
          disabled={busy} value={currentLiters} onChange={(e) => setCurrentLiters(e.target.value)} />
      </td>
      <td>
        <input aria-label="Цена" type="number" min="0.01" step="0.01"
          disabled={busy} value={price} onChange={(e) => setPrice(e.target.value)} />
      </td>
      <td>
        <button type="button" onClick={save} disabled={busy}>Сохранить</button>
        {error && <div className="table-error" role="alert">{error}</div>}
      </td>
    </tr>
  );
}
