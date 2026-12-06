import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  createShoppingList,
  deleteShoppingList,
  getShoppingLists,
  type ShoppingList,
} from "../api/shoppingLists";

export default function ShoppingLists() {
  const [shoppingLists, setShoppingLists] = useState<ShoppingList[]>([]);
  const [title, setTitle] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadShoppingLists() {
    setError("");
    setIsLoading(true);

    try {
      setShoppingLists(await getShoppingLists());
    } catch {
      setError("Impossible de charger les listes de courses.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadShoppingLists();
  }, []);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    try {
      await createShoppingList({
        title: title.trim() || null,
      });
      setTitle("");
      await loadShoppingLists();
    } catch {
      setError("Impossible de créer la liste de courses.");
    }
  }

  async function handleDelete(shoppingListId: string) {
    if (!window.confirm("Supprimer cette liste de courses ?")) {
      return;
    }

    try {
      await deleteShoppingList(shoppingListId);
      await loadShoppingLists();
    } catch {
      setError("Impossible de supprimer cette liste.");
    }
  }

  return (
    <main>
      <h1>Mes listes de courses</h1>

      <form onSubmit={handleCreate}>
        <label htmlFor="shopping-list-title">Nom de la liste</label>
        <input
          id="shopping-list-title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          placeholder="Ex. : Courses de la semaine"
        />
        <button type="submit">Créer une liste</button>
      </form>

      {error && <p role="alert">{error}</p>}
      {isLoading && <p>Chargement des listes...</p>}

      {!isLoading && shoppingLists.length === 0 && (
        <p>Tu n'as pas encore de liste de courses.</p>
      )}

      <section>
        {shoppingLists.map((shoppingList) => (
          <article key={shoppingList.id}>
            <h2>
              <Link to={`/shopping-lists/${shoppingList.id}`}>
                {shoppingList.title || "Liste sans nom"}
              </Link>
            </h2>
            <button
              type="button"
              onClick={() => void handleDelete(shoppingList.id)}
            >
              Supprimer
            </button>
          </article>
        ))}
      </section>
    </main>
  );
}