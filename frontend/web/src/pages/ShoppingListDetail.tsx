import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  createShoppingListItem,
  deleteShoppingListItem,
  getShoppingList,
  updateShoppingListItem,
  type ShoppingListDetail as ShoppingListDetailType,
  type ShoppingListItem,
} from "../api/shoppingLists";

export default function ShoppingListDetail() {
  const { id } = useParams<{ id: string }>();
  const [shoppingList, setShoppingList] =
    useState<ShoppingListDetailType | null>(null);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadShoppingList() {
    if (!id) return;

    setError("");
    setIsLoading(true);

    try {
      setShoppingList(await getShoppingList(id));
    } catch {
      setError("Impossible de charger cette liste de courses.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadShoppingList();
  }, [id]);

  async function handleAddItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!id || !name.trim()) return;

    setError("");

    try {
      await createShoppingListItem(id, {
        name: name.trim(),
        quantity: quantity ? Number(quantity) : null,
        unit: unit.trim() || null,
      });

      setName("");
      setQuantity("");
      setUnit("");
      await loadShoppingList();
    } catch {
      setError("Impossible d'ajouter cet article.");
    }
  }

  async function handleToggleItem(item: ShoppingListItem) {
    if (!id) return;

    try {
      await updateShoppingListItem(id, item.id, {
        is_purchased: !item.is_purchased,
      });
      await loadShoppingList();
    } catch {
      setError("Impossible de modifier cet article.");
    }
  }

  async function handleDeleteItem(itemId: string) {
    if (!id) return;

    try {
      await deleteShoppingListItem(id, itemId);
      await loadShoppingList();
    } catch {
      setError("Impossible de supprimer cet article.");
    }
  }

  if (isLoading) {
    return <main><p>Chargement de la liste...</p></main>;
  }

  if (!shoppingList) {
    return <main><p role="alert">{error || "Liste introuvable."}</p></main>;
  }

  return (
    <main>
      <h1>{shoppingList.title || "Liste sans nom"}</h1>

      {error && <p role="alert">{error}</p>}

      <form onSubmit={handleAddItem}>
        <label htmlFor="item-name">Article</label>
        <input
          id="item-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={120}
          required
        />

        <label htmlFor="item-quantity">Quantité</label>
        <input
          id="item-quantity"
          type="number"
          min="0.001"
          step="0.001"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
        />

        <label htmlFor="item-unit">Unité</label>
        <input
          id="item-unit"
          value={unit}
          onChange={(event) => setUnit(event.target.value)}
          maxLength={30}
        />

        <button type="submit">Ajouter</button>
      </form>

      <section>
        <h2>Articles</h2>

        {shoppingList.items.length === 0 && (
          <p>Cette liste ne contient aucun article.</p>
        )}

        {shoppingList.items.map((item) => (
          <article key={item.id}>
            <label>
              <input
                type="checkbox"
                checked={item.is_purchased}
                onChange={() => void handleToggleItem(item)}
              />
              <span>
                {item.name}
                {item.quantity !== null && ` — ${item.quantity}`}
                {item.unit && ` ${item.unit}`}
              </span>
            </label>

            <button
              type="button"
              onClick={() => void handleDeleteItem(item.id)}
            >
              Supprimer
            </button>
          </article>
        ))}
      </section>
    </main>
  );
}