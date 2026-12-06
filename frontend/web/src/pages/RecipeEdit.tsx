import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getRecipe, type RecipeDetail } from "../api/recipes";
import RecipeForm from "../components/RecipeForm";
import { getErrorMessage } from "../api/errorMessage";

export default function RecipeEdit() {
  const { recipeId } = useParams<{ recipeId: string }>();
  const [recipe, setRecipe] = useState<RecipeDetail | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!recipeId) return;

    getRecipe(recipeId)
      .then(setRecipe)
      .catch((caught) => setError(getErrorMessage(caught, "Impossible de charger cette recette.")));
  }, [recipeId]);

  if (error) return <p>{error}</p>;
  if (!recipe) return <p>Chargement...</p>;

  return (
    <main>
      <Link to={`/recipes/${recipe.id}`}>← Retour à la recette</Link>
      <RecipeForm recipe={recipe} />
    </main>
  );
}