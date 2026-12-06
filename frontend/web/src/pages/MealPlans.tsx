import { getErrorMessage } from "../api/errorMessage";

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  createMealPlan,
  deleteMealPlan,
  getMealPlans,
  type MealPlan,
} from "../api/mealPlans";

export default function MealPlans() {
  const [plans, setPlans] = useState<MealPlan[]>([]);
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  async function loadPlans() {
    try {
      setPlans(await getMealPlans());
      setError("");
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de charger les menus."));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadPlans();
  }, []);

  async function handleCreate() {
    setError("");

    if (!startDate || !endDate || endDate < startDate) {
      setError("Vérifie les dates de ton menu.");
      return;
    }

    setIsSaving(true);

    try {
      await createMealPlan({
        title: title.trim() || null,
        start_date: startDate,
        end_date: endDate,
      });

      setTitle("");
      setStartDate("");
      setEndDate("");
      await loadPlans();
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de créer le menu."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Supprimer ce menu ?")) return;

    try {
      await deleteMealPlan(id);
      setPlans((current) => current.filter((plan) => plan.id !== id));
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de supprimer ce menu."));
    }
  }

  return (
    <main>
      <h1>Mes menus</h1>

      <section>
        <h2>Créer un menu</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleCreate();
          }}
        >
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Nom du menu (facultatif)"
          />
          <label>Date de début</label>
          <input
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            required
          />
          <label>Date de fin</label>
          <input
            type="date"
            min={startDate || undefined}
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            required
          />
          <button type="submit" disabled={isSaving}>
            {isSaving ? "Création..." : "Créer le menu"}
          </button>
        </form>
      </section>

      <section>
        <h2>Mes menus enregistrés</h2>
        {isLoading ? (
          <p>Chargement...</p>
        ) : plans.length === 0 ? (
          <p>Tu n'as pas encore créé de menu.</p>
        ) : (
          plans.map((plan) => (
            <article key={plan.id}>
              <h3>
                <Link to={`/meal-plans/${plan.id}`}>
                  {plan.title || "Menu sans titre"}
                </Link>
              </h3>
              <p>
                Du {plan.start_date} au {plan.end_date}
              </p>
              <button
                type="button"
                onClick={() => void handleDelete(plan.id)}
              >
                Supprimer
              </button>
            </article>
          ))
        )}
      </section>

      {error && <p>{error}</p>}
    </main>
  );
}