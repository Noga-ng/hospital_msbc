> **Permissions — version du 11 décembre 2026 :** voir [docs/PERMISSIONS_BACKEND.md](docs/PERMISSIONS_BACKEND.md). Ce contrat remplace toutes les anciennes descriptions du système de permissions et leurs résultats de tests historiques.

> **Mise à jour :** les contrats session et permissions de la version stabilisée sont décrits dans [audit.md](audit.md). Ils prévalent sur les descriptions historiques ci-dessous. Le PHP doit fournir les droits effectifs et appliquer les contrôles côté serveur.

# Contrat API — espace hospitalier MSBC

Ces routes sont proposées pour le nouveau frontend. Aucun backend PHP n’est généré ni déployé dans cette livraison. Le préfixe est configurable par `VITE_HOSPITAL_ENDPOINT` (défaut `/hospital`). L’URL de base vient de `VITE_API_URL`.

## Format commun

Succès : `{ "status": true, "message": "OK", "data": ... }`.
Échec : code HTTP approprié et `{ "status": false, "message": "Explication" }`.
Les listes utilisent `data: { items: [], total: 0, page: 1, pageSize: 20 }` ; ne pas retourner du HTML. Les noms des champs sont sensibles à la casse. Les dates sont `YYYY-MM-DD`, les heures `HH:mm`, les montants des entiers en ariary. Les collections vides sont `[]`, jamais `null`.

| Méthode | Route | Entrées / résultat |
| --- | --- | --- |
| GET | `/hospital/dashboard` | Indicateurs et ordonnances récentes |
| GET | `/hospital/membres` | `q`, `statut`, `page`, `pageSize` ; liste de titulaires |
| GET | `/hospital/membres/{identifiant}` | Famille, couverture et éligibilité |
| GET | `/hospital/ordonnances` | `q`, `statut`, `page`, `pageSize` ; liste paginée |
| GET | `/hospital/ordonnances/{id}` | Ordonnance complète |
| GET | `/hospital/catalogue` | Tableau de tarifs de l’établissement en session |
| POST | `/hospital/catalogue` | Création d’un médicament ou d’un soin, avec unité et prix |
| POST | `/hospital/catalogue/{id}/prix` | Modification du prix unitaire avec contrôle de l’ancien prix |
| GET | `/hospital/consultations` | Liste paginée par date décroissante, recherche `q`, filtre `ordonnance` vide, `avec` ou `sans` |
| GET | `/hospital/consultations/{id}` | Consultation incluant bénéficiaire, motif, lignes, total, ordonnance et pièces éventuelles |
| POST | `/hospital/consultations` | `multipart/form-data`, consultation créée avec son identifiant |
| GET | `/hospital/rapports` | `page`, `pageSize` ; liste paginée |
| POST | `/hospital/rapports` | JSON ; rapport créé avec `id` |

`statut` vide signifie aucun filtre. Pour les membres : `active`, `expiree`, `en_attente`. Pour les ordonnances : `en_attente`, `validee`, `refusee`. `q` recherche les noms, CIN, téléphone, référence ou identifiant selon la collection. La fenêtre QR de la liste s’ouvre aussi via `/membres?scan=1`. La caméra ou une image donne l’identifiant, y compris pour une carte « identifiant date ». La route famille accepte un identifiant de titulaire, conjoint ou enfant et renvoie le dossier autorisé du titulaire.

La liste Membres récupère les pages du périmètre hospitalier en lecture seule. Les filtres et le compteur de rattache portent sur tous les résultats. Pour afficher le profil complet, transmettre les champs disponibles dans la réponse existante : `status` (`actif` ou `inactif`), `inscription` ou `date`, `age`, `profession`, `famille`, `district`, `arrondissement`, `region` et les informations d’état civil. Quand l’ancien format ne contient pas `status`, la liste utilise la couverture fournie. Le bouton d’ordonnance dépend exclusivement de `eligible` dans la réponse familiale.

## Membre et famille

