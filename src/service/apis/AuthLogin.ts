import type { FonctionUsers } from "../../Response";
import client from "../Client";
import { endPointLogin } from "../Setups/NormalizeEnv";

interface LoginInput {
  telephone: string;
  cin: string;
  hospitalName:string;
  password: string;
  remember: boolean;
  type: FonctionUsers;
  hospitalId: number;
}

export default async function login(input: LoginInput): Promise<void> {
  const response = await client.post<{ status: boolean; message?: string }>(
    "/" + endPointLogin,
    input,
    { credentials: "include", retries: 0, notifyUnauthorized: false },
  );
  if (!response.ok || response.data?.status !== true) {
    throw new Error(
      response.data?.message || "Connexion refusée par le serveur.",
    );
  }
}
