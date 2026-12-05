import { useAuth } from "../api/contexts/AuthContext";

export default function Profile() {
  const { user, logout } = useAuth();

  return (
    <main>
      <h1>Mon profil</h1>
      <p>Pseudo : {user?.username}</p>
      <p>Identifiant : {user?.id}</p>
      <button type="button" onClick={logout}>
        Se déconnecter
      </button>
    </main>
  );
}