```json
{
  "status": true,
  "data": {
    "titulaire": {
      "identifiant": "M001", "noms": "EXEMPLE", "prenoms": "Test",
      "type": "titulaire", "categorie": "Salam@", "couverture": "active",
      "expiration": "2026-12-05", "telephone": "0340000000", "cin": "000000000000",
      "adresse": "Toamasina", "naissance": "1990-01-01"
    },
    "beneficiaires": [
      { "identifiant": "E001", "noms": "EXEMPLE", "prenoms": "Enfant", "type": "enfant", "naissance": "2015-01-01" }
    ],
    "eligible": true,
    "motif": ""
  }
}
```

`beneficiaires` contient uniquement les conjoints/enfants, pas une seconde copie du titulaire. `eligible` est un booléen calculé par le serveur. `motif` explique un refus éventuel. Une absence de paiement ne doit jamais être traitée comme une couverture active.

## Catalogue de l’établissement

La session serveur détermine l’établissement sur chaque lecture et écriture. À la création, le corps JSON contient `type` (`soin` ou `medicament`), `libelle` (1 à 160 caractères), `unite` (1 à 60 caractères) et `prixUnitaire` (entier en Ar, zéro admis). Un article possède un identifiant stable. Un même libellé peut être tarifé différemment dans deux établissements. La liste renvoie les articles dans `data`. Les mutations renvoient l’article enregistré.

```json
{ "id": "s21", "type": "soin", "libelle": "Pansement", "unite": "acte", "prixUnitaire": 6000 }
```

Pour modifier un prix, le corps JSON contient par exemple `{"ancienPrix":6000,"prixUnitaire":6500}`. Le serveur compare l’ancien tarif avec la valeur en base et renvoie HTTP 409 si elle a changé.

## Consultation et ordonnance

Une consultation concerne un bénéficiaire du dossier et contient au moins une ligne. Elle peut comprendre uniquement des soins, uniquement des médicaments ou les deux. La liste des ordonnances inclut les consultations comportant un médicament ou une ordonnance jointe. L’historique des consultations inclut aussi les soins seuls. La recherche porte sur la référence, le bénéficiaire, son identifiant et le motif.

### Création multipart

| Champ | Valeur |
| --- | --- |
| `titulaire`, `identifiant` | Identifiants du titulaire et du bénéficiaire dans sa famille |
| `date`, `cause` | Date locale de consultation au format YYYY-MM-DD au plus tard aujourd’hui, motif de 1 à 4 000 caractères |
| `lignes` | Tableau JSON sérialisé, par exemple `[{"articleId":"s21","quantite":2,"prixUnitaire":6000}]` |
| `montant` | Total attendu en ariary, quantité × prix pour chaque ligne |
| `ordonnance`, `facture` | Images facultatives JPG, PNG ou WebP, 3 Mo maximum chacune |

Dans la même transaction, le serveur vérifie le bénéficiaire et sa couverture, retrouve chaque article dans le catalogue de l’établissement, valide les quantités entières strictement positives et recalcule le total. Un article apparaît une seule fois dans la consultation. Si un prix présenté à l’écran est périmé, il renvoie HTTP 409. Les fichiers sont vérifiés avant validation. Une nouvelle référence est attribuée au dossier. Le serveur enregistre avec chaque ligne le libellé, le type, l’unité, la quantité et le prix appliqué. La lecture de l’historique utilise ces valeurs enregistrées.

### Exemple de consultation enregistrée

```json
{
  "id": "c1", "reference": "CNS-001", "identifiant": "E001", "titulaire": "M001",
  "nom": "EXEMPLE Enfant", "categorie": "Famille", "date": "2026-11-07",
  "cause": "Renouvellement de pansement", "statut": "en_attente",
  "montant": 12000, "avecOrdonnance": false,
  "lignes": [
    { "articleId": "s21", "type": "soin", "libelle": "Pansement", "unite": "acte", "quantite": 2, "prixUnitaire": 6000 }
  ]
}
```

