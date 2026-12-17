> **Permissions — version du 11 décembre 2026 :** voir [docs/PERMISSIONS_BACKEND.md](docs/PERMISSIONS_BACKEND.md). Ce contrat remplace toutes les anciennes descriptions du système de permissions et leurs résultats de tests historiques.

# Audit et stabilisation — MSBC Hospital 1.0.0

**Source :** `hospital_msbc(2).zip`, version 1.0.0. Cette livraison est une copie corrigée, pas une réécriture de l'application. Les composants, le design, les routes PHP existantes, Noga_Http, le verrou de dépendances et les modules métier ont été conservés autant que possible. Le backend PHP n'était pas fourni : les contrats nouveaux ou ambigus sont explicités ci-dessous.

## Résultats vérifiés

| Vérification | Résultat |
|---|---|
| Tests unitaires d'origine (13, actualisés au contrat réel) | 13 réussis |
| Régressions de l'audit précédent (12) | 12 réussis |
| Tests de permissions, catégories et pièces (10) | 10 réussis |
| Total | **35 réussis, 0 échec** |
| Analyse syntaxique TypeScript/TSX avec TypeScript 5.8.3 | **94 fichiers, 0 erreur syntaxique** |
| Typage strict isolé de `Auth/policy.ts`, `Auth/session.ts`, `photoPath.ts` | Réussi |
| Syntaxe du scénario navigateur (`node --check`) | Réussie |
| Installation npm hors ligne | Bloquée : ENOTCACHED (`zod-validation-error` absent du cache) |
| Build complet, ESLint, Playwright | Non validés : dépendances indisponibles et Node 22.16.0 au lieu de 24.22.1 exigé |
| Tests de l'API PHP et de la base | Non exécutés : backend non fourni |

Les logs sont dans `docs/verification/`. Les tests utilisent des données fictives, aucun dossier réel ni API médicale de production. Une analyse syntaxique n'est pas un build ni une preuve d'absence d'erreurs de typage dans tout le projet.

## 1. Journal des corrections

