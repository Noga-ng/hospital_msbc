import { AuthContext, type AuthContextType } from "./AuthContext";
import useHook from "./useHook";

export function useAuth(): AuthContextType {
  return useHook<AuthContextType>("useAuth", AuthContext);
}
