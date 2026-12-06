import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./layouts/AppLayout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import Recipes from "./pages/Recipes";
import RecipeDetail from "./pages/RecipeDetail";
import RecipeCreate from "./pages/RecipeCreate";
import RecipeEdit from "./pages/RecipeEdit";
import SavedRecipes from "./pages/SavedRecipes";
import ShoppingListDetail from "./pages/ShoppingListDetail";
import MealPlans from "./pages/MealPlans";
import MealPlanDetail from "./pages/MealPlanDetail";
import ShoppingLists from "./pages/ShoppingLists";
import Budget from "./pages/Budget";
import Profile from "./pages/Profile";
import NotFound404 from "./pages/404";
import ConfirmEmail from "./pages/ConfirmEmail";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/recipes" element={<Recipes />} />
            <Route path="/recipes/new" element={<RecipeCreate />} />
            <Route path="/recipes/:recipeId" element={<RecipeDetail />} />
            <Route path="/recipes/:recipeId/edit" element={<RecipeEdit />} />
            <Route path="/saved-recipes" element={<SavedRecipes />} />
            <Route path="/meal-plans" element={<MealPlans />} />
            <Route path="/meal-plans/:id" element={<MealPlanDetail />} />
            <Route path="/shopping-lists" element={<ShoppingLists />} />
            <Route path="/shopping-lists/:id" element={<ShoppingListDetail />} />
            <Route path="/budget" element={<Budget />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound404 />} />
        <Route path="/confirm-email" element={<ConfirmEmail />} />
      </Routes>
    </BrowserRouter>
  );
}