| Priorité | Fichiers | Correction / raison |
|---|---|---|
| P0 | `Auth/AuthProvide.tsx`, `Auth/session.ts`, `Response.ts` | Réactivation de `normalizeSession`, validation de l'établissement et de l'acteur, catégorisation sûre, CSRF optionnel fourni par le serveur, suppression de session en cas de vérification échouée, vidage du cache lors d'une transition de session. |
| P0 | `service/hospital/establishment.ts`, `components/Etablissement/CreateHospital.tsx` | Retrait de `mdp` du contrat de session temporaire et du rejeu du mot de passe. Enregistrement confirmé puis nouvelle connexion ; ne pas refaire une création déjà confirmée. Le PHP doit aussi cesser de renvoyer `mdp`. |
| P0 | `Administration/UsersPage.tsx`, `service/admin/adminApi.ts`, `FormulaireUsers.tsx` | Plus de préremplissage du mot de passe à partir de `code` ; mot de passe facultatif en modification ; confirmation et validation ; liste d'utilisateurs reconstruite à partir des seuls champs utiles, pas de secrets dans les exports via l'objet normalisé. Le PHP doit supprimer les secrets de ses réponses. |
| P1 | `Auth/policy.ts`, `AccessProvider.tsx`, `AdminAccess.tsx`, `access.ts`, `SessionLanding.tsx`, `App.tsx`, `NavBar.tsx` | Référentiel des permissions, vérification par code, menu filtré, accès URL protégé, état d'erreur et rechargement, redirection après connexion vers un module accessible. |
| P1 | `PermissionsPage.tsx`, `adminApi.ts`, `admin/contracts.ts` | Modèles de droits par fonction, `fonctionId` visible, sélection explicite puis enregistrement, droits inconnus/non détenus/non délégables bloqués, validation des réponses PHP. Correction `hospital_id` → `hospitalId`. |
| P1 | `UsersPage.tsx`, `createUsers.tsx`, `FormulaireUsers.tsx` | Suppression des `canUpdate = true` etc., contrôles dans les actions, interdiction de modifier son propre compte via l'administration, choix de fonction numérique et valide, transmission explicite des identifiants, blocage du changement de fonction ou mot de passe par un sous-utilisateur. |
| P1 | `Catalogue.tsx`, `ConsultationForm.tsx`, `Compte.tsx`, `PasswordChangeForm.tsx`, `AutreHistorique.tsx`, `NavBar.tsx` | `getSessionUserId()` remplace les fallbacks erronés avec `??` ; établissement avec `users_id: 0` utilise son `hospitalId` comme acteur. L'API doit distinguer type et identifiant. |
| P1 | `Catalogue.tsx`, `Reports.tsx`, `MemberState.tsx`, `ConjointState.tsx`, `EnfantsState.tsx`, `InfoModal.tsx` | Contrôle des actions d'écriture et boutons, respect des droits de création et de l'éligibilité du dossier pour les boutons ordonnance. Le serveur doit revérifier l'éligibilité à chaque création. |
| P1 | `Hospital/useResource.ts` | Résultat associé au chargeur, à la révision ET à l'identifiant ; pas d'affichage d'un ancien dossier pendant le chargement du nouveau ; annulation et gestion d'une exception synchrone. |
| P1 | `ConsultationForm.tsx` | Verrou avant la première opération asynchrone ; `ResizeImg(file, 3)` ; insertion du fichier redimensionné dans `FormData` ; erreur visible si la compression échoue. |
| P1 | `PrescriptionDetail.tsx`, `photoPath.ts`, `NavBar.tsx` | Dossiers facture/ordonnance remis dans le bon ordre, URL commune à l'image et au lien, logo hospitalier résolu, contrôle des schémas de document, dossier photo selon la provenance réelle. |
| P1 | `service/hospital/catalogue.ts`, `hospital/contracts.ts` | Rejet des chaînes vides, hexadécimales et exponentielles ; prix et quantités entiers sûrs ; contrôle du dépassement du montant ; `presentation: string | null` cohérente. |
| P1 | `PrescriptionDetail.tsx`, `ConsultationForm.tsx`, `MemberState.tsx`, `InfoModal.tsx` | Identifiants, CIN et références non convertis en `Number`, conservation des zéros initiaux et des grands identifiants. Le backend doit les fournir en chaînes. |
| P1 | `Reports.tsx` | Signature du chargeur `useResource` corrigée, utilisation de `groupes`, CSRF optionnel, droit `reports.create` requis pour envoyer un rapport. |
| P2 | `Login.tsx` | Type de compte sélectionné contrôlé avec le type confirmé par PHP, identifiant d'établissement requis pour les connexions directes, arrivée dans l'espace autorisé plutôt que dashboard systématique. |
| P2 | `Membres.tsx` | Le scan pour créer une consultation transmet l'identifiant du bénéficiaire sélectionné, non celui du titulaire par erreur. |
| P2 | `tests/`, `.env.example`, `README.md` | Tests adaptés, nouveaux scénarios ciblés, endpoint de permissions aligné sur l'archive originale. `.env` réel exclu ; copier le modèle et adapter les routes locales. |

## 2. Permission des utilisateurs selon leurs fonctions

**Deux notions distinctes :** `type_session` est le type de compte (`administrateur`, `hospital`, `sous_users`). `fonctionId` / `users_fonction` décrivent la fonction métier d'un sous-utilisateur, choisie depuis `/fonction-sous_users`. Le nom de fonction ne constitue pas en soi une autorisation. Les codes effectifs sont décidés côté PHP. Le formulaire de permissions propose des modèles de départ, pas un octroi automatique. Aucun ID de fonction n'a été inventé.

### Modèles proposés (à adapter à l'organisation réelle)

| Fonction | Droits proposés |
|---|---|
| Accueil / réception | Dossiers membres en lecture |
| Personnel soignant | Membres, catalogue en lecture, consultation en lecture et création |
| Pharmacie / catalogue | Lecture, ajout et modification des tarifs (pas de suppression par défaut) |
| Gestion / secrétariat | Membres, historique, consultations, tableau de bord, rapports |
| Responsable du personnel | Lire/modifier les informations non privilégiées des utilisateurs, activer/désactiver, lire les droits |
| Administrateur MSBC / compte établissement | Droits effectifs donnés par l'API ; compatibilité avec le booléen historique |

