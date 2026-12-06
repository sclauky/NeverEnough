import { getErrorMessage } from "../api/errorMessage";

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getRecipes, getMyRecipes, type Recipe } from "../api/recipes";

const PAGE_SIZE = 20;

export default function Recipes() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"all" | "mine">("all");
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    setPage(0);
  }, [search, view]);

  useEffect(() => {
    let cancelled = false;

    async function loadRecipes() {
      setIsLoading(true);
      setError("");

      try {
        if (view === "mine") {
          const results = await getMyRecipes();

          if (!cancelled) {
            const filtered = results.filter((recipe) =>
              recipe.title.toLowerCase().includes(search.toLowerCase()),
            );

            setRecipes(filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE));
            setHasMore(filtered.length > (page + 1) * PAGE_SIZE);
          }
        } else {
          const results = await getRecipes({
            search: search.trim() || undefined,
            limit: PAGE_SIZE + 1,
            offset: page * PAGE_SIZE,
          });

          if (!cancelled) {
            setRecipes(results.slice(0, PAGE_SIZE));
            setHasMore(results.length > PAGE_SIZE);
          }
        }
      } catch (caught) {
        if (!cancelled) setError(getErrorMessage(caught, "Impossible de charger les recettes."));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadRecipes();

    return () => {
      cancelled = true;
    };
  }, [search, view, page]);

  return (
    <main>
      <h1>Recettes</h1>

      <nav>
        <Link to="/">Accueil</Link>
        {" · "}
        <Link to="/saved-recipes">Mes favoris</Link>
        {" · "}
        <Link to="/recipes/new">Créer une recette</Link>
      </nav>

      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Rechercher une recette..."
      />

      <div>
        <button
          type="button"
          onClick={() => setView("all")}
          disabled={view === "all"}
        >
          Toutes les recettes
        </button>
        <button
          type="button"
          onClick={() => setView("mine")}
          disabled={view === "mine"}
        >
          Mes recettes
        </button>
      </div>

      {isLoading ? (
        <p>Chargement...</p>
      ) : error ? (
        <p>{error}</p>
      ) : recipes.length === 0 ? (
        <p>Aucune recette trouvée.</p>
      ) : (
        recipes.map((recipe) => (
          <article key={recipe.id}>
            <h2>
              <Link to={`/recipes/${recipe.id}`}>{recipe.title}</Link>
            </h2>
            <p>{recipe.description}</p>
            <p>
              {recipe.servings} portions · {recipe.average_rating.toFixed(1)}/5
              {" · "}
              {recipe.review_count} avis
            </p>
            {view === "mine" && (
              <Link to={`/recipes/${recipe.id}/edit`}>Modifier</Link>
            )}
          </article>
        ))
      )}

      <div>
        <button
          type="button"
          disabled={page === 0 || isLoading}
          onClick={() => setPage((current) => current - 1)}
        >
          Précédent
        </button>
        <span> Page {page + 1} </span>
        <button
          type="button"
          disabled={!hasMore || isLoading}
          onClick={() => setPage((current) => current + 1)}
        >
          Suivant
        </button>
      </div>
    </main>
  );
}