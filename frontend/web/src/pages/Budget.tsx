import { getErrorMessage } from "../api/errorMessage";
import { useEffect, useState } from "react";
import {
  getBudget,
  getBudgetOverview,
  saveBudget,
  type BudgetPeriod,
  type UserBudgetOverview,
} from "../api/budget";

export default function Budget() {
  const [amount, setAmount] = useState("");
  const [periodType, setPeriodType] = useState<BudgetPeriod>("week");
  const [peopleCount, setPeopleCount] = useState("1");
  const [overview, setOverview] = useState<UserBudgetOverview | null>(null);
  const [hasBudget, setHasBudget] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadBudget() {
      try {
        const budget = await getBudget();

        setAmount(budget.amount);
        setPeriodType(budget.period_type);
        setPeopleCount(String(budget.people_count));
        setHasBudget(true);

        const budgetOverview = await getBudgetOverview();
        setOverview(budgetOverview);
      } catch {
        setHasBudget(false);
        setOverview(null);
      } finally {
        setIsLoading(false);
      }
    }

    void loadBudget();
  }, []);

  async function handleSubmit() {
    const parsedAmount = Number(amount);
    const parsedPeopleCount = Number(peopleCount);

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Le montant doit être supérieur à zéro.");
      return;
    }

    if (
      !Number.isInteger(parsedPeopleCount) ||
      parsedPeopleCount < 1 ||
      parsedPeopleCount > 50
    ) {
      setError("Le nombre de personnes doit être compris entre 1 et 50.");
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      await saveBudget({
        amount: parsedAmount,
        period_type: periodType,
        people_count: parsedPeopleCount,
      });

      setHasBudget(true);
      const budgetOverview = await getBudgetOverview();
      setOverview(budgetOverview);
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible d'enregistrer le budget."));
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return <main><p>Chargement du budget...</p></main>;
  }

  return (
    <main>
      <h1>Mon budget</h1>
      <p>Garde le contrôle de tes dépenses alimentaires.</p>

      <section>
        <h2>{hasBudget ? "Modifier mon budget" : "Définir mon budget"}</h2>

        <label htmlFor="budget-amount">Montant (€)</label>
        <input
          id="budget-amount"
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          required
        />

        <label htmlFor="budget-period">Période</label>
        <select
          id="budget-period"
          value={periodType}
          onChange={(event) => setPeriodType(event.target.value as BudgetPeriod)}
        >
          <option value="week">Par semaine</option>
          <option value="month">Par mois</option>
        </select>

        <label htmlFor="people-count">Nombre de personnes</label>
        <input
          id="people-count"
          type="number"
          min="1"
          max="50"
          step="1"
          value={peopleCount}
          onChange={(event) => setPeopleCount(event.target.value)}
          required
        />

        {error && <p role="alert">{error}</p>}

        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={isSaving}
        >
          {isSaving ? "Enregistrement..." : "Enregistrer mon budget"}
        </button>
      </section>

      {overview && (
        <section>
          <h2>Mon récapitulatif</h2>
          <p>
            Période : du {overview.period_start} au {overview.period_end}
          </p>
          <p>Budget : {Number(overview.amount).toFixed(2)} €</p>

          <h3>Coût des quantités consommées</h3>
          <p>Dépenses prévues : {Number(overview.consumed_spending).toFixed(2)} €</p>
          <p>Budget restant : {Number(overview.consumed_remaining_budget).toFixed(2)} €</p>
          <p>
            {overview.consumed_is_over_budget
              ? "Budget dépassé"
              : "Budget respecté"}
          </p>
          <p>
            {overview.consumed_complete
              ? "Tous les ingrédients ont un prix connu."
              : "Calcul incomplet : certains ingrédients n'ont pas de prix connu."}
          </p>

          <h3>Coût des paquets à acheter</h3>
          <p>Dépenses prévues : {Number(overview.purchase_spending).toFixed(2)} €</p>
          <p>Budget restant : {Number(overview.purchase_remaining_budget).toFixed(2)} €</p>
          <p>
            {overview.purchase_is_over_budget
              ? "Budget dépassé"
              : "Budget respecté"}
          </p>
          <p>
            {overview.purchase_complete
              ? "Tous les ingrédients ont un prix connu."
              : "Calcul incomplet : certains ingrédients n'ont pas de prix connu."}
          </p>

          {!overview.consumed_complete || !overview.purchase_complete ? (
            <div>
              <h3>Ingrédients sans prix connu</h3>
              {overview.missing_ingredients.length > 0 ? (
                <ul>
                  {overview.missing_ingredients.map((ingredient, index) => (
                    <li key={`${ingredient}-${index}`}>{ingredient}</li>
                  ))}
                </ul>
              ) : (
                <p>Aucun ingrédient manquant n'a été identifié.</p>
              )}
            </div>
          ) : null}
        </section>
      )}
    </main>
  );
}