import http from "../libs/Noga_Http";

const apiUrl = import.meta.env.VITE_API_URL;
if (!apiUrl)
  throw new Error(
    "L’adresse de l’API hospitalière (VITE_API_URL) est manquante.",
  );

let csrf: string | undefined;
export function setSessionCsrf(token?: string) {
  csrf = token;
}

const client = http.setBaseUrl(apiUrl.trim().replace(/\/+$/, ""));
client.useReq((request) => {
  if (csrf && request.method !== "GET" && !request.headers["X-CSRF-Token"])
    return {
      ...request,
      headers: { ...request.headers, "X-CSRF-Token": csrf },
    };
  return request;
});
export default client;