La création/suppression des comptes, la modification de leur fonction ou réinitialisation du mot de passe par un tiers, la gestion des permissions et la modification de l'établissement sont réservées aux comptes principaux dans cette version, choix conservateur en l'absence du backend. Le PHP doit implémenter la même politique, notamment empêcher un responsable délégué de changer la fonction ou le mot de passe d'un autre compte. Un sous-utilisateur peut modifier son propre profil depuis Mon compte, pas ses privilèges. Les modèles peuvent être adaptés dans `src/Auth/policy.ts`.

### Comment attribuer les droits

1. Se connecter avec le compte établissement ou administrateur autorisé.
2. Dans Utilisateurs, créer le compte et sélectionner la fonction réelle provenant de `/fonction-sous_users`.
3. Ouvrir Gestion des permissions et sélectionner l'utilisateur (nom, fonction et ID de fonction).
4. Choisir un modèle, adapter les cases, puis enregistrer. Le modèle remplace la sélection, mais ne l'enregistre pas automatiquement. Seuls les codes présents dans le catalogue PHP et délégables sont proposés.
5. Reconnecter le sous-utilisateur ou actualiser ses droits. Il ne voit que les routes et actions accessibles. Un appel direct à une route refusée affiche un message d'accès refusé.

## 3. Contrat backend PHP à intégrer (important)

L'archive React contient déjà `GET /permissions/hospital/{type}`, `GET /permissions`, `POST /permissions/assign` et `/fonction-sous_users`. La version corrigée conserve ces routes. Le fichier `.env.example` a été aligné avec le vrai endpoint de l'archive (`/permissions/hospital`).

### Permissions effectives

```http
GET /permissions/hospital/sous_users?userId=19&affiliateId=7&affiliateType=hospital
```

```json
{
  "status": true,
  "permission": true,
  "fonction": ["SOIGNANT"],
  "permissions": ["members.view", "catalogue.view", "consultations.view", "consultations.create"]
}
```

Le format imbriqué `{ "status": true, "data": { "permission": true, "fonction": [], "permissions": [] } }` est aussi accepté. `fonction` n'est plus comparée à `type_session` : les noms de fonction métier peuvent être différents. `permissions` doit contenir des codes effectifs (calculés côté PHP à partir de la fonction et des attributions). Une réponse `permission: false` bloque les accès métier. Si `permissions` est absente pour un `sous_users`, aucun droit métier n'est donné. Pour les comptes principaux uniquement, `permission: true` sans liste conserve le comportement historique (tous les codes reconnus) ; retourner une liste explicite est préférable. Une liste vide reste une liste vide, même pour un compte principal.

### Catalogue et enregistrement

`docs/permissions.catalogue.json` contient les 19 codes reconnus par le frontend, prêts à être importés/associés aux fonctions côté PHP. `GET /permissions` doit renvoyer `{ "status": true, "data": [{"code":"members.view","label":"Consulter les membres","description":"..."}] }` avec les codes réels disponibles. La liste `/recuperation-sous-users/{hospitalId}` doit inclure `fonctionId`, `fonction` et `permissions: string[]` pour chaque compte. Ne pas renvoyer de mot de passe, hash ou code secret.

`POST /permissions/assign` conserve `{ "id": 19, "permissions": ["members.view"] }`. Le PHP doit vérifier l'acteur authentifié, le périmètre de l'établissement, le compte cible, les droits délégables et refuser les élévations de privilèges. L'interface ne crée pas automatiquement de nouvelles fonctions ni de table de droits ; aucun endpoint de mise à jour d'une fonction entière n'était fourni. Les modèles sont appliqués compte par compte. Pour des fonctions centralisées, implémenter la relation fonction → permissions dans PHP/SQL et calculer les codes effectifs dans le endpoint ci-dessus.

### Session

