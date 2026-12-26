# Fiche d'adhésion – Bitam Assistance Fraternelle (BAF)

Formulaire d'adhésion en ligne (HTML / CSS / JavaScript pur, sans installation).
Les réponses sont envoyées par e-mail à `chrysatallogho@gmail.com` en arrière-plan.

## Structure du projet

```
baf-fiche-adhesion/
├── index.html          Page du formulaire
├── css/style.css       Mise en forme (cadre doré/vert, responsive, impression)
├── js/config.js        Réglages : adresse de réception, EmailJS (facultatif)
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

## Envoi des données

### EmailJS

Renseignez uniquement les identifiants publics dans `js/config.js` :

```js
emailjs: {
  publicKey: 'VOTRE_PUBLIC_KEY',
  serviceId: 'VOTRE_SERVICE_ID',
  templateId: 'VOTRE_TEMPLATE_ID'
}
```

Dans le modèle EmailJS, configurez le destinataire sur `chrysatallogho@gmail.com` ou utilisez `{{to_email}}`.
Variables disponibles : `{{subject}}`, `{{message}}`, `{{to_email}}`, `{{nom}}`, `{{prenom}}`,
`{{date_naissance}}`, `{{lieu_naissance}}`, `{{profession}}`, `{{telephone}}`,
`{{quartier}}`, `{{urgence}}`, `{{cotisation}}`, `{{signature_adherent}}`, `{{bureau}}`,
`{{engagement}}` et `{{date_fiche}}`.

- `collectData()` rassemble toutes les réponses (+ date et heure de la fiche).
- **Option B (par défaut)** : envoi via [FormSubmit](https://formsubmit.co) vers l'adresse `to` de `js/config.js`.
  **Activation unique** : après le premier envoi de test, FormSubmit envoie un e-mail à `chrysatallogho@gmail.com` ;
  cliquez sur le lien d'activation. Sans cela, les fiches n'arrivent pas.
  L'expéditeur affiché est FormSubmit (il n'est pas possible de le changer).
- **Option A (facultatif)** : envoi depuis `chrisat1@hotmail.ca` via [EmailJS](https://www.emailjs.com) :
  créez un compte, connectez le compte Hotmail/Outlook (Email Services), créez un modèle destiné à `chrysatallogho@gmail.com`
  (variables : `{{message}}`, `{{subject}}`, `{{to_email}}`), puis renseignez `service`, `template` et `key` (clé publique) dans `js/config.js`.
- En cas d'échec, la personne peut envoyer sa fiche par son application e-mail ou copier le texte.
- Un champ piège invisible (`site_web`) bloque les robots.
- Les données ne sont plus enregistrées dans le stockage du navigateur ; l'ancien brouillon éventuel est supprimé.
- La page applique une politique de sécurité du contenu (CSP), limite les sources externes autorisées et réduit les informations de référence.
- Les contrôles côté navigateur améliorent la sécurité et l'expérience, mais ne remplacent pas la protection serveur, les limites d'envoi ni la validation de l'adresse de réception.

## Mettre en ligne (GitHub Pages)

1. Créer un dépôt public (ex. `fiche-adhesion-baf`) et y déposer tout le contenu de ce dossier.
2. `Settings > Pages` : branche `main`, dossier `/ (root)`.
3. Lien public : `https://chrysatallogho-afk.github.io/fiche-adhesion-baf/`
4. Envoyer une fiche de test et cliquer sur le lien d'activation FormSubmit reçu par e-mail.

Autres hébergements gratuits possibles : Netlify Drop, Cloudflare Pages.
