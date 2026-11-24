import { useEffect, useRef, useState } from "react";
import { geocode, reverseGeocode } from "../api/maps.js";
import { getCurrentPosition } from "../utils/geo.js";
import AddressField from "./AddressField.jsx";

export default function StationLocation({ onPosition }) {
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const active = useRef(null);

  async function resolvePosition(automatic) {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    setBusy(true);
    setNotice("");
    try {
      if (automatic) {
        const point = await getCurrentPosition();
        if (signal.aborted) return;
        onPosition(point);
        const result = await reverseGeocode([point.lat, point.lng], signal).catch(() => null);
        if (!signal.aborted) setAddress(result?.address ?? "Текущее местоположение");
      } else {
        const [lat, lng] = await geocode(address.trim(), signal);
        if (!signal.aborted) onPosition({ lat, lng });
      }
    } catch {
      if (!signal.aborted) setNotice(automatic
        ? "Не удалось определить местоположение. Введите адрес вручную."
        : "Не удалось найти адрес. Уточните улицу и номер дома.");
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }

  useEffect(() => {
    resolvePosition(true);
    return () => active.current?.abort();
  }, []);

  function changeAddress(value) {
    active.current?.abort();
    setBusy(false);
    setNotice("");
    setAddress(value);
    onPosition(null);
  }

  return (
    <form className="location-form" onSubmit={(event) => { event.preventDefault(); resolvePosition(false); }}>
      <AddressField id="catalog-location" label="Где вы находитесь" value={address} onChange={changeAddress} />
      <button className="btn-small" disabled={busy || address.trim().length < 3}>Найти ближайшие</button>
      <button type="button" className="btn-small" onClick={() => resolvePosition(true)}>Моё местоположение</button>
      {busy && <span role="status">Определяем местоположение…</span>}
      {notice && <span className="table-error" role="status">{notice}</span>}
    </form>
  );
}
