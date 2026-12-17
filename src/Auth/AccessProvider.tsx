import { useEffect, useState, type ReactNode } from "react";
import type { DataSession } from "../Response";
import { myPermissions } from "../service/admin/adminApi";
import { AccessContext, hasPermissions } from "./access";
import { effectivePermissions, type PermissionCode } from "./policy";
import { getSessionUserId, positiveId } from "./session";
export default function AccessProvider({
  user,
  children,
}: {
  user: DataSession;
  children: ReactNode;
}) {
  const type = user.type_session;
  const affiliateId = positiveId(user.hospitalId);
  const userId = getSessionUserId(user);
  const [revision, setRevision] = useState(0);
  const key = JSON.stringify([type, affiliateId, userId, revision]);
  const [result, setResult] = useState<{
    key: string;
    codes: PermissionCode[];
    error: string;
  } | null>(null);
  useEffect(() => {
    if (!userId || !affiliateId) return;
    const controller = new AbortController();
    void myPermissions({
      data: { type, userId, affiliateId },
      signal: controller.signal,
    })
      .then(({ permission, permissions }) => {
        if (!controller.signal.aborted)
          setResult({
            key,
            codes: effectivePermissions(type, permission, permissions),
            error: "",
          });
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted)
          setResult({
            key,
            codes: [],
            error:
              e instanceof Error ? e.message : "Permissions indisponibles.",
          });
      });
    return () => controller.abort();
  }, [key, type, userId, affiliateId]);
  const valid = !!userId && !!affiliateId;
  const current = valid && result?.key === key ? result : null;
  const codes = current?.codes ?? [];
  const loading = valid && !current;
  const error = valid
    ? (current?.error ?? "")
    : "Identifiant de session invalide.";
  return (
    <AccessContext.Provider
      value={{
        codes,
        loading,
        error,
        permissions: codes.length > 0,
        can: (...required) =>
          !loading && !error && hasPermissions(codes, ...required),
        reload: () => setRevision((n) => n + 1),
      }}
    >
      {children}
    </AccessContext.Provider>
  );
}
