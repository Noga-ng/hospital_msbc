export function validateAttachment(file: File): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    return "Utilisez une image JPG, PNG ou WebP.";
  if (file.size === 0 || file.size > 3 * 1024 * 1024)
    return "Chaque pièce doit faire entre 1 octet et 3 Mo.";
  return null;
}

export function validateAmount(value: string): boolean {
  return (
    /^\d+$/.test(value) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) > 0
  );
}

/** Les anciennes cartes contiennent « identifiant date » ou « identifiantCODE ». */
export function memberIdFromQr(value: string): string {
  const text = value.trim();
  const legacy =
    text.match(/^(\d+)\s+\S+$/) || text.match(/^(\d+)[a-zA-Z][a-zA-Z0-9]*$/);
  return legacy?.[1] ?? text;
}
