import { useEffect, useState } from "react";
import { suggestAddresses } from "../api/maps.js";

export default function AddressField({ id, label, value, onChange }) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    if (query !== value || query.trim().length < 3) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      suggestAddresses(query.trim(), controller.signal)
        .then((items) => {
          if (!controller.signal.aborted) setSuggestions([...new Set(items)]);
        })
        .catch(() => {});
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, value]);

  return (
    <label>
      {label}
      <input
        value={value}
        list={id}
        autoComplete="off"
        onChange={(event) => {
          const next = event.target.value;
          setQuery(suggestions.includes(next) ? "" : next);
          setSuggestions([]);
          onChange(next);
        }}
      />
      <datalist id={id}>
        {query === value && suggestions.map((item) => <option key={item} value={item} />)}
      </datalist>
    </label>
  );
}
