import { getErrorMessage } from "../api/errorMessage";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  createShoppingListItem,
  deleteShoppingListItem,
  getShoppingList,
  updateShoppingListItem,
  type ShoppingListDetail as ShoppingListDetailType,
  type ShoppingListItem,
} from "../api/shoppingLists";
import {
  getShoppingListOptimization,
  type ShoppingListOptimization,
  type ShoppingOptimizationResult,
} from "../api/shoppingListOptimization";

type OptimizationMode = "consumed" | "purchase";

function formatMoney(amount: string, currency: string) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
  }).format(Number(amount));
}

function OptimizationResultView({
  result,
  mode,
}: {
  result: ShoppingOptimizationResult;
  mode: OptimizationMode;
}) {
  return (
    <section>
      <h3>
        {mode === "consumed"
          ? "Coût des quantités consommées"
          : "Coût des paquets à acheter"}
      </h3>

      <p>
        Total : {formatMoney(result.total, result.currency_code)}
      </p>

      <p>
        {result.complete
          ? "Tous les ingrédients ont été trouvés."
          : "Certains ingrédients n'ont pas pu être chiffrés."}
      </p>

      {result.missing_ingredients.length > 0 && (
        <div>
          <h4>Ingrédients manquants</h4>
          <ul>
            {result.missing_ingredients.map((ingredient, index) => (
              <li key={`${ingredient}-${index}`}>{ingredient}</li>
            ))}
          </ul>
        </div>
      )}

      {result.items.map((item) => (
        <article key={item.product_id}>
          <h4>{item.product_name}</h4>
          {item.brand && <p>Marque : {item.brand}</p>}
          <p>
            Quantité nécessaire : {item.required_quantity} {item.unit}
          </p>
          <p>
            Paquet : {item.package_quantity} {item.package_unit}
          </p>
          <p>Nombre de paquets : {item.packages_needed}</p>
          <p>
            Prix du paquet :{" "}
            {formatMoney(item.package_price, item.currency_code)}
          </p>
          <p>
            Coût consommé :{" "}
            {formatMoney(item.consumed_cost, item.currency_code)}
          </p>
          <p>
            Coût d'achat :{" "}
            {formatMoney(item.purchase_cost, item.currency_code)}
          </p>
          <p>
            Magasin : {item.store_name}
            {item.chain_name && ` (${item.chain_name})`}
          </p>
        </article>
      ))}
    </section>
  );
}

export default function ShoppingListDetail() {
  const { id } = useParams<{ id: string }>();
  const [shoppingList, setShoppingList] =
    useState<ShoppingListDetailType | null>(null);
  const [optimization, setOptimization] =
    useState<ShoppingListOptimization | null>(null);
  const [mode, setMode] = useState<OptimizationMode>("purchase");
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isOptimizing, setIsOptimizing] = useState(true);
  const [error, setError] = useState("");
  const [optimizationError, setOptimizationError] = useState("");

  const loadShoppingList = useCallback(async () => {
    if (!id) return;

    setError("");

    try {
      setShoppingList(await getShoppingList(id));
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de charger cette liste de courses."));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  const loadOptimization = useCallback(async () => {
    if (!id) return;

    setOptimizationError("");
    setIsOptimizing(true);

    try {
      setOptimization(await getShoppingListOptimization(id));
    } catch (caught) {
      setOptimization(null);
      setOptimizationError(getErrorMessage(caught, "Impossible de calculer l'optimisation."));
    } finally {
      setIsOptimizing(false);
    }
  }, [id]);

  const reloadData = useCallback(async () => {
    await Promise.all([loadShoppingList(), loadOptimization()]);
  }, [loadShoppingList, loadOptimization]);

  useEffect(() => {
    void reloadData();
  }, [reloadData]);

  async function handleAddItem() {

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
      await reloadData();
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible d'ajouter cet article."));
    }
  }

  async function handleToggleItem(item: ShoppingListItem) {
    if (!id) return;

    try {
      await updateShoppingListItem(id, item.id, {
        is_purchased: !item.is_purchased,
      });
      await reloadData();
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de modifier cet article."));
    }
  }

  async function handleDeleteItem(itemId: string) {
    if (!id) return;

    try {
      await deleteShoppingListItem(id, itemId);
      await reloadData();
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de supprimer cet article."));
    }
  }

  if (isLoading) {
    return <main><p>Chargement de la liste...</p></main>;
  }

  if (!shoppingList) {
    return (
      <main>
        <p role="alert">{error || "Liste introuvable."}</p>
        <Link to="/shopping-lists">Retour aux listes</Link>
      </main>
    );
  }

  const multiStoreResult =
    mode === "consumed"
      ? optimization?.multi_store_optimization.consumed_optimization
      : optimization?.multi_store_optimization.purchase_optimization;

  return (
    <main>
      <Link to="/shopping-lists">Retour aux listes</Link>

      <h1>{shoppingList.title || "Liste sans nom"}</h1>

      {error && <p role="alert">{error}</p>}

      <form onSubmit={(event) => { event.preventDefault(); void handleAddItem(); }}>
        <h2>Ajouter un article</h2>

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

      <section>
        <h2>Optimisation des achats</h2>

        <div>
          <button
            type="button"
            onClick={() => setMode("consumed")}
            aria-pressed={mode === "consumed"}
          >
            Quantités consommées
          </button>

          <button
            type="button"
            onClick={() => setMode("purchase")}
            aria-pressed={mode === "purchase"}
          >
            Paquets à acheter
          </button>
        </div>

        {isOptimizing && <p>Calcul de l'optimisation...</p>}
        {optimizationError && (
          <p role="alert">{optimizationError}</p>
        )}

        {optimization && !isOptimizing && (
          <>
            <h3>Meilleure combinaison de magasins</h3>

            {multiStoreResult ? (
              <OptimizationResultView
                result={multiStoreResult}
                mode={mode}
              />
            ) : (
              <p>
                Impossible de comparer les magasins : les prix disponibles
                utilisent des devises différentes ou aucun prix exploitable
                n'est disponible.
              </p>
            )}

            <h3>Comparaison par magasin</h3>

            {optimization.stores.length === 0 && (
              <p>Aucun magasin ne dispose de prix exploitables.</p>
            )}

            {optimization.stores.map((store) => (
              <article key={store.store_id}>
                <h4>{store.store_name}</h4>
                {store.chain_name && <p>{store.chain_name}</p>}
                {store.address && <p>{store.address}</p>}
                {store.city && <p>{store.city}</p>}

                <OptimizationResultView
                  result={
                    mode === "consumed"
                      ? store.consumed_optimization
                      : store.purchase_optimization
                  }
                  mode={mode}
                />
              </article>
            ))}

            {optimization.unpriced_items.length > 0 && (
              <section>
                <h3>Articles non chiffrés</h3>
                {optimization.unpriced_items.map((item) => (
                  <article key={item.item_id}>
                    <strong>{item.name}</strong>
                    <p>{item.reason}</p>
                  </article>
                ))}
              </section>
            )}
          </>
        )}
      </section>
    </main>
  );
}