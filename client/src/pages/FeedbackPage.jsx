import { useState } from "react";
import { sendFeedback } from "../api/insights.js";

export default function FeedbackPage() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setResult("");
    try {
      await sendFeedback({
        category: fields.get("category"), rating: Number(fields.get("rating")), message: fields.get("message"),
      });
      form.reset();
      setResult("Спасибо! Отзыв отправлен.");
    } catch (error) {
      setResult(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <h1>Обратная связь</h1>
      <form className="form feedback-form" onSubmit={submit}>
        <label>Тема
          <select name="category">
            <option value="catalog">Каталог и поиск АЗС</option>
            <option value="routing">Маршруты</option>
            <option value="other">Другое</option>
          </select>
        </label>
        <label>Оценка
          <select name="rating" defaultValue="5">
            {[1, 2, 3, 4, 5].map((rating) => <option key={rating}>{rating}</option>)}
          </select>
        </label>
        <label>Комментарий
          <textarea name="message" rows="5" minLength="5" maxLength="1000" required
            placeholder="Что получилось и что стоит улучшить? Не указывайте личные данные." />
        </label>
        <button disabled={busy}>{busy ? "Отправляем…" : "Отправить отзыв"}</button>
        {result && <p role="status">{result}</p>}
      </form>
    </main>
  );
}
