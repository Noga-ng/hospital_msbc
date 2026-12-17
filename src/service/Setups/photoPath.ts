/** Les noms de fichiers sont bruts ; le backend doit retourner le nom non encodé. */
export function encodeFileName(raw: string): string {
  const value = raw.trim();
  if (!value || /[\\/]/.test(value) || value === "." || value === "..") return "";
  return encodeURIComponent(value);
}
export function attachmentSource(raw: string, base: string, directory: "facture" | "ordonnance"): string {
  const value = raw.trim();
  if (/^https?:\/\//i.test(value) || /^\/(?![\/\\])/.test(value) || /^blob:/i.test(value)) return value;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return "";
  const name = encodeFileName(value);
  return name ? `${base}/${directory}/${name}` : "";
}
