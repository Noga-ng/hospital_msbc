import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./UseAuth";
import LoadingState from "../components/Loaders/LoadingState";
import AccessProvider from "./AccessProvider";

export default function ProtectedRoute() {
  const { loading, user } = useAuth();
  const { pathname, search, hash } = useLocation();
  if (loading) return <LoadingState label="Vérification de votre session…" />;
  if (!user)
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: pathname + search + hash }}
      />
    );
  return (
    <AccessProvider
      key={[user.type_session, user.users_id, user.hospitalId].join("/")}
      user={user}
    >
      <Outlet />
    </AccessProvider>
  );
}
