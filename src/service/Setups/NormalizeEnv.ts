export function route(value: string | undefined, fallback: string): string {
  return (value?.trim() || fallback).replace(/^\/+|\/+$/g, "");
}

export const application_type =
  import.meta.env.VITE_APPLICATION_TYPE?.trim() || "hospital";
export const endpointAuthSession = route(
  import.meta.env.VITE_AUTH_SESSION_ENDPOINT,
  "auth/session",
);
export const auth_key = import.meta.env.VITE_AUTH_KEY?.trim() || "";
export const endPointLogout = route(
  import.meta.env.VITE_LOGOUT_ENDPOINT,
  "auth/logout",
);
export const endPointVerification = route(
  import.meta.env.VITE_AUTH_VERIFICATION,
  "auth/hospital/verification",
);
export const endPointLogin = route(
  import.meta.env.VITE_LOGIN_ENDPOINT,
  "connection/hospital",
);
export const changePasswordEndPoint = route(
  import.meta.env.VITE_PASSWORD_CHANGE_ENDPOINT,
  "auth/change-password",
);
export const profileEndpoint =
  "/" +
  route(import.meta.env.VITE_PROFILE_UPDATE_ENDPOINT, "profile/user-update");
export const hospitalProfileEndpoint =
  "/" +
  route(
    import.meta.env.VITE_HOSPITAL_PROFILE_UPDATE_ENDPOINT,
    "hospitalUpdate",
  );
export const staffProfileEndpoint =
  "/" +
  route(import.meta.env.VITE_ADMIN_USERS_UPDATE_ENDPOINT, "update-sous-users");
export const historiqueAuther = route(
  import.meta.env.VITE_HISTORIQUE_AUTHER_ENDPOINT,
  "historique-auther",
);
export const urlFile = (import.meta.env.VITE_FILE_URL || "")
  .trim()
  .replace(/\/+$/, "");
export const creationAccessEndpoint =
  "/" +
  route(
    import.meta.env.VITE_HOSPITAL_CREATION_ACCESS_ENDPOINT,
    "auth/hospital-creation",
  );
export const creationSessionEndpoint =
  "/" + route(import.meta.env.VITE_TMPS_SESSION_ENDPOINT, "auth/tmpSession");
export const creationKey = import.meta.env.VITE_AUTH_TMPS_KEY?.trim() || "";
export const createHospitalEndpoint =
  "/" +
  route(
    import.meta.env.VITE_HOSPITAL_CREATE_ENDPOINT,
    "hospital/etablissements",
  );
