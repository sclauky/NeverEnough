import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getRecipes, type Recipe } from "../api/recipes";

export default function Recipes() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;

    setIsLoading(true);
    setError("");

    getRecipes({ search, limit: 20, offset: 0 })
      .then((data) => {
        if (isActive) {
          setRecipes(data);
        }
      })
      .catch(() => {
        if (isActive) {
          setError("Impossible de charger les recettes.");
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
  }, [search]);

  return (
    <main>
      <h1>Recettes</h1>
      <p>Retrouve et découvre des recettes adaptées à ton budget.</p>

      <input
        type="search"
        placeholder="Rechercher une recette..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      {isLoading && <p>Chargement des recettes...</p>}
      {error && <p role="alert">{error}</p>}

      {!isLoading && !error && recipes.length === 0 && (
        <p>Aucune recette trouvée.</p>
      )}

      <section>
        {recipes.map((recipe) => (
          <article key={recipe.id}>
            <h2>
              <Link to={`/recipes/${recipe.id}`}>{recipe.title}</Link>
            </h2>
            {recipe.description && <p>{recipe.description}</p>}
            <p>Pour {recipe.servings} personne(s)</p>
            {recipe.prep_time_minutes !== null && (
              <p>Préparation : {recipe.prep_time_minutes} min</p>
            )}
            {recipe.cook_time_minutes !== null && (
              <p>Cuisson : {recipe.cook_time_minutes} min</p>
            )}
          </article>
        ))}
      </section>
    </main>
  );
}