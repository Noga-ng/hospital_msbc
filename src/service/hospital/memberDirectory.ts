import type { Member, MembreListe, Page } from "./contracts";

export function memberStatus(member: MembreListe|Member) {
  if (member.status === "actif") return "active";
  if (member.status === "inactif") return "pending";
  switch (member.couverture) {
    case "active": return "active";
    case "expiree": return "expired";
    case "en_attente": return "pending";
    default: return "unknown";
  }
}
export function memberStatusLabel(member: MembreListe|Member) {
  return { active: "Actif", pending: "En attente", expired: "Expiré", unknown: "Non renseigné" }[memberStatus(member)];
}

export function memberAge(person: MembreListe) {
  if (person.age != null && String(person.age).trim()) return String(person.age).replace(/\s*ans?\s*$/i, "").trim();
  const date = person.naissance?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!date) return "";
  const [,year,month,day] = date.map(Number);
  const now = new Date();
  const birth = new Date(year, month - 1, day);
  if (birth > now || birth.getFullYear() !== year || birth.getMonth() !== month - 1 || birth.getDate() !== day) return "";
  const beforeBirthday = now.getMonth()+1 < month || (now.getMonth()+1 === month && now.getDate() < day);
  return String(now.getFullYear() - year - Number(beforeBirthday));
}

export function formatMemberId(value: string) {
  const text = String(value ?? "");
  return /^\d+$/.test(text) ? text.replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f") : text;
}

// La liste du rattachement filtre tous les titulaires en mémoire et affiche leur nombre total.
export async function collectMemberPages(load: (page: number) => Promise<Page<Member>>): Promise<Member[]> {
  const records = new Map<string, Member>();
  let pages = 1;
  for (let number = 1; number <= pages; number++) {
    const page = await load(number);
    if (!Array.isArray(page?.items) || Number(page.page) !== number || !Number.isSafeInteger(Number(page.pageSize))
      || Number(page.pageSize) < 1 || !Number.isSafeInteger(Number(page.total)) || Number(page.total) < 0) {
      throw new Error("La liste des membres reçue est invalide.");
    }
    if (number === 1) pages = Math.ceil(Number(page.total) / Number(page.pageSize));
    for (const member of page.items) {
      if (member?.identifiant == null || !String(member.identifiant).trim() || typeof member.noms !== "string") continue;
      const identifiant = String(member.identifiant);
      if (!records.has(identifiant)) records.set(identifiant, { ...member, identifiant });
    }
    if (!page.items.length) break;
  }
  return Array.from(records.values());
}
