export type FonctionUsers = "administrateur" | "sous_users" | "hospital";

export interface HospitalChoice {
  id: number;
  identifiant: string | number;
  noms: string;
  responsable: string;
  photo?: string;
}

export interface UsersFullName {
  noms: string;
  prenoms: string;
  fonction: string;
  photo?: string;
}

export interface VerificationResponse {
  status: boolean;
  message?: string;
  type?: FonctionUsers;
  users?: UsersFullName;
  hospitals?: HospitalChoice[];
  hospitalId?: number;
}

export interface SessionResponse<T> {
  status: boolean;
  message?: string;
  data: T;
}

export interface CategorieValues {
  id: number;
  type: string;
  montant: number;
  nombres: number;
}

export interface DataSession {
  hospitalId: number;
  identifiant: string;
  groupes: string;
  responsable: string;
  telephone: string;
  photo: string;
  type_session: FonctionUsers;
  categorie: string;
  users_id: number;
  users_noms: string;
  users_prenoms: string;
  users_cin: string;
  users_telephone: string;
  users_fonction: string;
  users_type: string;
  users_photo: string;
  listCategorie: CategorieValues[];
  csrfToken?: string;
}
