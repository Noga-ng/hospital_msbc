import { createContext } from "react";
import type { DataSession } from "../Response";

export interface AuthContext<T> {
  user: T|null;
  authenticated: boolean;
  loading: boolean;
  checkSession: () => Promise<boolean>;
}

export interface AuthContextType extends AuthContext<DataSession> {
  logout: (id:number) => Promise<void>;
};

export const AuthContext = createContext<AuthContextType | null>(null);