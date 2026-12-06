import { getErrorMessage } from "../api/errorMessage";

import { useEffect, useState } from "react";
import { useAuth } from "../api/contexts/AuthContext";
import {
  updatePassword,
  updateProfile,
} from "../api/profile";
import {
  getPreferences,
  updatePreferences,
  type UserPreferences,
  type DietaryPreference,
  type Allergy,
  type KitchenEquipment,
} from "../api/preferences";
import { requestEmailChange } from "../api/email";

const dietaryOptions: { value: DietaryPreference; label: string }[] = [
  { value: "vegetarian", label: "Végétarien" },
  { value: "vegan", label: "Végétalien" },
  { value: "pescatarian", label: "Pescétarien" },
  { value: "halal", label: "Halal" },
  { value: "kosher", label: "Casher" },
];

const allergyOptions: { value: Allergy; label: string }[] = [
  { value: "peanuts", label: "Arachides" },
  { value: "tree_nuts", label: "Fruits à coque" },
  { value: "milk", label: "Lait" },
  { value: "eggs", label: "Œufs" },
  { value: "soy", label: "Soja" },
  { value: "wheat", label: "Blé" },
  { value: "fish", label: "Poisson" },
  { value: "shellfish", label: "Crustacés et mollusques" },
  { value: "sesame", label: "Sésame" },
];

const equipmentOptions: { value: KitchenEquipment; label: string }[] = [
  { value: "oven", label: "Four" },
  { value: "microwave", label: "Micro-ondes" },
  { value: "air_fryer", label: "Air Fryer" },
  { value: "stovetop", label: "Plaques de cuisson" },
  { value: "kettle", label: "Bouilloire" },
  { value: "toaster", label: "Grille-pain" },
  { value: "blender", label: "Blender" },
  { value: "food_processor", label: "Robot de cuisine" },
  { value: "rice_cooker", label: "Cuiseur à riz" },
];

const emptyPreferences: UserPreferences = {
  dietary_preferences: [],
  allergies: [],
  kitchen_equipment: [],
};

export default function Profile() {
  const { user, logout, refreshUser } = useAuth();

  const [username, setUsername] = useState(user?.username ?? "");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [preferences, setPreferences] = useState<UserPreferences>(emptyPreferences);

  const [profileMessage, setProfileMessage] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [preferencesMessage, setPreferencesMessage] = useState("");
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [preferencesError, setPreferencesError] = useState("");

  const [isLoadingPreferences, setIsLoadingPreferences] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isRequestingEmail, setIsRequestingEmail] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [isSavingPreferences, setIsSavingPreferences] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadPreferences() {
      try {
        const result = await getPreferences();

        if (!cancelled) {
          setPreferences(result);
        }
      } catch (caught) {
        if (!cancelled) {
          setPreferencesError(getErrorMessage(caught, "Impossible de charger tes préférences."));
        }
      } finally {
        if (!cancelled) {
          setIsLoadingPreferences(false);
        }
      }
    }

    void loadPreferences();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleProfileSubmit() {
    setError("");
    setProfileMessage("");
    setIsSavingProfile(true);

    try {
      await updateProfile({ username: username.trim() });
      await refreshUser();
      setProfileMessage("Pseudo mis à jour.");
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de modifier le pseudo."));
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleEmailSubmit() {
    setEmailError("");
    setEmailMessage("");
    setIsRequestingEmail(true);

    try {
      const response = await requestEmailChange({ email: email.trim() });
      setEmailMessage(response.message);
      setEmail("");
    } catch (caught) {
      setEmailError(getErrorMessage(caught, "Impossible d'envoyer la demande. Vérifie l'adresse saisie."));
    } finally {
      setIsRequestingEmail(false);
    }
  }

  async function handlePasswordSubmit() {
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
    } catch (caught) {
      setError(getErrorMessage(caught, "Impossible de modifier le mot de passe. Vérifie les informations saisies."));
    } finally {
      setIsSavingPassword(false);
    }
  }

  async function handlePreferencesSubmit() {
    setPreferencesError("");
    setPreferencesMessage("");
    setIsSavingPreferences(true);

    try {
      const updated = await updatePreferences(preferences);
      setPreferences(updated);
      setPreferencesMessage("Préférences mises à jour.");
    } catch (caught) {
      setPreferencesError(getErrorMessage(caught, "Impossible d'enregistrer tes préférences."));
    } finally {
      setIsSavingPreferences(false);
    }
  }

  function togglePreference<K extends keyof UserPreferences>(
    category: K,
    value: UserPreferences[K][number],
  ) {
    setPreferences((current) => {
      const values = current[category] as string[];
      const updated = values.includes(value as string)
        ? values.filter((item) => item !== value)
        : [...values, value as string];

      return {
        ...current,
        [category]: updated,
      };
    });
  }

  return (
    <main>
      <h1>Mon profil</h1>

      <p>Identifiant : {user?.id}</p>

      <section>
        <h2>Modifier mon pseudo</h2>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleProfileSubmit();
          }}
        >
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
        <h2>Modifier mon adresse e-mail</h2>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleEmailSubmit();
          }}
        >
          <label htmlFor="new-email">Nouvelle adresse e-mail</label>
          <input
            id="new-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <button type="submit" disabled={isRequestingEmail}>
            {isRequestingEmail ? "Envoi..." : "Demander le changement"}
          </button>
        </form>

        {emailMessage && <p role="status">{emailMessage}</p>}
        {emailError && <p role="alert">{emailError}</p>}
      </section>

      <section>
        <h2>Modifier mon mot de passe</h2>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handlePasswordSubmit();
          }}
        >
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

      <section>
        <h2>Mes préférences alimentaires</h2>

        {isLoadingPreferences ? (
          <p>Chargement des préférences...</p>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void handlePreferencesSubmit();
            }}
          >
            <fieldset>
              <legend>Régime alimentaire</legend>

              {dietaryOptions.map((option) => (
                <label key={option.value}>
                  <input
                    type="checkbox"
                    checked={preferences.dietary_preferences.includes(option.value)}
                    onChange={() =>
                      togglePreference("dietary_preferences", option.value)
                    }
                  />
                  {option.label}
                </label>
              ))}
            </fieldset>

            <fieldset>
              <legend>Allergies</legend>

              {allergyOptions.map((option) => (
                <label key={option.value}>
                  <input
                    type="checkbox"
                    checked={preferences.allergies.includes(option.value)}
                    onChange={() => togglePreference("allergies", option.value)}
                  />
                  {option.label}
                </label>
              ))}
            </fieldset>

            <fieldset>
              <legend>Équipements disponibles</legend>

              {equipmentOptions.map((option) => (
                <label key={option.value}>
                  <input
                    type="checkbox"
                    checked={preferences.kitchen_equipment.includes(option.value)}
                    onChange={() =>
                      togglePreference("kitchen_equipment", option.value)
                    }
                  />
                  {option.label}
                </label>
              ))}
            </fieldset>

            <button type="submit" disabled={isSavingPreferences}>
              {isSavingPreferences ? "Enregistrement..." : "Enregistrer mes préférences"}
            </button>
          </form>
        )}

        {preferencesMessage && <p role="status">{preferencesMessage}</p>}
        {preferencesError && <p role="alert">{preferencesError}</p>}
      </section>

      {error && <p role="alert">{error}</p>}

      <button type="button" onClick={logout}>
        Se déconnecter
      </button>
    </main>
  );
}