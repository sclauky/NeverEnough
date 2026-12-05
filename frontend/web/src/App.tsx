import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";

function Placeholder({ title }: { title: string }) {
  return <main>{title}</main>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Home />} />
          <Route path="/recipes" element={<Placeholder title="Recettes" />} />
          <Route path="/recipes/:recipeId" element={<Placeholder title="Détail de la recette" />} />
          <Route path="/meal-plans" element={<Placeholder title="Menus" />} />
          <Route path="/shopping-lists" element={<Placeholder title="Listes de courses" />} />
          <Route path="/budget" element={<Placeholder title="Budget" />} />
          <Route path="/profile" element={<Placeholder title="Profil" />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}