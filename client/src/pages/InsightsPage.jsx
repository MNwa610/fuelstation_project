import { useEffect, useState } from "react";
import { fetchInsights } from "../api/insights.js";

const pages = { catalog: "Каталог", station: "Карточка АЗС", feedback: "Обратная связь" };
const categories = { catalog: "Каталог", routing: "Маршруты", other: "Другое" };

export default function InsightsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetchInsights(controller.signal).then(setData).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, []);

  if (error || !data) return <p className="page" role="status">{error || "Загрузка…"}</p>;

  function count(event, page) {
    return data.activity.filter((row) => row.event === event && (!page || row.page === page))
      .reduce((sum, row) => sum + row._count._all, 0);
  }
  const activeSeconds = data.activity.reduce((sum, row) => sum + (row._sum.seconds ?? 0), 0);

  return (
    <main className="page">
      <h1>Активность и отзывы за 7 дней</h1>
      <p>Сеансы с согласием: {data.sessions}. Активное время: {Math.round(activeSeconds / 60)} мин.</p>
      <h2>Просмотры страниц</h2>
      <ul>{Object.entries(pages).map(([id, label]) => <li key={id}>{label}: {count("view", id)}</li>)}</ul>
      <p>Мобильные просмотры: {data.activity.filter((row) => row.event === "view" && row.device === "mobile")
        .reduce((sum, row) => sum + row._count._all, 0)} из {count("view")}.</p>
      <p>Маршруты: {count("route_ready")} построено, {count("route_failed")} ошибок.</p>
      <h2>Последние отзывы</h2>
      <p>Средняя оценка: {data.averageRating?.toFixed(1) ?? "пока нет оценок"}</p>
      <ul>{data.categories.map((row) => <li key={row.category}>{categories[row.category]}: {row._count._all}</li>)}</ul>
      {data.feedback.length === 0 && <p>За неделю отзывов пока нет.</p>}
      {data.feedback.map((item) => (
        <article className="station-card" key={item.id}>
          <strong>{categories[item.category]} · {item.rating}/5</strong>
          <p>{item.message}</p>
          <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString("ru-RU")}</time>
        </article>
      ))}
    </main>
  );
}
