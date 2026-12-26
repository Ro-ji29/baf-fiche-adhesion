# Fiche d'adhésion – Bitam Assistance Fraternelle (BAF)

Formulaire d'adhésion en ligne (HTML / CSS / JavaScript pur, sans installation).
Les réponses sont enregistrées par Netlify Forms ; une notification e-mail peut être configurée dans Netlify.

## Structure du projet

```
baf-fiche-adhesion/
├── index.html          Page du formulaire
├── css/style.css       Mise en forme (cadre doré/vert, responsive, impression)
├── js/app.js           Validation de chaque champ, collecte et envoi des données
├── assets/logo-baf.jpg Logo BTM
└── .vscode/            Réglages et extensions recommandées pour VS Code
```

## Ouvrir dans VS Code

1. `Fichier > Ouvrir un dossier…` et choisir `baf-fiche-adhesion`.
2. Accepter l'installation de l'extension recommandée **Live Server**.
3. Clic droit sur `index.html` > **Open with Live Server** (ou bouton « Go Live » en bas à droite).

> Le formulaire s'affiche aussi en double-cliquant sur `index.html`, mais testez l'envoi via Live Server ou en ligne.

## Fonctionnement des champs (`js/app.js`)

Chaque champ a ses règles dans l'objet `FIELDS` : nettoyage automatique à la sortie du champ,
validation, message d'erreur sous le champ.

| Champ | Règles |
|---|---|
| Nom (obligatoire) | MAJUSCULES, lettres/espaces/tirets/apostrophes, 2 à 60 caractères |
| Prénom (obligatoire) | « Jean-Pierre », mêmes règles |
| Date de naissance | pas dans le futur, pas avant 1900 |
| Lieu de naissance, Profession, Quartier | majuscules automatiques, 80 caractères max |
| Téléphone (obligatoire) | chiffres et `+`, 8 à 15 chiffres, `+241 07 12 34 56` |
| Personne à contacter | nom + numéro (8 chiffres min.) si renseigné |
| Cotisation | `25000` devient `25 000 FCFA`, montant > 0 |
| Signature (obligatoire) | doit contenir le prénom et le nom saisis |
| Engagement (obligatoire) | case à cocher |

Pour modifier une règle, éditez le champ correspondant dans `FIELDS`.

## Envoi des données avec Netlify Forms

Le formulaire porte `name="adhesion"` et `data-netlify="true"`. Aucune clé ou service externe n'est requis.

Après déploiement sur Netlify :
1. Ouvrez le tableau de bord du site.
2. Allez dans **Forms** pour vérifier les soumissions reçues.
3. Configurez **Notifications > Email notifications** pour recevoir chaque nouvelle fiche à l'adresse souhaitée.
4. Effectuez une soumission test puis recherchez le formulaire `adhesion`.

Les champs transmis sont : `nom`, `prenom`, `date_naissance`, `lieu_naissance`, `profession`,
`telephone`, `quartier`, `urgence`, `cotisation`, `signature_adherent`, `bureau`,
`engagement`, `date_fiche` et `bot-field`.

- `collectData()` rassemble toutes les réponses (+ date et heure de la fiche).
- Un champ piège invisible bloque les robots.
- Les données ne sont plus enregistrées dans le stockage du navigateur ; l'ancien brouillon éventuel est supprimé.
- La page applique une politique de sécurité du contenu (CSP), limite les sources externes autorisées et réduit les informations de référence.
- Les contrôles côté navigateur améliorent la sécurité et l'expérience, mais ne remplacent pas la protection serveur, les limites d'envoi ni la validation de l'adresse de réception.

## Mettre en ligne sur Netlify

1. Importez le dépôt GitHub dans Netlify.
2. Conservez une commande de build vide.
3. Définissez le dossier de publication sur `.`.
4. Déployez, puis envoyez une soumission test depuis l'URL Netlify.
5. Vérifiez `Forms` > `adhesion`.
6. Dans les notifications du site, configurez une notification e-mail vers `chrysatallogho@gmail.com`.

Ne configurez pas ce formulaire pour GitHub Pages : Netlify Forms nécessite un déploiement Netlify.
