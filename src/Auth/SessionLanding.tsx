import { Navigate } from "react-router";
import { useAdminAccess } from "./access";
import { navigationPermissions } from "./policy";
import LoadingState from "../components/Loaders/LoadingState";
export default function SessionLanding() {
  const { can, loading, error, reload } = useAdminAccess();
  if (loading) return <LoadingState label="Vérification des permissions…" />;
  if (error) return <main className="admin-page"><p role="alert">{error}</p><button onClick={reload} className="h-button">Réessayer</button></main>;
  const target = Object.entries(navigationPermissions).find(([, rights]) => can(...rights))?.[0] ?? "/compte";
  return <Navigate to={target} replace />;
}
