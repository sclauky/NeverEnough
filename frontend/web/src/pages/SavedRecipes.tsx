import { getErrorMessage } from "../api/errorMessage";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getSavedRecipes, unsaveRecipe, type Recipe } from "../api/recipes";

export default function SavedRecipes() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function loadRecipes() {
    try {
      setRecipes(await getSavedRecipes());
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de charger tes recettes enregistrées."));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadRecipes();
  }, []);

  async function handleUnsave(recipeId: string) {
    try {
      await unsaveRecipe(recipeId);
      setRecipes((current) => current.filter((recipe) => recipe.id !== recipeId));
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de retirer cette recette des favoris."));
    }
  }

  if (isLoading) return <p>Chargement...</p>;

  return (
    <main>
      <Link to="/recipes">← Retour aux recettes</Link>
      <h1>Mes recettes enregistrées</h1>
      {error && <p>{error}</p>}
      {recipes.length === 0 ? (
        <p>Tu n'as pas encore enregistré de recette.</p>
      ) : (
        recipes.map((recipe) => (
          <article key={recipe.id}>
            <h2>
              <Link to={`/recipes/${recipe.id}`}>{recipe.title}</Link>
            </h2>
            <p>{recipe.description}</p>
            <p>
              {recipe.average_rating.toFixed(1)} / 5 · {recipe.review_count} avis
            </p>
            <button type="button" onClick={() => void handleUnsave(recipe.id)}>
              Retirer des favoris
            </button>
          </article>
        ))
      )}
    </main>
  );
}