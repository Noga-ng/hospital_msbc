import { Outlet } from "react-router";
import LoadingState from "../components/Loaders/LoadingState";
import { useAdminAccess } from "./access";
import type { PermissionCode } from "./policy";
export default function AdminAccess({
  required,
}: {
  required: PermissionCode[];
}) {
  const { can, loading, error, reload } = useAdminAccess();
  if (loading) return <LoadingState label="Vérification des permissions…" />;
  if (error || !can(...required))
    return (
      <main className="admin-page">
        <p className="admin-notice" role="alert">
          {error || "Vous n’avez pas la permission d’accéder à cet espace."}
        </p>
        <button type="button" className="h-button" onClick={reload}>
          Actualiser les permissions
        </button>
      </main>
    );
  return <Outlet />;
}
