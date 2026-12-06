import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../api/contexts/AuthContext";
import { getBudgetOverview, type UserBudgetOverview } from "../api/budget";
import { getMealPlans, type MealPlan } from "../api/mealPlans";
import { getShoppingLists, type ShoppingList } from "../api/shoppingLists";

export default function Home() {
  const { user } = useAuth();

  const [budget, setBudget] = useState<UserBudgetOverview | null>(null);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [shoppingLists, setShoppingLists] = useState<ShoppingList[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    async function loadDashboard() {
      const results = await Promise.allSettled([
        getBudgetOverview(),
        getMealPlans(),
        getShoppingLists(),
      ]);

      const messages: string[] = [];

      if (results[0].status === "fulfilled") {
        setBudget(results[0].value);
      } else {
        messages.push("Impossible de charger le budget.");
      }

      if (results[1].status === "fulfilled") {
        setMealPlans(results[1].value);
      } else {
        messages.push("Impossible de charger les menus.");
      }

      if (results[2].status === "fulfilled") {
        setShoppingLists(results[2].value);
      } else {
        messages.push("Impossible de charger les listes de courses.");
      }

      setErrors(messages);
      setIsLoading(false);
    }

    void loadDashboard();
  }, []);

  const activeMealPlans = mealPlans.filter(
    (plan) => plan.end_date >= new Date().toISOString().slice(0, 10),
  );

  function formatMoney(value: string) {
    return `${Number(value).toFixed(2)} €`;
  }

  return (
    <div>
      <section>
        <h1>Bonjour {user?.username} !</h1>
        <p>Prêt à organiser tes prochains repas ?</p>
      </section>

      {errors.map((error) => <p key={error}>{error}</p>)}

      {isLoading ? (
        <p>Chargement de ton tableau de bord...</p>
      ) : (
        <>
          <section>
            <h2>Ton budget</h2>
            {budget ? (
              <>
                <p>Budget : {formatMoney(budget.amount)}</p>
                <p>
                  Dépenses estimées : {formatMoney(budget.consumed_spending)}
                </p>
                <p>
                  Reste disponible :{" "}
                  {formatMoney(budget.consumed_remaining_budget)}
                </p>
                <p>
                  Période : {budget.period_type === "week" ? "Semaine" : "Mois"}
                </p>
                <Link to="/budget">Voir mon budget</Link>
              </>
            ) : (
              <>
                <p>Tu n'as pas encore de budget configuré.</p>
                <Link to="/budget">Configurer mon budget</Link>
              </>
            )}
          </section>

          <section>
            <h2>Mes menus</h2>
            <p>{activeMealPlans.length} menu(s) en cours ou à venir</p>
            {activeMealPlans.slice(0, 3).map((plan) => (
              <article key={plan.id}>
                <Link to={`/meal-plans/${plan.id}`}>
                  {plan.title || "Menu sans titre"}
                </Link>
                <p>
                  Du {plan.start_date} au {plan.end_date}
                </p>
              </article>
            ))}
            <Link to="/meal-plans">Voir tous mes menus</Link>
            {" · "}
            <Link to="/meal-plans">Créer un menu</Link>
          </section>

          <section>
            <h2>Mes listes de courses</h2>
            <p>{shoppingLists.length} liste(s) enregistrée(s)</p>
            {shoppingLists.slice(0, 3).map((list) => (
              <article key={list.id}>
                <Link to={`/shopping-lists/${list.id}`}>
                  {list.title || "Liste sans titre"}
                </Link>
              </article>
            ))}
            <Link to="/shopping-lists">Voir mes listes</Link>
          </section>
        </>
      )}

      <section>
        <h2>Découvrir</h2>
        <Link to="/recipes">Explorer les recettes</Link>
        {" · "}
        <Link to="/recipes/new">Créer une recette</Link>
        {" · "}
        <Link to="/saved-recipes">Mes favoris</Link>
      </section>
    </div>
  );
}