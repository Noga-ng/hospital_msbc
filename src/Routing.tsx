import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router";
import AuthProvider from "./Auth/AuthProvide";
import ProtectedCreation from "./Auth/ProtectedCreation";
import LoadingState from "./components/Loaders/LoadingState";
import App from "./App";

const CreateHospital = lazy(
  () => import("./components/Etablissement/CreateHospital"),
);

export default function Routing() {
  return (
    <Routes>
      <Route path="/msbc/create-hospital" element={<ProtectedCreation />}>
        <Route
          index
          element={
            <Suspense fallback={<LoadingState />}>
              <CreateHospital />
            </Suspense>
          }
        />
      </Route>
      <Route
        path="*"
        element={
          <AuthProvider>
            <App />
          </AuthProvider>
        }
      />
    </Routes>
  );
}
