import type { ReactNode } from "react";
import { FiRefreshCw } from "react-icons/fi";
export function Shell({
  title,
  subtitle,
  children,
  actions,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <main className="hospital-page">
      <header className="h-heading">
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <div className="h-actions">{actions}</div>
      </header>
      {children}
    </main>
  );
}
export function ResourceState({
  loading,
  error,
  retry,
  children,
}: {
  loading: boolean;
  error: string;
  retry: () => void;
  children: ReactNode;
}) {
  if (loading)
    return (
      <div className="h-empty" role="status">
        <FiRefreshCw className="h-spin" />
        <p>Chargement des données…</p>
      </div>
    );
  if (error)
    return (
      <div className="h-empty" role="alert">
        <h2>Chargement impossible</h2>
        <p>{error}</p>
        <button type="button" className="h-button secondary" onClick={retry}>
          Réessayer
        </button>
      </div>
    );
  return <>{children}</>;
}
export function Badge({ status }: { status: string }) {
  const labels: Record<string, string> = {
    active: "Couverture active",
    expiree: "Couverture expirée",
    en_attente: "En attente",
    validee: "Validée",
    refusee: "Refusée",
  };
  return (
    <span className={`h-badge ${status}`}>{labels[status] || status}</span>
  );
}
export function Pager({
  total,
  page,
  pageSize,
  onPage,
}: {
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  return (
    <div className="h-pager">
      <span>
        {total} résultat(s) · Page {page} / {pages}
      </span>
      <div className="h-actions">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Précédent
        </button>
        <button disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Suivant
        </button>
      </div>
    </div>
  );
}
