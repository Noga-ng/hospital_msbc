import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router";
import type { DataSession, SessionResponse } from "../Response";
import client, { setSessionCsrf } from "../service/Client";
import {
  auth_key,
  endpointAuthSession,
  endPointLogout,
} from "../service/Setups/NormalizeEnv";
import { notify } from "../service/Setups/setups";
import { AuthContext } from "./AuthContext";
import { normalizeSession } from "./session";

export type AuthProviderProps = { children: ReactNode };

async function fetchSession(signal?: AbortSignal): Promise<DataSession | null> {
  const path =
    "/" +
    endpointAuthSession +
    (auth_key ? "/" + encodeURIComponent(auth_key) : "");
  const response = await client.get<SessionResponse<unknown>>(path, {
    signal,
    credentials: "include",
    cache: false,
    notifyUnauthorized: false,
  });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok)
    throw new Error("Impossible de vérifier la session auprès du serveur.");
  return response.data?.status === true
    ? normalizeSession(response.data.data)
    : null;
}

export default function AuthProvider({ children }: AuthProviderProps) {
  const navigate = useNavigate();
  const [user, setUser] = useState<DataSession | null>(null);
  const [loading, setLoading] = useState(true);
  const version = useRef(0);

  const checkSession = useCallback(async (signal?: AbortSignal) => {
    const current = ++version.current;

    let session: DataSession | null;
    try {
      session = await fetchSession(signal);
    } catch (error) {
      if (!signal?.aborted && current === version.current) {
        client.clearCache();
        setSessionCsrf();
        setUser(null);
        setLoading(false);
      }
      throw error;
    }

    if (signal?.aborted || current !== version.current) return false;

    client.clearCache();
    setSessionCsrf(session?.csrfToken);
    setUser(session);
    setLoading(false);
    return session !== null;
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void checkSession(controller.signal).catch(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    const invalidate = () => {
      ++version.current;
      client.clearCache();
      setSessionCsrf();
      setUser(null);
      setLoading(false);
    };
    window.addEventListener("auth:unauthorized", invalidate);
    return () => {
      controller.abort();
      setSessionCsrf();
      window.removeEventListener("auth:unauthorized", invalidate);
    };
  }, [checkSession]);

  const logout = useCallback(
    async (id: number) => {
      setLoading(true);
      if (!user || !id) return;
      try {
        const body = auth_key
          ? { logout: true, id, key: auth_key }
          : { logout: true, cin: user.users_cin };
        const response = await client.post<SessionResponse<null>>(
          "/" + endPointLogout,
          body,
          {
            credentials: "include",
            retries: 0,
          },
        );
        if (!response.ok || !response.data?.status)
          throw new Error(
            response.data?.message ||
              "Le serveur n’a pas confirmé la déconnexion.",
          );
        ++version.current;
        client.clearCache();
        setSessionCsrf();
        setUser(null);
        setLoading(false);
        navigate("/", { replace: true });
      } catch (e) {
        setLoading(false);
        await notify(
          "error",
          "Déconnexion non confirmée",
          e instanceof Error ? e.message : "Veuillez réessayer.",
        );
      }
    },
    [navigate, user],
  );

  return (
    <AuthContext.Provider
      value={{ user, authenticated: !!user, loading, checkSession, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
