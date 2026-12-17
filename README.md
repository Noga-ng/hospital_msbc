> **Permissions — version du 11 décembre 2026 :** voir [docs/PERMISSIONS_BACKEND.md](docs/PERMISSIONS_BACKEND.md). Ce contrat remplace toutes les anciennes descriptions du système de permissions et leurs résultats de tests historiques.

# Version stabilisée — lire [audit.md](audit.md)

Consulter le bilan, le contrat de permissions PHP et les tests avant l’installation. Le fichier `.env` original est exclu : copier `.env.example` en `.env` et adapter les paramètres.

# MSBC · Espace hospitalier

Application React et TypeScript fondée sur la version fournie de `rattache`. La connexion, le menu latéral, le compte et l’administration reprennent son organisation. Les parcours hospitaliers comprennent les dossiers familiaux, le scan de carte, les consultations, les ordonnances et les rapports.

## Démarrer en local

Avec Node 24.22.1 ou une version compatible avec `package.json`, ouvrir un terminal dans le dossier qui contient ce fichier.

```sh
npm ci
npm run dev
```

Vite démarre sur `http://localhost:5171`. Le modèle `.env.example` cible l’API de développement sur `http://localhost:8000`. Adapter l’adresse de l’API, celle des photos et les routes du contrôleur PHP dans ce fichier. Les mêmes paramètres figurent dans `.env.example`.

## Parcours disponibles

| Accès | Fonction |
| --- | --- |
| `/`, `/login` | Accueil, vérification des identifiants et choix de l’établissement pour un administrateur |
| `/msbc/create-hospital` | Création d’un établissement depuis la sélection administrateur. Une session temporaire autorisée est requise |
| `/dashboard` | Indicateurs hospitaliers et dernières ordonnances |
| `/membres`, `/membres/:id` | Liste et fiche membre en lecture seule. La fenêtre « Scanner un QR code » accepte la caméra ou une image. Le raccourci du tableau de bord ouvre la même fenêtre |
| `/consultations/nouvelle`, `/consultations/nouvelle/:id` | Choix du titulaire et du bénéficiaire, motif, soins ou médicaments, quantités, justificatifs facultatifs et total en ariary |
| `/catalogue` | Ajout de médicaments et de soins et modification de leur prix pour l’établissement connecté |
| `/consultations/:id`, `/ordonnances`, `/ordonnances/:id` | Consultation détaillée, liste des ordonnances, pièces jointes et impression |
| `/rapports` | Rapport de fin de service, rapport exceptionnel et historique |
| `/compte` | Profil de l’établissement ou du sous-utilisateur, photo et changement de mot de passe |
| `/utilisateurs`, `/ajouter-utilisateurs`, `/permissions` | Gestion des comptes du personnel selon les droits renvoyés par l’API |
| `/historique/consultations`, `/historique/autres-historique` | Consultations avec ou sans ordonnance, détail aux tarifs du jour de saisie et journal des autres opérations |

Les dossiers des titulaires, conjoints et enfants sont en lecture seule. L’administrateur crée les établissements et les comptes du personnel. Les quatre types d’établissements proposés sont hôpital public, hôpital privé, centre médical et pharmacie.

## API et vérifications

Les contrats des services PHP sont décrits dans [API_HOSPITAL.md](API_HOSPITAL.md). Le frontend utilise `Noga_Http` et les cookies de session. Les résultats et confirmations d’enregistrement proviennent de l’API.

```sh
npm test
npm run lint
npm run build
```

Le parcours navigateur lance Vite sur le port 4173 et intercepte les requêtes API avec des données de test.

```sh
npx playwright install chromium
npm run test:browser
```

Pour cPanel, configurer les adresses du serveur de production dans `.env`, refaire le build et transférer le contenu de `dist/` avec son `.htaccess`. Le scan par caméra utilise HTTPS ou localhost.
# hospital_msbc
