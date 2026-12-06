import { Link } from "react-router-dom";
import RecipeForm from "../components/RecipeForm";

export default function RecipeCreate() {
  return (
    <main>
      <Link to="/recipes">← Retour aux recettes</Link>
      <RecipeForm />
    </main>
  );
}