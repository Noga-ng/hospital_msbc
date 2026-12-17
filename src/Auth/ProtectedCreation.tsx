import { Navigate, Outlet } from "react-router";
import { getCreationSession } from "../service/hospital/establishment";
import { useResource } from "../components/Hospital/useResource";
import LoadingState from "../components/Loaders/LoadingState";
import { useCallback } from "react";

export default function ProtectedCreation() {
  const resource = useResource(
    useCallback(
      (__id: number | string, signal: AbortSignal) =>
        getCreationSession(signal),
      [],
    ),
  );
  if (resource.loading)
    return <LoadingState label="Vérification de l’autorisation de création…" />;
  if (resource.error) {
    return (
      <main className="hospital-page">
        <p role="alert">{resource.error}</p>
        <button className="h-button" onClick={resource.reload}>
          Réessayer
        </button>
      </main>
    );
  }
  return resource.data ? (
    <Outlet context={resource.data} />
  ) : (
    <Navigate to="/login" replace />
  );
}
