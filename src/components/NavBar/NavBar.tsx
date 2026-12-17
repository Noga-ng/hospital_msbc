import { useEffect, useRef, useState, type ReactElement } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BiLogOut } from "react-icons/bi";
import type { IconType } from "react-icons";
import { BsHouse } from "react-icons/bs";
import { FiArrowRight, FiChevronDown, FiMenu, FiX } from "react-icons/fi";
import {
  LuLayoutDashboard,
  LuClipboardList,
  LuStethoscope,
  LuPill,
  LuUserRound,
  LuUserRoundPlus,
  LuUsersRound,
  LuShieldCheck,
  LuHistory,
} from "react-icons/lu";
import { NavLink, useLocation } from "react-router";
import Swal from "sweetalert2";
import msbc from "../../assets/images/msbc.jpg";
import { useAuth } from "../../Auth/UseAuth";
import "../../assets/css/navigation.css";
import LoadingState from "../Loaders/LoadingState";
import MyProfile from "../../service/Setups/showProfile";
import PhotoLink from "../../service/Setups/photoSetup";
import { useAdminAccess } from "../../Auth/access";
import { navigationPermissions } from "../../Auth/policy";
import { getSessionUserId } from "../../Auth/session";

type NavEntry = {
  to: string;
  label: string;
  icon: IconType;
  exact?: boolean;
  admin?: boolean;
};

const userPagePaths = new Set([
  "/ajouter-utilisateurs",
  "/utilisateurs",
  "/permissions",
]);

const historyPagePaths = new Set([
  "/historique",
  "/historique/consultations",
  "/historique/autres-historique",
]);

