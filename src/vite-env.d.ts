/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APPLICATION_TYPE?: string;
  readonly VITE_API_URL?: string;
  readonly VITE_PASSWORD_CHANGE_ENDPOINT?: string;
  readonly VITE_LOGOUT_ENDPOINT?: string;
  readonly VITE_LOGIN_ENDPOINT?: string;
  readonly VITE_AUTH_SESSION_ENDPOINT?: string;
  readonly VITE_AUTH_KEY?: string;
  readonly VITE_AUTH_VERIFICATION?: string;
  readonly VITE_FILE_URL?: string;
  readonly VITE_HOSPITAL_ENDPOINT?: string;
  readonly VITE_HOSPITAL_PROFILE_UPDATE_ENDPOINT?: string;
  readonly VITE_PROFILE_UPDATE_ENDPOINT?: string;
  readonly VITE_TMPS_SESSION_ENDPOINT?: string;
  readonly VITE_ADMIN_MY_PERMISSIONS_ENDPOINT?: string;
  readonly VITE_ADMIN_USERS_LIST_ENDPOINT?: string;
  readonly VITE_ADMIN_USERS_CREATE_ENDPOINT?: string;
  readonly VITE_ADMIN_USERS_UPDATE_ENDPOINT?: string;
  readonly VITE_ADMIN_USERS_STATUS_ENDPOINT?: string;
  readonly VITE_ADMIN_PERMISSIONS_LIST_ENDPOINT?: string;
  readonly VITE_ADMIN_PERMISSIONS_CREATE_ENDPOINT?: string;
  readonly VITE_ADMIN_PERMISSIONS_ASSIGN_ENDPOINT?: string;
  readonly VITE_ADMIN_PERMISSIONS_DELETE_ENDPOINT?: string;
  readonly VITE_ADMIN_PERMISSIONS_UPDATE_ENDPOINT?: string;
  readonly VITE_ADMIN_PERMISSION_FUNCTIONS_ENDPOINT?: string;
  readonly VITE_ADMIN_USERS_DELETE_ENDPOINT?: string;
  readonly VITE_HISTORIQUE_AUTHER_ENDPOINT?: string;
  readonly VITE_AUTH_TMPS_KEY?: string;
  readonly VITE_HOSPITAL_CREATION_ACCESS_ENDPOINT?: string;
  readonly VITE_HOSPITAL_CREATE_ENDPOINT?: string;
  readonly VITE_ORDONNANCE_PERSONNE_ENDPOINT?:string;
}
