import { getErrorMessage } from "../api/errorMessage";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  createMealPlanEntry,
  deleteMealPlanEntry,
  getMealPlan,
  getMealPlanEntries,
  type MealPlan,
  type MealPlanEntry,
  type MealType,
} from "../api/mealPlans";
import { getRecipes, type Recipe } from "../api/recipes";
import { createShoppingListFromMealPlan } from "../api/shoppingLists";

export default function MealPlanDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null);
  const [entries, setEntries] = useState<MealPlanEntry[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [recipeId, setRecipeId] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [mealType, setMealType] = useState<MealType>("lunch");
  const [servings, setServings] = useState("2");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    if (!id) return;

    setError("");

    try {
      const [planData, entryData, recipeData] = await Promise.all([
        getMealPlan(id),
        getMealPlanEntries(id),
        getRecipes({ limit: 100, offset: 0 }),
      ]);

      setMealPlan(planData);
      setEntries(entryData);
      setRecipes(recipeData);
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de charger ce planning."));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleGenerateShoppingList() {
  if (!id) return;

  try {
    const shoppingList = await createShoppingListFromMealPlan(id);
    navigate(`/shopping-lists/${shoppingList.id}`);
  } catch (caught) {
    setError(getErrorMessage(caught, "Impossible de générer la liste de courses."));
  }
}

  async function handleAddEntry() {

    if (!id || !recipeId || !scheduledDate) return;

    setError("");

    try {
      await createMealPlanEntry({
        meal_plan_id: id,
        recipe_id: recipeId,
        scheduled_date: scheduledDate,
        meal_type: mealType,
        servings: Number(servings),
      });

      setRecipeId("");
      setScheduledDate("");
      setMealType("lunch");
      setServings("2");

      await loadData();
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible d'ajouter cette recette au planning."));
    }
  }

  async function handleDeleteEntry(entryId: string) {
    if (!window.confirm("Supprimer cette recette du planning ?")) {
      return;
    }

    setError("");

    try {
      await deleteMealPlanEntry(entryId);
      await loadData();
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de supprimer cette entrée."));
    }
  }

  if (isLoading) {
    return <main><p>Chargement du planning...</p></main>;
  }

  if (!mealPlan) {
    return (
      <main>
        <p role="alert">{error || "Planning introuvable."}</p>
        <Link to="/meal-plans">Retour aux plannings</Link>
      </main>
    );
  }

  const sortedEntries = [...entries].sort((a, b) => {
    const dateComparison = a.scheduled_date.localeCompare(b.scheduled_date);

    if (dateComparison !== 0) return dateComparison;

    return a.meal_type.localeCompare(b.meal_type);
  });

  const mealLabels: Record<MealType, string> = {
    breakfast: "Petit-déjeuner",
    lunch: "Déjeuner",
    dinner: "Dîner",
    snack: "Collation",
  };

  return (
    <main>
      <Link to="/meal-plans">Retour aux plannings</Link>

      <h1>{mealPlan.title || "Mon planning"}</h1>

      <button type="button" onClick={() => void handleGenerateShoppingList()}>
        Générer ma liste de courses
      </button>

      <p>
        Du {mealPlan.start_date} au {mealPlan.end_date}
      </p>

      {error && <p role="alert">{error}</p>}

      <section>
        <h2>Ajouter une recette</h2>

        <form onSubmit={(event) => { event.preventDefault(); void handleAddEntry(); }}>
          <label htmlFor="recipe">Recette</label>
          <select
            id="recipe"
            value={recipeId}
            onChange={(event) => setRecipeId(event.target.value)}
            required
          >
            <option value="">Choisir une recette</option>
            {recipes.map((recipe) => (
              <option key={recipe.id} value={recipe.id}>
                {recipe.title}
              </option>
            ))}
          </select>

          <label htmlFor="scheduled-date">Date</label>
          <input
            id="scheduled-date"
            type="date"
            min={mealPlan.start_date}
            max={mealPlan.end_date}
            value={scheduledDate}
            onChange={(event) => setScheduledDate(event.target.value)}
            required
          />

          <label htmlFor="meal-type">Type de repas</label>
          <select
            id="meal-type"
            value={mealType}
            onChange={(event) => setMealType(event.target.value as MealType)}
          >
            <option value="breakfast">Petit-déjeuner</option>
            <option value="lunch">Déjeuner</option>
            <option value="dinner">Dîner</option>
            <option value="snack">Collation</option>
          </select>

          <label htmlFor="servings">Nombre de portions</label>
          <input
            id="servings"
            type="number"
            min="1"
            max="50"
            value={servings}
            onChange={(event) => setServings(event.target.value)}
            required
          />

          <button type="submit">Ajouter au planning</button>
        </form>
      </section>

      <section>
        <h2>Repas planifiés</h2>

        {sortedEntries.length === 0 && (
          <p>Aucun repas n'est encore planifié.</p>
        )}

        {sortedEntries.map((entry) => {
          const recipe = recipes.find((item) => item.id === entry.recipe_id);

          return (
            <article key={entry.id}>
              <h3>{recipe?.title || "Recette inconnue"}</h3>
              <p>Date : {entry.scheduled_date}</p>
              <p>Repas : {mealLabels[entry.meal_type]}</p>
              <p>Portions : {entry.servings}</p>

              {entry.notes && <p>{entry.notes}</p>}

              <button
                type="button"
                onClick={() => void handleDeleteEntry(entry.id)}
              >
                Supprimer
              </button>
            </article>
          );
        })}
      </section>
    </main>
  );
}