Les consultations peuvent fournir `factureUrl` et `ordonnanceUrl` vers des pièces à accès contrôlé. Les anciennes ordonnances conservent leur référence, leur montant et leurs pièces. Lorsque leur détail de facturation est inconnu, le frontend affiche leur montant global. Pour ces anciennes ordonnances uniquement, l’absence du champ `avecOrdonnance` équivaut à `true`. Les nouvelles consultations renvoient ce booléen explicitement. Le formulaire envoie une requête par validation et le client HTTP ne réessaie pas automatiquement une écriture.

## Rapports

Exceptionnel :
```json
{ "type": "exceptionnel", "date": "2026-11-07", "cause": "Incident", "contenu": "Description de l’événement." }
```

Fin de service :
```json
{ "type": "fin_service", "date": "2026-11-07", "entree": "08:00", "sortie": "17:00", "ordonnes": 5, "nonOrdonnes": 2 }
```

Réponse : objet envoyé enrichi d’un `id` serveur dans `data`. `cause` ≤ 200 caractères ; `contenu` ≤ 10 000. Les compteurs sont des entiers ≥ 0. Une sortie antérieure à l’entrée représente le lendemain. Les noms/identifiants de l’utilisateur proviennent de la session serveur, pas du formulaire.

## Tableau de bord

```json
{
  "status": true,
  "data": { "membres": 120, "ordonnances": 42, "enAttente": 3, "montant": 520000, "recentes": [] }
}
```

Indicateurs cumulatifs sur le périmètre de l’établissement autorisé : `membres` = titulaires accessibles ; `ordonnances` = nombre de dossiers ; `enAttente` = nombre de dossiers en attente ; `montant` = somme des montants enregistrés. `recentes` contient les dernières ordonnances, triées par date décroissante (format ci-dessus). Ne pas présenter ces totaux comme un bilan journalier.

## Connexion et session

| Appel configuré par défaut | Rôle |
| --- | --- |
| `POST /auth/hospital/verification` | Vérifie `telephone`, `cin`, `password` et `remember`. Renvoie le type de compte et, pour un administrateur, les établissements accessibles |
| `POST /connection/hospital` | Reçoit les mêmes identifiants avec le `type` vérifié et `rattachementId`, le champ de sélection commun aux deux archives |
| `GET /auth/session/{VITE_AUTH_KEY}` | Confirme la session hospitalière par cookie |
| `POST /auth/logout` | Ferme la session avec `{ logout: true, id, key }` |

La liste d’établissements peut se nommer `hospitals` ou `rattachements`. Chaque entrée contient `id`, `identifiant`, `noms`, `responsable` et éventuellement `photo`. Pour une connexion directe, la vérification peut fournir `hospitalId` ou `rattachementsId`. Le frontend transmet au contrôleur le type effectivement renvoyé parmi `administrateur`, `sous_users`, `hospital` et le libellé historique `rattachement`.

La session d’établissement utilise `hospital_id` ou `rattachement_id`, `hospitalName` ou `groupes`, et `type_session`. Les sessions administrateur et sous-utilisateur contiennent également `users_id`. Les champs `users_noms`, `users_prenoms`, `users_photo`, `responsable` et `photo` alimentent l’affichage. Les écritures transmettent `X-CSRF-Token` si la session fournit `csrfToken`.

Pour un ancien serveur qui expose uniquement `/auth/session`, laisser `VITE_AUTH_KEY` vide. La déconnexion utilise alors `{ logout: true, cin }`. Une session plate qui fournit uniquement le compte personnel (`id`, `noms`, `prenoms`, etc.) donne accès aux soins et au profil personnel. L’administration et les historiques partagés nécessitent un identifiant d’établissement confirmé.

## Création administrative d’un établissement

Les routes de création hospitalière suivantes sont le contrat à raccorder au PHP. La référence `rattache` fournissait un parcours de création et un formulaire dont l’enregistrement était simulé.

| Étape | Route configurée | Données |
| --- | --- | --- |
| Autoriser depuis le choix administrateur | `POST /auth/hospital-creation` | Identifiants de connexion, `type=administrateur`, `affiliateName=hospital`. Le serveur ouvre la session temporaire |
| Vérifier l’accès direct au formulaire | `GET /auth/tmpSession/{VITE_AUTH_TMPS_KEY}` | Enveloppe JSON avec `data.id`, `data.type_session=administrateur` et éventuellement `noms`, `prenoms`, `affiliateName`, `csrfToken` |
| Enregistrer l’établissement | `POST /hospital/etablissements` | FormData avec `nom`, `typeHospital`, `responsable`, `telephone`, `activite`, `description`, `cin`, `email`, `adresse`, `ville`, `region`, `affiliateName` et un fichier `photo` facultatif |

