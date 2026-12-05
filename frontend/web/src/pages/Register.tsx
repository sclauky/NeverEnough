import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../api/contexts/AuthContext";

export default function Register() {
  const { register, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit() {
    setError("");
    setIsLoading(true);

    try {
      await register({ email, username, password });
      await login({ email, password });
      navigate("/");
    } catch {
      setError("Impossible de créer le compte. Vérifie les informations saisies.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main>
      <h1>Créer un compte</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        <label htmlFor="username">Pseudo</label>
        <input
          id="username"
          type="text"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />

        <label htmlFor="email">Adresse e-mail</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <label htmlFor="password">Mot de passe</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={12}
          required
        />

        {error && <p role="alert">{error}</p>}

        <button type="submit" disabled={isLoading}>
          {isLoading ? "Création..." : "Créer mon compte"}
        </button>
      </form>

      <p>
        Déjà inscrit ? <Link to="/login">Se connecter</Link>
      </p>
    </main>
  );
}