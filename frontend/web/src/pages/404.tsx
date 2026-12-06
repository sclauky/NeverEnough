import { Link } from "react-router-dom";

export default function NotFound404() {
  return (
    <main>
      <h1>Page introuvable (404)</h1>
      <p>T'as planté ta cuillère à côté du bol.</p>
      <Link to="/">Retour à l'accueil</Link>
    </main>
  );
}