import { useParams } from "react-router-dom";

export default function RecipeDetail() {
  const { recipeId } = useParams();

  return (
    <main>
      <h1>Détail de la recette</h1>
      <p>Identifiant de la recette : {recipeId}</p>
    </main>
  );
}