`DataSession.hospitalId` et `users_id` restent numériques ; les autres identifiants métier (référence, CIN, téléphone) restent textuels. `csrfToken` est optionnel : quand le PHP le fournit, le client ajoute `X-CSRF-Token` aux mutations. L'absence de token n'est pas une preuve de protection CSRF. Le backend doit choisir et imposer la politique CSRF. Le compte `hospital` peut renvoyer `users_id: 0` ; l'acteur envoyé est alors `hospitalId`. Pour administrateur/sous_users, c'est `users_id`. L'API doit toujours tirer l'identité du cookie de session et non faire confiance aux ID fournis. En cas de collision d'ID, stocker également le type d'acteur. Vérifier que le endpoint de changement de mot de passe attend bien l'ID du compte authentifié (et non celui de l'établissement pour un administrateur).

### Création d'établissement

Le endpoint de session temporaire ne doit plus retourner `mdp`. Après `createEstablishment`, l'interface confirme et propose de se reconnecter. Le backend peut ultérieurement créer directement la nouvelle session authentifiée ; cette évolution est volontairement non simulée. En cas de mot de passe existant déjà exposé au navigateur, supprimer ce champ à la source et analyser l'exposition.

### Fichiers et sécurité

Les noms de fichiers doivent être retournés bruts (non encodés), ou sous forme d'URL autorisée ; l'interface encode une fois les noms bruts. Les factures et ordonnances doivent être protégées par un contrôle de session + établissement + droit de lecture sur le serveur (ou URLs signées brèves). Contrôler les MIME réels, poids, dimensions, accès, montants et éligibilité côté serveur. Ne jamais publier les secrets dans `VITE_*` (ils sont visibles dans le bundle). La clé d'idempotence serveur / transaction SQL, les contrôles d'isolation, les limites métier et la sécurité des cookies/CORS restent à auditer dans PHP. Le verrou React ne garantit pas l'absence de doublon si la réponse réseau est perdue.

## 4. Installation et tests (Windows PowerShell)

```powershell
cd hospital_msbc
Copy-Item .env.example .env
# Adapter les URL et routes à ton backend local. Node 24.22.1 exigé par package.json.
npm ci
npm test
npm run lint
npm run build
npx playwright install chromium
npm run test:browser
npm run dev
```

Dans cet environnement, les tests unitaires ont été lancés avec `node --experimental-strip-types --test tests/*.test.mjs` (Node 22.16.0). Avec le Node 24 prévu par le projet, utiliser `npm test`. Le scénario `tests/browser.mjs` a été réécrit pour le nouveau contrat (session, permissions, accès direct, boutons lecture seule) ; il utilise Vite + Playwright et intercepte tous les appels API. Il remplace l'ancien scénario devenu incompatible ; les parcours métier complets (QR, facturation, impressions, création établissement) doivent être retestés manuellement et/ou étendus dans Playwright avec le nouveau contrat. Ce scénario n'a pas été exécuté avec succès ici.

## 5. Recette manuelle avant production

- Les trois connexions, erreur d'identifiants, établissement direct avec `users_id: 0`, changement d'établissement et déconnexion.
- Sous-utilisateur sans droits, soignant, pharmacien, réception et responsable : accès via navigation ET saisie directe d'URL. Tester un HTTP 403 sur chaque action interdite, y compris en appelant PHP sans React.
- Modification des droits et révocation côté serveur ; actualiser les permissions et vérifier que les écrans se ferment ou refusent l'accès. Tester l'isolation des deux établissements.
- Création établissement sans `mdp` dans la réponse de session, puis reconnexion ; création utilisateur, changement fonction, modification profil et mot de passe.
- Consultations avec articles catalogue et hors catalogue, facture 75/80 mm, pièces jointes, QR, navigation patient A → B, doublons et contrôle montant.
- Rapports, tableau de bord, historique, export Excel et rendu mobile/desktop.

## Limites de la livraison

Aucun fichier PHP/SQL n'a été fourni ou modifié. Les permissions frontend sont une protection d'interface, pas un contrôle de sécurité suffisant. Le build, le lint et les scénarios navigateur restent à valider sur Node 24 avec les dépendances installées. Les réglages de TypeScript strict n'ont pas été activés globalement sans pouvoir valider le projet complet. Les versions déclarées et le lockfile n'ont pas été remplacés. Pas de déclaration de conformité ou de sécurité production.
