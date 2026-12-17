import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactElement,
} from "react";
import Swal from "sweetalert2";
import { useAuth } from "../../Auth/UseAuth";
import {
  createUser,
  getFonction,
  type fonctionList,
} from "../../service/admin/adminApi";
import {
  validUserFields,
  type UserFields,
} from "../../service/admin/contracts";
import "../../assets/css/admin.css";
import {
  type InitialPasswordErrors,
} from "../../service/passwordRules";
import ResizeImg, { PhotoUrl } from "../../service/ResizeImg";
import { useNavigate } from "react-router";
import FormulaireUsers from "../Administration/FormulaireUsers";
import { useAdminAccess } from "../../Auth/access";

export interface usersField extends UserFields {
  password: string;
  confirmPassword: string;
}

const emptyFields: usersField = {
  noms: "",
  prenoms: "",
  cin: "",
  telephone: "",
  fonction: 0,
  description: "",
  password: "",
  confirmPassword: ""
};


export default function CreatUsers(): ReactElement {
  const { user } = useAuth();
  const [fields, setFields] = useState<usersField>(emptyFields);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const [errorsPasswords, setPasswordErrors] = useState<InitialPasswordErrors>(
    {},
  );
  const { can } = useAdminAccess();

  const canManage = can("users.create");
  
  const hospitalId = user?.hospitalId ?? 0;
  const userId = ["administrateur", "sous_users"].includes(
    user?.type_session ?? "sous_users",
  )
    ? user?.users_id
    : user?.hospitalId;

  const set = (key: keyof usersField, value: string | number) => {
    setFields((old) => ({
      ...old,
      [key]: value,
      affiliateId: hospitalId ?? 0,
      userId: userId ?? 0
    }));

    if (key === "password" || key === "confirmPassword") setPasswordErrors((current) => ({ ...current, [key]: undefined }));
    setError("");
  };

  const navigate = useNavigate();
  const [fonction, setFonction] = useState<fonctionList[]>([]);

  const uploadPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const photo = await ResizeImg(file);
    const photoPreview = await PhotoUrl(photo);
    setPreview(photoPreview);
    if (photo === null) return;
    setPhoto(photo);
  };

  const submit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManage || lock.current || saving || !hospitalId || !userId) return;

    const invalid = validUserFields(fields);
    if (invalid) return setError(invalid);
    if (Array.from(fields.password).length < 5 || Array.from(fields.password).length > 128 || !fields.password.trim() || /\p{Cc}/u.test(fields.password))
      return setError(
        "Le mot de passe initial doit contenir entre 5 et 128 caractères.",
      );
    if (fields.password !== fields.confirmPassword)
      return setError("Les mots de passe ne correspondent pas.");

    lock.current = true;
    setSaving(true);
    setError("");

    try {
      await createUser({ ...fields, affiliateId: hospitalId, userId }, photo);

      setFields(emptyFields);
      setPhoto(null);
      setPreview(null);

      await Swal.fire({
        icon: "success",
        title: "Utilisateur créé",
        text: "Le serveur a confirmé la création.",
        confirmButtonColor: "#147d68",
      });
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Création non confirmée.",
      );
    } finally {
      lock.current = false;
      setSaving(false);
    }
  };

  useEffect(() => {
    const get = async () => {
      try { const res = await getFonction(); setFonction(res ?? []); } catch { setError("Impossible de charger les fonctions."); }
    };

    get();
  }, []);

  const cancel = () => {
    setFields(emptyFields);
    setPasswordErrors({});
    setError("");
    setSaving(false);
    setPhoto(null);
    setPreview(null);
    navigate(can("users.view") ? "/utilisateurs" : "/compte", { replace: true });
  };

    if (!canManage) {
    return (
      <main className="admin-page">
        <div className="admin-notice" role="alert">
          Vous n'avez pas la permission d'accéder à cet espace.
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page bg-amber-50">
      <FormulaireUsers 
        fields={fields}
        submit={submit}
        set={set}
        fontionUser={fonction}
        errorsPasswords={errorsPasswords}
        error={error}
        cancel={cancel}
        saving={saving}
        uploadPhoto={uploadPhoto}
        preview={preview}
      />
    </main>
  );
}
