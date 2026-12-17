# Intégration des permissions hospitalières — 11 décembre 2026

Base : hospital_msbc_corrige.zip + MSBC_permissions_etablissement.zip. Les fichiers backend ne sont pas modifiés. Le frontend ne contient ni SQL ni logique transactionnelle : AttribuePermissionsController orchestre les repositories Noga séparés.

## Contrat des routes

| Méthode | Route | Corps / réponse attendue |
| --- | --- | --- |
| GET | /permissions/hospital/{typeUsers} | status, permission, fonction, permissions (codes explicites) |
| GET | /permissions | data: [{id, hospitalId, code, libelle, module, description}] |
| GET | /permissions/functions | data: [{id, hospital_id, type, description, permissions}] |
| POST | /permissions/create | {hospitalId, code, libelle, module, description} |
| POST | /permissions/assign | {hospitalId, fonctionId, permissions: string[]} |
| PUT | /permissions/update | {id, libelle, description: string ou null} |
| DELETE | /permissions/delete/{id} | aucun corps |

Les mutations exigent une confirmation JSON `status: true`. Les erreurs sont affichées et les opérations ne sont pas réessayées automatiquement. Les cookies de session sont transmis par Noga_Http ; le client existant transmet également le jeton CSRF lorsqu'il est disponible.

Les réponses des listes sont attendues sous `{status:true,data:[...]}`. Les identifiants SQL positifs et sûrs sont vérifiés, ainsi que le périmètre hospitalier (`hospitalId` ou `hospital_id`). `libelle` est converti en `label` pour l'interface. Les permissions effectives acceptent une réponse directe ou sous `data` ; une liste explicite est désormais obligatoire pour **tous** les comptes. Un ancien booléen seul ne donne aucun droit, même à l'administrateur. Le backend doit renvoyer les codes effectifs des comptes principaux aussi.

## Interface

- Le catalogue conserve les identifiants SQL. Création par code connu de MSBC, édition du libellé et de la description, suppression avec confirmation. Le code et le module sont immuables.
- La liste des fonctions conserve les fonctions sans droits. L'attribution est par fonction, pas par utilisateur. Le tableau vide retire toutes les associations de la fonction, jamais le catalogue. Après chaque mutation, les données sont relues depuis le serveur.
- L'accès en lecture nécessite `permissions.view`, la gestion `permissions.manage` et un compte principal. Les quatre codes non délégables sont `permissions.manage`, `users.create`, `users.delete`, `facility.update`.
- Les formulaires de catalogue sont séparés de l'attribution. En cas de brouillon d'attribution, enregistrer ou annuler avant de modifier le catalogue.
- Les droits affichés ne constituent pas une protection du backend : chaque endpoint métier doit vérifier l'identité, l'affiliation et les droits serveur. Une session d'un autre utilisateur doit actualiser ses droits après révocation ; le backend doit refuser immédiatement les actions devenues interdites.

## Configuration

Fusionner les nouvelles variables de `.env.example` dans votre `.env` local. Ne pas remplacer votre `.env` réel. L'archive complète est fondée sur la dernière version disponible ici, pas sur les éventuelles modifications locales effectuées depuis.

```env
VITE_ADMIN_MY_PERMISSIONS_ENDPOINT=/permissions/hospital
VITE_ADMIN_PERMISSIONS_LIST_ENDPOINT=/permissions
VITE_ADMIN_PERMISSION_FUNCTIONS_ENDPOINT=/permissions/functions
VITE_ADMIN_PERMISSIONS_CREATE_ENDPOINT=/permissions/create
VITE_ADMIN_PERMISSIONS_ASSIGN_ENDPOINT=/permissions/assign
VITE_ADMIN_PERMISSIONS_UPDATE_ENDPOINT=/permissions/update
VITE_ADMIN_PERMISSIONS_DELETE_ENDPOINT=/permissions/delete
```

Le routeur PHP doit accepter `sous_users` (caractère `_`) ainsi que PUT et DELETE, et les autoriser dans sa politique CORS si nécessaire. Vérifier le format réel des méthodes `success()` et `error()` et les statuts HTTP. Vérifier les transactions Noga sur une seule connexion et le verrouillage concurrent dans le contrôleur d'attribution. La suppression en cascade nécessite la clé étrangère composite du schéma déjà proposé ; les fichiers `sql/` sont fournis à titre de référence, ne pas relancer une création de tables existantes.

## Vérifications

- 47 tests Node avec API simulée, dont deux tests du vrai service `adminApi.ts` utilisant Noga_Http et fetch simulé (routes, méthodes, JSON, session, refus et absence de retry).
- 93 fichiers TS/TSX analysés par transpilation TypeScript 5.8.3 sans diagnostic syntaxique. Ce n'est pas un contrôle de types complet.
- Environnement disponible : Node 22.16.0, pas de `node_modules`. Le build Vite, le lint, le type-check complet, Playwright et les tests contre le PHP/MySQL réel n'ont pas été exécutés. Les scénarios navigateur ont été mis à jour mais restent à valider.

Sur votre poste Node 24 : `npm test`, `npm run build`, `npm run lint`, `npm run test:browser`. Aucun changement de version des dépendances ou du lockfile. Pour préserver votre correction précédente, `entier()` accepte les DECIMAL MySQL entiers comme `500.00` et rejette `500.50`.
