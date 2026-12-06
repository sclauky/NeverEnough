import { useState } from "react";
import { useAuth } from "../api/contexts/AuthContext";
import {
  updatePassword,
  updateProfile,
} from "../api/profile";

export default function Profile() {
  const { user, logout } = useAuth();

  const [username, setUsername] = useState(user?.username ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [error, setError] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  async function handleProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setProfileMessage("");
    setIsSavingProfile(true);

    try {
      await updateProfile({ username: username.trim() });
      setProfileMessage("Pseudo mis à jour.");
    } catch {
      setError("Impossible de modifier le pseudo.");
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPasswordMessage("");

    if (newPassword !== confirmNewPassword) {
      setError("Les nouveaux mots de passe ne correspondent pas.");
      return;
    }

    setIsSavingPassword(true);

    try {
      await updatePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_new_password: confirmNewPassword,
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordMessage("Mot de passe mis à jour.");
    } catch {
      setError("Impossible de modifier le mot de passe. Vérifie les informations saisies.");
    } finally {
      setIsSavingPassword(false);
    }
  }

  return (
    <main>
      <h1>Mon profil</h1>

      <p>Identifiant : {user?.id}</p>

      <section>
        <h2>Modifier mon pseudo</h2>

        <form onSubmit={handleProfileSubmit}>
          <label htmlFor="username">Pseudo</label>
          <input
            id="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            minLength={3}
            maxLength={30}
            required
          />

          <button type="submit" disabled={isSavingProfile}>
            {isSavingProfile ? "Enregistrement..." : "Enregistrer"}
          </button>
        </form>

        {profileMessage && <p role="status">{profileMessage}</p>}
      </section>

      <section>
        <h2>Modifier mon mot de passe</h2>

        <form onSubmit={handlePasswordSubmit}>
          <label htmlFor="current-password">Mot de passe actuel</label>
          <input
            id="current-password"
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
          />

          <label htmlFor="new-password">Nouveau mot de passe</label>
          <input
            id="new-password"
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            minLength={12}
            required
          />

          <label htmlFor="confirm-new-password">
            Confirmer le nouveau mot de passe
          </label>
          <input
            id="confirm-new-password"
            type="password"
            value={confirmNewPassword}
            onChange={(event) => setConfirmNewPassword(event.target.value)}
            minLength={12}
            required
          />

          <button type="submit" disabled={isSavingPassword}>
            {isSavingPassword ? "Enregistrement..." : "Modifier le mot de passe"}
          </button>
        </form>

        {passwordMessage && <p role="status">{passwordMessage}</p>}
      </section>

      {error && <p role="alert">{error}</p>}

      <button type="button" onClick={logout}>
        Se déconnecter
      </button>
    </main>
  );
}