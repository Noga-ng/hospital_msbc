import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import Layout from "./Layout";
import ProtectedRoute from "./Auth/ProtectedRoute";
import AdminAccess from "./Auth/AdminAccess";
import SessionLanding from "./Auth/SessionLanding";
import { routePermissions as rights } from "./Auth/policy";
import Home from "./components/Home";
import Login from "./components/Login/Login";
import ErrorPage from "./components/404Error/ErrorPage";
import LoadingState from "./components/Loaders/LoadingState";
import "./assets/css/hospital.css";
import "./assets/css/consultations.css";

const Dashboard = lazy(() => import("./components/Hospital/Dashboard"));
const Members = lazy(() => import("./components/Membres/Membres"));
const MemberState = lazy(() => import("./components/Membres/MemberState"));
const Prescriptions = lazy(() => import("./components/Hospital/Prescriptions"));
const ConsultationForm = lazy(() => import("./components/Consultations/ConsultationForm"));
const Catalogue = lazy(() => import("./components/Consultations/Catalogue"));
const PrescriptionDetail = lazy(
  () => import("./components/Hospital/PrescriptionDetail"),
);
const Reports = lazy(() => import("./components/Hospital/Reports"));
const Compte = lazy(() => import("./components/Compte/Compte"));
const UsersPage = lazy(() => import("./components/Administration/UsersPage"));
const CreateUser = lazy(() => import("./components/createUsers/createUsers"));
const PermissionsPage = lazy(
  () => import("./components/Administration/PermissionsPage"),
);
const HistoriqueConsultations = lazy(() => import("./components/Consultations/HistoriqueConsultations"));
const AutreHistorique = lazy(
  () => import("./components/Historique/AutreHistorique"),
);

export default function App() {
  return (
    <Suspense fallback={<LoadingState label="Chargement de la page…" />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="espace" element={<SessionLanding />} />
            <Route path="compte" element={<Compte />} />
            <Route element={<AdminAccess required={rights.dashboard} />}><Route path="dashboard" element={<Dashboard />} /></Route>
            <Route element={<AdminAccess required={rights.membres} />}>
              <Route path="membres" element={<Members />} /><Route path="membres/:id" element={<MemberState />} />
            </Route>
            <Route element={<AdminAccess required={rights.consultation} />}>
              <Route path="ordonnances/nouvelle/:id" element={<ConsultationForm />} />
              <Route path="consultations/nouvelle/:id" element={<ConsultationForm />} />
            </Route>
            <Route element={<AdminAccess required={rights.ordonnances} />}>
              <Route path="ordonnances" element={<Prescriptions />} /><Route path="ordonnances/:id" element={<PrescriptionDetail ordonnance />} />
              <Route path="consultations/:id" element={<PrescriptionDetail />} />
            </Route>
            <Route element={<AdminAccess required={rights.catalogue} />}><Route path="catalogue" element={<Catalogue />} /></Route>
            <Route element={<AdminAccess required={rights.rapports} />}><Route path="rapports" element={<Reports />} /></Route>
            <Route element={<AdminAccess required={rights.historiqueConsultations} />}>
              <Route path="historique" element={<Navigate to="/historique/consultations" replace />} />
              <Route path="historique/consultations" element={<HistoriqueConsultations />} />
              <Route path="historique/paiement-historique" element={<Navigate to="/historique/consultations" replace />} />
            </Route>
            <Route element={<AdminAccess required={rights.historique} />}>
              <Route path="historique/autres-historique" element={<AutreHistorique />} />
            </Route>
            <Route element={<AdminAccess required={rights["ajouter-utilisateurs"]} />}><Route path="ajouter-utilisateurs" element={<CreateUser />} /></Route>
            <Route element={<AdminAccess required={rights.utilisateurs} />}><Route path="utilisateurs" element={<UsersPage />} /></Route>
            <Route element={<AdminAccess required={rights.permissions} />}><Route path="permissions" element={<PermissionsPage />} /></Route>
          </Route>
        </Route>
        <Route path="*" element={<ErrorPage />} />
      </Routes>
    </Suspense>
  );
}
