import { useEffect, useState } from "react";

export function useResource<T>(
  load: (id: number | string, signal: AbortSignal) => Promise<T>,
  id?: number | string,
) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    load: typeof load;
    revision: number;
    id: number | string | undefined;
    data: T | null;
    error: string;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => load(id ?? "", controller.signal))
      .then((data) => {
        if (!controller.signal.aborted)
          setResult({ load, id, revision, data, error: "" });
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setResult({
            load,
            id,
            revision,
            data: null,
            error:
              cause instanceof Error ? cause.message : "Connexion impossible.",
          });
      });

    return () => controller.abort();
  }, [load, id, revision]);

  const current =
    result?.load === load && result.id === id && result.revision === revision ? result : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? "",
    loading: !current,
    reload: () => setRevision((value) => value + 1),
  };
}
