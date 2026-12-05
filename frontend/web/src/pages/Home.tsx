import { useAuth } from "../api/contexts/AuthContext";

export default function Home() {
  const { user, logout } = useAuth();

  return (
    <main>
      <h1>Bienvenue sur NeverEnough</h1>
      <p>Bonjour {user?.username} !</p>
      <button type="button" onClick={logout}>
        Se déconnecter
      </button>
    </main>
  );
}