export default function NavBar(): ReactElement {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [usersExpanded, setUsersExpanded] = useState(() =>
    userPagePaths.has(location.pathname),
  );
  const [historyExpanded, setHistoryExpanded] = useState(() =>
    historyPagePaths.has(location.pathname),
  );
  const [signingOut, setSigningOut] = useState(false);
  const reduced = useReducedMotion();
  const [load, setLoad] = useState<boolean>(false);
  const [visible, setVisibility] = useState<boolean>(false);

  const sidebarRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { user, logout } = useAuth();
  const { can } = useAdminAccess();

  const entries: NavEntry[] = [
    {
      to: "/",
      label: "Accueil",
      icon: BsHouse,
      exact: true,
    },
    { to: "/dashboard", label: "Tableau de bord", icon: LuLayoutDashboard },
    {
      to: "/membres",
      label: can("consultations.create", "catalogue.view")
        ? "Nouvelle consultation"
        : "Membres",
      icon: LuStethoscope,
    },
    // {
    //   to: "/consultations/nouvelle",
    //   label: "Nouvelle consultation",
    //   icon: LuStethoscope,
    // },
    { to: "/catalogue", label: "Médicaments et soins", icon: LuPill },
    { to: "/ordonnances", label: "Ordonnances", icon: LuClipboardList },
    // { to: "/rapports", label: "Rapports", icon: LuFileText },
    {
      to: "/ajouter-utilisateurs",
      label: "Ajouter un utilisateur",
      icon: LuUserRoundPlus,
      admin: true,
    },
    {
      to: "/utilisateurs",
      label: "Gérer les utilisateurs",
      icon: LuUsersRound,
      admin: true,
    },
    {
      to: "/permissions",
      label: "Gestion des permissions",
      icon: LuShieldCheck,
      admin: true,
    },
    { to: "/compte", label: "Mon compte", icon: LuUserRound },
    // { to: "/historique/consultations", label: "Consultations", icon: LuHistory, admin: true },
    {
      to: "/historique/autres-historique",
      label: "Autres opérations",
      icon: LuHistory,
      admin: true,
    },
  ];

  const visibleEntries = entries.filter(
    (entry) =>
      can(...(navigationPermissions[entry.to] ?? [])) ||
      ["/", "/compte"].includes(entry.to),
  );
  const userEntries = visibleEntries.filter((entry) =>
    userPagePaths.has(entry.to),
  );

  const historyEntries = visibleEntries.filter((entry) =>
    historyPagePaths.has(entry.to),
  );

  const mainEntries = visibleEntries.filter(
    (entry) =>
      !userPagePaths.has(entry.to) &&
      !historyPagePaths.has(entry.to) &&
      entry.to !== "/compte",
  );

  const accountEntry = visibleEntries.find((entry) => entry.to === "/compte");

  const current =
    visibleEntries.findLast((entry) =>
      entry.exact
        ? location.pathname === entry.to
        : location.pathname.startsWith(entry.to),
    ) ?? entries[0];

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setOpen(false);
      if (userPagePaths.has(location.pathname)) setUsersExpanded(true);
      if (historyPagePaths.has(location.pathname)) setHistoryExpanded(true);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onOutside = (event: PointerEvent) => {
      const target = event.target;
      if (
        target instanceof Node &&
        !sidebarRef.current?.contains(target) &&
        !menuButtonRef.current?.contains(target)
      )
        setOpen(false);
    };

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onOutside);
    };
  }, [open]);

  const handleLogOut = async () => {
    if (signingOut) return;
    const confirm = await Swal.fire({
      icon: "question",
      title: "Se déconnecter ?",
      text: "Votre session sera fermée sur cet appareil.",
      showCancelButton: true,
      confirmButtonText: "Déconnexion",
      cancelButtonText: "Annuler",
      confirmButtonColor: "#147d68",
      allowOutsideClick: true,
    });

    if (!confirm.isConfirmed) return;

    setLoad(true);
    setSigningOut(true);

    try {
      const id = getSessionUserId(user) ?? 0;
      await logout(id);
    } finally {
      setSigningOut(false);
      setLoad(false);
    }
  };

  const type = user?.type_session ?? "hospital";

  const personalPhoto = type !== "hospital" ? user?.users_photo?.trim() : "";
  const photoUsers = personalPhoto || user?.photo?.trim() || "";
  const kind = personalPhoto
    ? type === "sous_users"
      ? "sous_users"
      : "users"
    : "hospital";

  const users_noms =
    [user?.users_noms, user?.users_prenoms]
      .map((value) => value?.trim())
      .filter(Boolean)
      .join(" ") ||
    user?.groupes ||
    "";

  const show = () => {
    setVisibility(true);
  };

  const renderNavLink = (
    entry: NavEntry,
    index: number,
    nested = false,
  ): ReactElement => {
    const { to, label, icon: Icon, exact } = entry;
    return (
      <motion.div
        key={to}
        initial={false}
        animate={open ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
        transition={{
          delay: reduced ? 0 : index * 0.045,
          duration: reduced ? 0 : 0.22,
        }}
      >
        <NavLink
          to={to}
          end={Boolean(exact)}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `agent-nav-link${nested ? " agent-nav-sublink" : ""}${isActive ? " is-active" : ""}`
          }
        >
          {({ isActive }) => (
            <>
              <span className="agent-nav-link-icon">
                <Icon size={nested ? 18 : 20} />
              </span>
              <span>{label}</span>
              <FiArrowRight className="agent-nav-link-arrow" size={16} />
              {isActive && (
                <motion.span
                  layoutId="agent-nav-active"
                  className="agent-nav-active-mark"
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 400, damping: 32 }
                  }
                />
              )}
            </>
          )}
        </NavLink>
      </motion.div>
    );
  };

  function renderGroup(
    label: string,
    id: string,
    Icon: IconType,
    items: NavEntry[],
    active: boolean,
    expanded: boolean,
    toggle: () => void,
    position: number,
  ) {
    if (items.length === 0) return null;
    return (
      <motion.div
        className="agent-nav-group"
        initial={false}
        animate={open ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
        transition={{
          delay: reduced ? 0 : position * 0.045,
          duration: reduced ? 0 : 0.22,
        }}
      >
        <button
          type="button"
          className={`agent-nav-link 
            agent-nav-group-toggle${active ? " is-section-active" : ""}`}
          aria-expanded={expanded}
          aria-controls={id}
          onClick={toggle}
        >
          <span className="agent-nav-link-icon">
            <Icon size={20} />
          </span>
          <span>{label}</span>
          <motion.span
            className="agent-nav-group-chevron"
            animate={{ rotate: expanded ? 180 : 0 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
          >
            <FiChevronDown size={18} />
          </motion.span>
        </button>
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              key={id}
              id={id}
              className="agent-nav-submenu"
              role="group"
              aria-label={label}
              initial={reduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduced ? undefined : { opacity: 0, height: 0 }}
              transition={{ duration: reduced ? 0 : 0.22 }}
            >
              {items.map((entry, index) => renderNavLink(entry, index, true))}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  }

  return (
    <>
      <MyProfile
        type={kind}
        photo={photoUsers}
        setting={setVisibility}
        visible={visible}
      />

      {load && <LoadingState label="Deconnexion..." compact={true} />}
      <header className="agent-topbar">
        <div className="agent-topbar-left">
          <motion.button
            ref={menuButtonRef}
            whileTap={reduced ? undefined : { scale: 0.94 }}
            className="agent-menu-toggle"
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Fermer la navigation" : "Ouvrir la navigation"}
            aria-controls="agent-sidebar"
            aria-expanded={open}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={open ? "close" : "menu"}
                initial={
                  reduced ? false : { rotate: -70, opacity: 0, scale: 0.8 }
                }
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={
                  reduced ? undefined : { rotate: 70, opacity: 0, scale: 0.8 }
                }
                transition={{ duration: 0.18 }}
              >
                {open ? <FiX size={21} /> : <FiMenu size={21} />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
          <span className="agent-topbar-brand">
            MSBC
            <span>/</span>
            <strong>{current.label}</strong>
          </span>
        </div>
        <div className="agent-topbar-actions">
          <span className="agent-online">
            <i aria-hidden="true" />{" "}
            {users_noms !== "" ? `${users_noms}` : "mon compte"}
          </span>
          <NavLink
            className="agent-topbar-avatar items-center-safe justify-center-safe"
            to="/compte"
            title="Mon compte"
            aria-label="Mon compte"
          >
            {photoUsers ? (
              <img
                src={PhotoLink(kind, photoUsers) ?? ""}
                alt={users_noms.charAt(0).toUpperCase()}
                className="flex! items-center-safe justify-center-safe"
              />
            ) : (
              <span>{(users_noms || "M").charAt(0).toUpperCase()}</span>
            )}
          </NavLink>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div
            className="agent-nav-backdrop"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.22 }}
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>
      <motion.aside
        ref={sidebarRef}
        id="agent-sidebar"
        className="agent-sidebar"
        aria-label="Menu de l’espace hospitalier"
        initial={false}
        animate={open ? "open" : "closed"}
        variants={{
          open: { x: 0, opacity: 1 },
          closed: { x: "-105%", opacity: 0.7 },
        }}
        transition={
          reduced
            ? { duration: 0 }
            : { type: "spring", stiffness: 340, damping: 34 }
        }
        inert={!open}
      >
        <div className="agent-sidebar-header">
          <div className="agent-brand-logo">
            <img src={msbc} alt=" " />
          </div>
          <div>
            <span className="agent-brand-name">MSBC Toamasina</span>
            <small>{user?.groupes ?? ""}</small>
          </div>
          <button
            type="button"
            className="agent-sidebar-close"
            onClick={() => setOpen(false)}
            aria-label="Fermer le menu"
          >
            <FiX />
          </button>
        </div>
        <div className="agent-nav-section-label">MENU</div>
        <nav className="agent-nav-links" aria-label="Navigation principale">
          {mainEntries.map((entry, index) => renderNavLink(entry, index))}
          {renderGroup(
            "Utilisateurs",
            "agent-users-submenu",
            LuUsersRound,
            userEntries,
            userPagePaths.has(location.pathname),
            usersExpanded,
            () => setUsersExpanded((value) => !value),
            mainEntries.length,
          )}
          {renderGroup(
            "Historique",
            "agent-history-submenu",
            LuHistory,
            historyEntries,
            historyPagePaths.has(location.pathname),
            historyExpanded,
            () => setHistoryExpanded((value) => !value),
            mainEntries.length + 1,
          )}
          {accountEntry && renderNavLink(accountEntry, visibleEntries.length)}
        </nav>
        <div className="agent-sidebar-fill" />
        {user?.groupes && (
          <div className="agent-nav-tip">
            <div className="agent-nav-profile-avatar">
              {user.photo ? (
                <img
                  src={PhotoLink("hospital", user.photo)}
                  alt={user.groupes.charAt(0).toUpperCase()}
                  onClick={show}
                  className="flex items-center-safe justify-center-safe font-black"
                />
              ) : (
                <span>{user.groupes.charAt(0)}</span>
              )}
            </div>
            <div>
              <strong>{user.groupes}</strong>
              <small>{user.responsable}</small>
            </div>
          </div>
        )}
        <div className="agent-nav-account">
          <div className="agent-nav-profile-avatar">
            {user?.photo || user?.users_photo ? (
              <img
                src={PhotoLink(kind, photoUsers)}
                alt={users_noms?.charAt(0).toUpperCase()}
                className="flex! items-center-safe justify-center-safe text-2xl font-black text-white bg-green-600"
                onClick={show}
              />
            ) : (
              <span>{(users_noms || "M").charAt(0)}</span>
            )}
          </div>
          <div className="agent-nav-profile-info">
            <strong>{users_noms || "Personnel MSBC"}</strong>
            <small className="block">
              {type === "administrateur"
                ? (user?.users_type ?? "").replaceAll("_", " ")
                : type === "hospital"
                  ? "Etablissement"
                  : `Utilisateur . ${user?.users_type}`}
            </small>
          </div>
          <button
            type="button"
            className="agent-nav-logout"
            aria-label="Se déconnecter"
            title="Se déconnecter"
            disabled={signingOut}
            onClick={() => void handleLogOut()}
          >
            {signingOut ? (
              <span className="agent-spinner" />
            ) : (
              <BiLogOut size={21} />
            )}
          </button>
        </div>
      </motion.aside>
    </>
  );
}
