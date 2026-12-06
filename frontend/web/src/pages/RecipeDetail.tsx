import { getErrorMessage } from "../api/errorMessage";

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../api/contexts/AuthContext";
import {
  deleteRecipe,
  getRecipe,
  getMyRecipes,
  getSavedRecipes,
  saveRecipe,
  unsaveRecipe,
  type RecipeDetail as RecipeData,
} from "../api/recipes";
import { getIngredients, type Ingredient } from "../api/ingredients";
import {
  createRecipeReview,
  deleteRecipeReview,
  getRecipeReviews,
  updateRecipeReview,
  type RecipeReviewList,
} from "../api/recipeReviews";

export default function RecipeDetail() {
  const { recipeId } = useParams<{ recipeId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [recipe, setRecipe] = useState<RecipeData | null>(null);
  const [reviews, setReviews] = useState<RecipeReviewList | null>(null);
  const [catalog, setCatalog] = useState<Ingredient[]>([]);
  const [isOwner, setIsOwner] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function loadData() {
    if (!recipeId) return;

    try {
      const [recipeData, reviewData, myRecipes, savedRecipes, ingredients] =
        await Promise.all([
          getRecipe(recipeId),
          getRecipeReviews(recipeId),
          getMyRecipes(),
          getSavedRecipes(),
          getIngredients({ include_variants: true, limit: 100 }),
        ]);

      setRecipe(recipeData);
      setReviews(reviewData);
      setIsOwner(myRecipes.some((item) => item.id === recipeId));
      setIsSaved(savedRecipes.some((item) => item.id === recipeId));
      setCatalog(ingredients);
      setError("");
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de charger cette recette."));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, [recipeId]);

  async function handleSave() {
    if (!recipeId) return;

    try {
      if (isSaved) {
        await unsaveRecipe(recipeId);
        setIsSaved(false);
      } else {
        await saveRecipe(recipeId);
        setIsSaved(true);
      }
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de modifier les favoris."));
    }
  }

  async function handleReviewSubmit() {
    if (!recipeId) return;

    try {
      await createRecipeReview(recipeId, {
        rating,
        comment: comment.trim() || null,
      });
      setComment("");
      await loadData();
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible d'ajouter ton avis. Tu as peut-être déjà donné ton avis."));
    }
  }

  function startEditingReview(reviewId: string, currentRating: number, currentComment: string | null) {
    setEditingReviewId(reviewId);
    setEditRating(currentRating);
    setEditComment(currentComment ?? "");
  }

  async function handleUpdateReview() {
    if (!editingReviewId) return;

    try {
      await updateRecipeReview(editingReviewId, {
        rating: editRating,
        comment: editComment.trim() || null,
      });
      setEditingReviewId(null);
      await loadData();
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de modifier ton avis."));
    }
  }

  async function handleDeleteReview(reviewId: string) {
    if (!window.confirm("Supprimer ton avis ?")) return;

    try {
      await deleteRecipeReview(reviewId);
      await loadData();
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de supprimer cet avis."));
    }
  }

  async function handleDeleteRecipe() {
    if (!recipeId || !window.confirm("Supprimer définitivement cette recette ?")) {
      return;
    }

    try {
      await deleteRecipe(recipeId);
      navigate("/recipes");
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de supprimer cette recette."));
    }
  }

  if (isLoading) return <p>Chargement...</p>;
  if (!recipe) return <p>{error || "Recette introuvable."}</p>;

  const ownReview = reviews?.reviews.find(
    (review) => review.username === user?.username,
  );

  return (
    <main>
      <Link to="/recipes">← Retour aux recettes</Link>

      <h1>{recipe.title}</h1>
      <p>{recipe.description}</p>

      <p>
        {recipe.servings} portions · Préparation : {recipe.prep_time_minutes ?? "—"} min
        · Cuisson : {recipe.cook_time_minutes ?? "—"} min
      </p>

      <p>
        {recipe.average_rating.toFixed(1)}/5 · {recipe.review_count} avis
      </p>

      <button type="button" onClick={() => void handleSave()}>
        {isSaved ? "Retirer des favoris" : "Ajouter aux favoris"}
      </button>

      {isOwner && (
        <>
          <Link to={`/recipes/${recipe.id}/edit`}>Modifier la recette</Link>
          <button type="button" onClick={() => void handleDeleteRecipe()}>
            Supprimer la recette
          </button>
        </>
      )}

      <h2>Ingrédients</h2>
      <ul>
        {[...recipe.ingredients]
          .sort((a, b) => a.position - b.position)
          .map((item) => {
            const ingredient = catalog.find(
              (entry) => entry.id === item.ingredient_id,
            );

            return (
              <li key={item.id}>
                {ingredient?.name ?? "Ingrédient inconnu"} :{" "}
                {item.quantity ?? "Quantité libre"} {item.unit ?? ""}
              </li>
            );
          })}
      </ul>

      <h2>Préparation</h2>
      <ol>
        {[...recipe.steps]
          .sort((a, b) => a.position - b.position)
          .map((step) => <li key={step.id}>{step.instruction}</li>)}
      </ol>

      <h2>Avis ({reviews?.review_count ?? 0})</h2>

      {reviews?.reviews.length ? (
        reviews.reviews.map((review) => (
          <article key={review.id}>
            <strong>{review.username}</strong>

            {editingReviewId === review.id ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleUpdateReview();
                }}
              >
                <label>Note</label>
                <select
                  value={editRating}
                  onChange={(event) => setEditRating(Number(event.target.value))}
                >
                  {[5, 4, 3, 2, 1].map((value) => (
                    <option key={value} value={value}>{value}/5</option>
                  ))}
                </select>

                <textarea
                  value={editComment}
                  onChange={(event) => setEditComment(event.target.value)}
                  placeholder="Ton avis..."
                />

                <button type="submit">Enregistrer</button>
                <button type="button" onClick={() => setEditingReviewId(null)}>
                  Annuler
                </button>
              </form>
            ) : (
              <>
                <p>{review.rating}/5</p>
                <p>{review.comment}</p>

                {review.username === user?.username && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        startEditingReview(review.id, review.rating, review.comment)
                      }
                    >
                      Modifier mon avis
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteReview(review.id)}
                    >
                      Supprimer mon avis
                    </button>
                  </>
                )}
              </>
            )}
          </article>
        ))
      ) : (
        <p>Aucun avis pour le moment.</p>
      )}

      {!ownReview && (
        <section>
          <h3>Donner ton avis</h3>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void handleReviewSubmit();
            }}
          >
            <label>Note</label>
            <select
              value={rating}
              onChange={(event) => setRating(Number(event.target.value))}
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>{value}/5</option>
              ))}
            </select>

            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Ton avis..."
            />

            <button type="submit">Publier mon avis</button>
          </form>
        </section>
      )}

      {error && <p>{error}</p>}
    </main>
  );
}