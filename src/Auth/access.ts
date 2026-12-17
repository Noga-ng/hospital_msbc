import { createContext, useContext } from "react";
import { hasPermissions, type PermissionCode } from "./policy";
export interface Access {
  permissions: boolean;
  codes: PermissionCode[];
  loading: boolean;
  error: string;
  can: (...required: PermissionCode[]) => boolean;
  reload: () => void;
}
export const AccessContext = createContext<Access | null>(null);
export function useAdminAccess(): Access {
  const value = useContext(AccessContext);
  if (!value)
    throw new Error(
      "La vérification des droits nécessite une session hospitalière.",
    );
  return value;
}
export { hasPermissions };
