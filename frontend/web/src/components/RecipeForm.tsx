
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createRecipe, updateRecipe, type RecipeDetail } from "../api/recipes";
import { getIngredients, type Ingredient } from "../api/ingredients";

interface RecipeFormProps {
  recipe?: RecipeDetail;
}

interface IngredientRow {
  ingredient_id: string;
  name: string;
  quantity: string;
  unit: string;
}

export default function RecipeForm({ recipe }: RecipeFormProps) {
  const navigate = useNavigate();
  const [title, setTitle] = useState(recipe?.title ?? "");
  const [description, setDescription] = useState(recipe?.description ?? "");
  const [servings, setServings] = useState(recipe?.servings ?? 2);
  const [prepTime, setPrepTime] = useState(
    recipe?.prep_time_minutes?.toString() ?? "",
  );
  const [cookTime, setCookTime] = useState(
    recipe?.cook_time_minutes?.toString() ?? "",
  );
  const [isPublic, setIsPublic] = useState(recipe?.is_public ?? false);
  const [ingredients, setIngredients] = useState<IngredientRow[]>([]);
  const [steps, setSteps] = useState<string[]>(
    recipe?.steps.map((step) => step.instruction) ?? [""],
  );
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Ingredient[]>([]);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!recipe) return;

    getIngredients({ include_variants: true, limit: 100 })
      .then((catalog) => {
        setIngredients(
          recipe.ingredients.map((item) => ({
            ingredient_id: item.ingredient_id,
            name:
              catalog.find((ingredient) => ingredient.id === item.ingredient_id)
                ?.name ?? "Ingrédient",
            quantity: item.quantity ?? "",
            unit: item.unit ?? "",
          })),
        );
      })
      .catch(() => setError("Impossible de charger les ingrédients."));
  }, [recipe]);

  useEffect(() => {
    if (!search.trim()) {
      setResults([]);
      return;
    }

    const timeout = setTimeout(() => {
      getIngredients({ search: search.trim(), include_variants: true })
        .then(setResults)
        .catch(() => setResults([]));
    }, 250);

    return () => clearTimeout(timeout);
  }, [search]);

  function addIngredient(ingredient: Ingredient) {
    if (ingredients.some((item) => item.ingredient_id === ingredient.id)) {
      setSearch("");
      setResults([]);
      return;
    }

    setIngredients((current) => [
      ...current,
      {
        ingredient_id: ingredient.id,
        name: ingredient.name,
        quantity: "",
        unit: "",
      },
    ]);
    setSearch("");
    setResults([]);
  }

  function updateIngredient(
    index: number,
    field: "quantity" | "unit",
    value: string,
  ) {
    setIngredients((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  function updateStep(index: number, value: string) {
    setSteps((current) =>
      current.map((step, i) => (i === index ? value : step)),
    );
  }

  async function handleSubmit() {
    setError("");

    if (!title.trim()) {
      setError("Le titre est obligatoire.");
      return;
    }

    if (ingredients.length === 0 || steps.every((step) => !step.trim())) {
      setError("Ajoute au moins un ingrédient et une étape.");
      return;
    }

    setIsSaving(true);

    const data = {
        title: title.trim(),
        description: description.trim() || null,
        servings: Math.max(1, servings),
        prep_time_minutes: prepTime.trim() ? Number(prepTime) : null,
        cook_time_minutes: cookTime.trim() ? Number(cookTime) : null,
        is_public: isPublic,
        ingredients: ingredients.map((item, index) => ({
            ingredient_id: item.ingredient_id,
            quantity: item.quantity.trim() ? Number(item.quantity) : null,
            unit: item.unit.trim() || null,
            position: index,
        })),
        steps: steps
            .filter((step) => step.trim())
            .map((instruction, index) => ({
                instruction: instruction.trim(),
                position: index,
            })),
        };

    try {
      const saved = recipe
        ? await updateRecipe(recipe.id, data)
        : await createRecipe(data);

      navigate(`/recipes/${saved.id}`);
    } catch {
      setError("Impossible d'enregistrer la recette.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
    >
      <h2>{recipe ? "Modifier la recette" : "Créer une recette"}</h2>

      <label>Titre</label>
      <input value={title} onChange={(event) => setTitle(event.target.value)} required />

      <label>Description</label>
      <textarea value={description} onChange={(event) => setDescription(event.target.value)} />

      <label>Nombre de portions</label>
      <input type="number" min="1" max="50" value={servings} onChange={(event) => setServings(Number(event.target.value))} required />

      <label>Temps de préparation (minutes)</label>
      <input type="number" min="0" value={prepTime} onChange={(event) => setPrepTime(event.target.value)} />

      <label>Temps de cuisson (minutes)</label>
      <input type="number" min="0" value={cookTime} onChange={(event) => setCookTime(event.target.value)} />

      <h3>Ingrédients</h3>
      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Rechercher un ingrédient..."
      />

      {results.map((ingredient) => (
        <button type="button" key={ingredient.id} onClick={() => addIngredient(ingredient)}>
          + {ingredient.name}
        </button>
      ))}

      {ingredients.map((ingredient, index) => (
        <div key={ingredient.ingredient_id}>
          <span>{ingredient.name}</span>
          <input
            type="number"
            min="0"
            step="0.001"
            placeholder="Quantité"
            value={ingredient.quantity}
            onChange={(event) => updateIngredient(index, "quantity", event.target.value)}
          />
          <input
            placeholder="Unité"
            value={ingredient.unit}
            onChange={(event) => updateIngredient(index, "unit", event.target.value)}
          />
          <button
            type="button"
            onClick={() => setIngredients((current) => current.filter((_, i) => i !== index))}
          >
            Supprimer
          </button>
        </div>
      ))}

      <h3>Préparation</h3>
      {steps.map((step, index) => (
        <div key={index}>
          <label>Étape {index + 1}</label>
          <textarea value={step} onChange={(event) => updateStep(index, event.target.value)} />
          {steps.length > 1 && (
            <button type="button" onClick={() => setSteps((current) => current.filter((_, i) => i !== index))}>
              Supprimer
            </button>
          )}
        </div>
      ))}

      <button type="button" onClick={() => setSteps((current) => [...current, ""])}>
        Ajouter une étape
      </button>

      <label>
        <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} />
        Publier cette recette
      </label>

      {error && <p>{error}</p>}

      <button type="submit" disabled={isSaving}>
        {isSaving ? "Enregistrement..." : "Enregistrer"}
      </button>
    </form>
  );
}
