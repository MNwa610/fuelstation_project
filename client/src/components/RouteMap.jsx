import { useEffect, useRef, useState } from "react";

export default function RouteMap({ station, route }) {
  const container = useRef(null);
  const map = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    function initialize() {
      if (!window.ymaps) return;
      clearInterval(interval);
      window.ymaps.ready(() => {
        if (!active) return;
        map.current = new window.ymaps.Map(container.current, {
          center: [station.lat, station.lng], zoom: 12,
        });
        setReady(true);
      });
    }
    const interval = setInterval(initialize, 200);
    initialize();
    return () => {
      active = false;
      clearInterval(interval);
      if (map.current) map.current.destroy();
      map.current = null;
    };
  }, [station.lat, station.lng]);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    window.ymaps.ready(() => {
      if (!active || !map.current) return;
      const { geoObjects } = map.current;
      geoObjects.removeAll();
      geoObjects.add(new window.ymaps.Placemark([station.lat, station.lng]));
      if (!route) return;
      const line = new window.ymaps.Polyline(route.points, {}, {
        strokeColor: "#2563eb", strokeWidth: 5,
      });
      geoObjects.add(line);
      map.current.setBounds(line.geometry.getBounds(), { checkZoomRange: true, zoomMargin: 32 });
    });
    return () => { active = false; };
  }, [ready, route, station.lat, station.lng]);

  return <div ref={container} className="route-map" aria-label="Карта маршрута" />;
}
