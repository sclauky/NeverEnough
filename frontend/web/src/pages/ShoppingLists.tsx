import { getErrorMessage } from "../api/errorMessage";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  createShoppingList,
  deleteShoppingList,
  getShoppingLists,
  type ShoppingList,
} from "../api/shoppingLists";

export default function ShoppingLists() {
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  async function loadLists() {
    try {
      setLists(await getShoppingLists());
      setError("");
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de charger les listes de courses."));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadLists();
  }, []);

  async function handleCreate() {
    setError("");
    setIsSaving(true);

    try {
      await createShoppingList({
        title: title.trim() || null,
      });
      setTitle("");
      await loadLists();
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de créer la liste."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Supprimer cette liste de courses ?")) return;

    try {
      await deleteShoppingList(id);
      setLists((current) => current.filter((list) => list.id !== id));
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de supprimer cette liste."));
    }
  }

  return (
    <main>
      <h1>Mes listes de courses</h1>

      <section>
        <h2>Créer une liste</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleCreate();
          }}
        >
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Nom de la liste (facultatif)"
          />
          <button type="submit" disabled={isSaving}>
            {isSaving ? "Création..." : "Créer une liste"}
          </button>
        </form>
      </section>

      <section>
        <h2>Mes listes enregistrées</h2>
        {isLoading ? (
          <p>Chargement...</p>
        ) : lists.length === 0 ? (
          <p>Tu n'as pas encore de liste de courses.</p>
        ) : (
          lists.map((list) => (
            <article key={list.id}>
              <h3>
                <Link to={`/shopping-lists/${list.id}`}>
                  {list.title || "Liste sans titre"}
                </Link>
              </h3>
              <p>
                Créée le{" "}
                {new Date(list.created_at).toLocaleDateString("fr-FR")}
              </p>
              <button
                type="button"
                onClick={() => void handleDelete(list.id)}
              >
                Supprimer
              </button>
            </article>
          ))
        )}
      </section>

      {error && <p>{error}</p>}
    </main>
  );
}