`typeHospital` accepte `hopital_public`, `hopital_prive`, `centre_medical` ou `pharmacie`. Le serveur vérifie l’administrateur et le périmètre hospitalier, crée l’établissement et son accès, puis clôt la session temporaire. Après une réponse `status: true`, l’administrateur peut se reconnecter et sélectionner le nouvel établissement. Annuler appelle `/auth/logout` avec la clé de création. Les deux routes POST se règlent avec `VITE_HOSPITAL_CREATION_ACCESS_ENDPOINT` et `VITE_HOSPITAL_CREATE_ENDPOINT`.

## Services repris de rattache

| Fonction | Contrat utilisé |
| --- | --- |
| Autorisation d’administration | `GET /permissions/hospital/{type}?userId=…&affiliateId=…&affiliateType=hospital`. Réponse `{ "status": true, "permission": true, "fonction": ["administrateur"], "permissions": ["members.view"] }`. Le même résultat pilote le menu et les routes |
| Comptes du personnel | `GET /recuperation-sous-users/{hospitalId}?type=hospital` et routes configurées dans `VITE_ADMIN_*`. Le champ `permissions` de chaque compte contient les codes déjà attribués |
| Catalogue et attribution des droits | `GET /permissions` renvoie `data: [{ id, hospitalId, code, libelle, module, description }]`. `GET /permissions/functions` renvoie les fonctions et leurs codes. `POST /permissions/assign` reçoit `{ hospitalId, fonctionId, permissions }`. Voir le contrat actualisé. |
| Profil récent | `GET /compteData/{id}?type=…`. Le profil d’établissement utilise `VITE_HOSPITAL_PROFILE_UPDATE_ENDPOINT` (proposition `/hospitalUpdate`), celui du personnel `VITE_ADMIN_USERS_UPDATE_ENDPOINT`. Les deux envoient des champs multipart. Pour le profil d’établissement, `groupes` contient le nom et `id` l’identifiant interne |
| Profil personnel ancien et mot de passe | Le profil provient de la session plate. Sa mise à jour utilise `VITE_PROFILE_UPDATE_ENDPOINT`. Le changement de mot de passe utilise `VITE_PASSWORD_CHANGE_ENDPOINT` |
| Journal des autres opérations | `GET /historique-auther/{hospitalId}` avec `userId`, `type` et `affiliateType=hospital`. Une liste vide est représentée par `data: []` |

L’API détermine les établissements autorisés depuis la session et contrôle ce périmètre pour chaque lecture ou écriture. Un HTTP 401 sur un service privé expire la session côté interface. Un HTTP 403 refuse l’opération. Pour deux origines différentes, configurer CORS pour l’origine de l’application, les cookies et l’en-tête CSRF.

## Correspondances fonctionnelles

| Ancien hospital.zip | Nouveau frontend |
| --- | --- |
| `recuperationMembres.js`, `SearchMembres.php`, `searchMembresQr.php` | `Membres.tsx`, `QrScanner.tsx`, GET membres |
| `recuperationModalMembre.php` | `MemberState.tsx`, GET famille |
| `AddrpMembre.php` | `ConsultationForm.tsx`, POST consultations |
| `recupereOrdList.php`, `modalInfosOrds.php` | `Prescriptions.tsx`, `PrescriptionDetail.tsx` |
| `addrpUser.php` | Rapport `fin_service` |
| `addExceptRp.php` | Rapport `exceptionnel` |

Les scripts historiques ne sont pas copiés dans le dossier public : ils nécessitent leur contexte PHP et leurs contrôles serveur. Les actions historiques de tâches non exposées dans l’écran hospitalier principal ne sont pas présentées comme des fonctions hospitalières.
