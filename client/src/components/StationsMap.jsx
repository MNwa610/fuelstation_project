import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function StationsMap({ stations, userPoint }) {
  const container = useRef(null);
  const [map, setMap] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    let instance;
    function initialize() {
      const maps = window.ymaps;
      if (!maps) return;
      clearInterval(timer);
      maps.ready(() => {
        if (!active) return;
        instance = new maps.Map(container.current, { center: [55.75, 37.62], zoom: 10 });
        setMap(instance);
      });
    }
    const timer = setInterval(initialize, 200);
    initialize();
    return () => {
      active = false;
      clearInterval(timer);
      instance?.destroy();
    };
  }, []);

  useEffect(() => {
    if (!map) return;
    const maps = window.ymaps;
    const markers = new maps.GeoObjectCollection();
    for (const station of stations) {
      const mark = new maps.Placemark([station.lat, station.lng],
        { hintContent: station.name }, { preset: "islands#blueIcon" });
      mark.events.add("click", () => navigate(`/stations/${station.id}`));
      markers.add(mark);
    }
    map.geoObjects.removeAll();
    map.geoObjects.add(markers);
    if (userPoint) {
      map.geoObjects.add(new maps.Placemark([userPoint.lat, userPoint.lng],
        { hintContent: "Ваше местоположение" }, { preset: "islands#redCircleDotIcon" }));
    }
    if (stations.length === 1) {
      map.setCenter([stations[0].lat, stations[0].lng], 13);
    } else if (stations.length > 1) {
      map.setBounds(markers.getBounds(), { checkZoomRange: true, zoomMargin: 36 });
    }
  }, [map, navigate, stations, userPoint]);

  return <div ref={container} className="map" aria-label="Карта заправок" />;
}
