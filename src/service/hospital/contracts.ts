import type { establishmentTypes } from "./establishment";

export interface ApiResponse<T> {
  status: boolean;
  message?: string;
  data: T;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type PasswordKey = "password" | "confirmPassword";

export interface MembreListe {
  identifiant: string;
  idTitulaire: string;
  titre: "titulaire" | "conjointes" | "enfant";
  age: string;
  noms: string;
  prenoms: string | null;
  naissance: string | null;
  photo: string | null;
  cin: string | null;
  telephone: string | null;
  profession: string | null;

  adresse: string | null;
  district: string | null;
  inscription: string | null;
  categorie: string | null;

  expiration: string;
  status: "actif";
  couverture: "active";
}

export interface Person {
  identifiant: string;
  noms: string;
  prenoms: string;
  type: "titulaire" | "conjointes" | "enfant";
  naissance?: string;
  lieuNaissance?: string;
  age?: number | string;
  genre?: string;
  famille?: string;
  profession?: string;
  ecole?: string;
  delivrance?: string;
  origine?: string;
  district?: string;
  telephone?: string;
  cin?: string;
  photo?: string;
}

export interface Member extends Person {
  categorie: string;
  adresse?: string;
  couverture: "active" | "expiree" | "en_attente";
  expiration?: string;
  status?: "actif" | "inactif";
  inscription?: string;
  date?: string;
  arrondissement?: string;
  region?: string;
}

export interface Family {
  titulaire: Member | MembreListe;
  conjoint: Person;
  enfant: Person[];
  eligible: boolean;
  nombreDeMembre: number;
}

export type ArticleType = "medicament" | "soin";

export interface Tarif {
  id: string;
  type: ArticleType;
  libelle: string;
  dci?: string | null;
  presentation: string | null;
  unite: string;
  prixUnitaire: number;
}

export type NouveauTarif = Omit<Tarif, "id"> & {
  userId: number;
  hospitalId: number;
};

export interface LigneConsultation {
  articleId: string | null;
  type: ArticleType;
  libelle: string;
  dci?: string | null;
  presentation: string | null;
  unite: string;
  quantite: number;
  prixUnitaire: number;
}

export interface LigneConsultationEnregistree {
  id: string;
  articleId: string | null;
  type: ArticleType;
  libelle: string;
  dci: string | null;
  presentation: string | null;
  unite: string;
  quantite: number;
  prixUnitaire: number;
  montant: number;
}

export interface Prescription {
  id: string;
  reference: string;

  // Identification du patient
  identifiant: string;
  titulaire: string;
  noms: string | null;
  prenoms: string | null;
  photo: string | null;
  cin: string | null;
  naissance: string | null;
  telephone: string | null;
  titre: "titulaire" | "conjoint" | "conjointes" | "enfant" | null;
  patient: string;

  // Établissement et utilisateur
  hospitalId: number;
  userId: number;

  // Consultation
  cause: string;
  date: string;
  montant: number;

  // Pièces justificatives
  ordonnance: string | null;
  facture: string | null;
  avecOrdonnance: boolean;

  // Soins et médicaments enregistrés
  lignes: LigneConsultationEnregistree[];
}

export type PrescriptionResume = Pick<
  Prescription,
  | "id"
  | "reference"
  | "identifiant"
  | "titulaire"
  | "noms"
  | "prenoms"
  | "patient"
  | "titre"
  | "date"
  | "montant"
  | "ordonnance"
  | "avecOrdonnance"
>;

export interface Consultation {
  id: string;
  reference: string;
  identifiant: string;
  titulaire: string;
  nom: string;
  categorie: string;
  date: string;
  cause: string;
  montant: number;
  statut: "en_attente" | "validee" | "refusee";
  factureUrl?: string;
  ordonnanceUrl?: string;
  lignes?: LigneConsultation[];
  avecOrdonnance?: boolean;
}
// Les dossiers antérieurs au catalogue conservent le montant et les pièces enregistrés.

export interface ConsultationCreated {
  id: string;
  reference: string;
}

export interface ActivityReport {
  id: string;
  type: "exceptionnel" | "fin_service";
  date: string;
  cause?: string;
  contenu?: string;
  entree?: string;
  sortie?: string;
  ordonnes?: number;
  nonOrdonnes?: number;
}

export interface ConsultationParJour {
  date: string;
  total: number;
}

export interface DashboardData {
  annee: number;
  dateFin: string;

  consultations: number;
  ordonnances: number;
  soins: number;
  medicaments: number;
  montant: number;

  consultationsParJour: ConsultationParJour[];
}

export type EtablissementType = keyof typeof establishmentTypes;

export interface CreateEtablissement {
  noms: string;
  type: EtablissementType;
  activite: string;
  description?: string;
  responsable: string;
  telephone: string;
  cin: string;
  email: string;
  adresse: string;
  ville: string;
  region: string;
  photo?: File | null;
  affiliateName: "hospital";
  password: string;
  confirmPassword: string;
}
