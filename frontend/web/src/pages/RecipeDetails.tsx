import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getRecipe, type Recipe } from "../api/recipes";

export default function RecipeDetail() {
  const { recipeId } = useParams();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!recipeId) {
      setError("Identifiant de recette invalide.");
      setIsLoading(false);
      return;
    }

    let isActive = true;

    setIsLoading(true);
    setError("");

    getRecipe(recipeId)
      .then((data) => {
        if (isActive) {
          setRecipe(data);
        }
      })
      .catch(() => {
        if (isActive) {
          setError("Impossible de charger cette recette.");
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [recipeId]);

  if (isLoading) return <main><p>Chargement...</p></main>;
  if (error) return <main><p role="alert">{error}</p></main>;
  if (!recipe) return <main><p>Recette introuvable.</p></main>;

  return (
    <main>
      <h1>{recipe.title}</h1>
      {recipe.description && <p>{recipe.description}</p>}
      <p>Pour {recipe.servings} personne(s)</p>

      {recipe.prep_time_minutes !== null && (
        <p>Préparation : {recipe.prep_time_minutes} min</p>
      )}

      {recipe.cook_time_minutes !== null && (
        <p>Cuisson : {recipe.cook_time_minutes} min</p>
      )}
    </main>
  );
}