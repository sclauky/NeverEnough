
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { confirmEmailChange } from "../api/email";

export default function ConfirmEmail() {
  const [searchParams] = useSearchParams();
  const [message, setMessage] = useState("Confirmation en cours...");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const token = searchParams.get("token");

    async function confirm() {
      if (!token) {
        setError("Le lien de confirmation est invalide.");
        setIsLoading(false);
        return;
      }

      try {
        const response = await confirmEmailChange(token);

        if (!cancelled) {
          setMessage(response.message || "Adresse e-mail confirmée.");
        }
      } catch {
        if (!cancelled) {
          setError("Le lien est invalide ou a expiré. Tu peux refaire une demande depuis ton profil.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void confirm();

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  return (
    <main>
      <h1>Confirmation de l'adresse e-mail</h1>

      {isLoading ? (
        <p>{message}</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : (
        <p role="status">{message}</p>
      )}

      <Link to="/profile">Retour au profil</Link>
    </main>
  );
}
