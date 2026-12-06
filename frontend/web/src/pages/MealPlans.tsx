import { useEffect, useState } from "react";
import {
  createMealPlan,
  deleteMealPlan,
  getMealPlans,
  type MealPlan,
} from "../api/mealPlans";
import { Link } from "react-router-dom";

export default function MealPlans() {
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function loadMealPlans() {
    try {
      setError("");
      const data = await getMealPlans();
      setMealPlans(data);
    } catch {
      setError("Impossible de charger les menus.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadMealPlans();
  }, []);

  async function handleSubmit() {
    if (!startDate || !endDate) {
      setError("Veuillez renseigner les deux dates.");
      return;
    }

    if (endDate < startDate) {
      setError("La date de fin doit être postérieure à la date de début.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      await createMealPlan({
        title: title.trim() || null,
        start_date: startDate,
        end_date: endDate,
      });

      setTitle("");
      setStartDate("");
      setEndDate("");
      await loadMealPlans();
    } catch {
      setError("Impossible de créer ce menu.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(mealPlanId: string) {
    if (!window.confirm("Supprimer ce menu ?")) return;

    try {
      await deleteMealPlan(mealPlanId);
      setMealPlans((current) =>
        current.filter((mealPlan) => mealPlan.id !== mealPlanId),
      );
    } catch {
      setError("Impossible de supprimer ce menu.");
    }
  }

  return (
    <main>
      <h1>Mes menus</h1>
      <p>Organise tes repas et planifie ta semaine.</p>

      <section>
        <h2>Créer un menu</h2>

        <label htmlFor="title">Nom du menu</label>
        <input
          id="title"
          type="text"
          maxLength={120}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Ex. : Ma semaine"
        />

        <label htmlFor="start-date">Date de début</label>
        <input
          id="start-date"
          type="date"
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
          required
        />

        <label htmlFor="end-date">Date de fin</label>
        <input
          id="end-date"
          type="date"
          min={startDate || undefined}
          value={endDate}
          onChange={(event) => setEndDate(event.target.value)}
          required
        />

        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Création..." : "Créer le menu"}
        </button>
      </section>

      {error && <p role="alert">{error}</p>}
      {isLoading && <p>Chargement des menus...</p>}

      {!isLoading && mealPlans.length === 0 && (
        <p>Tu n'as pas encore créé de menu.</p>
      )}

      <section>
        {mealPlans.map((mealPlan) => (
          <article key={mealPlan.id}>
            <h2>
              <Link to={`/meal-plans/${mealPlan.id}`}>
                {mealPlan.title || "Menu sans titre"}
              </Link>
            </h2>
            <p>
              Du {mealPlan.start_date} au {mealPlan.end_date}
            </p>
            <button
              type="button"
              onClick={() => void handleDelete(mealPlan.id)}
            >
              Supprimer
            </button>
          </article>
        ))}
      </section>
    </main>
  );
}