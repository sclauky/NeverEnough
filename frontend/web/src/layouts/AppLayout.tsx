import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../api/contexts/AuthContext";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div>
      <header>
        <LinkToHome />
        <nav>
          <NavLink to="/">Accueil</NavLink>
          <NavLink to="/recipes">Recettes</NavLink>
          <NavLink to="/saved-recipes">Favoris</NavLink>
          <NavLink to="/meal-plans">Menus</NavLink>
          <NavLink to="/shopping-lists">Courses</NavLink>
          <NavLink to="/budget">Budget</NavLink>
          <NavLink to="/profile">Profil</NavLink>
        </nav>
        <div>
          <span>{user?.username}</span>
          <button type="button" onClick={handleLogout}>
            Déconnexion
          </button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}

function LinkToHome() {
  return <NavLink to="/">NeverEnough</NavLink>;
}