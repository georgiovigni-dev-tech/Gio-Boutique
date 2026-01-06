# 🛒 Gio Boutique POS

Une application de Point de Vente (POS) complète, moderne et performante conçue pour les petites et moyennes boutiques. Elle permet la gestion des ventes, du stock produits, l'impression de reçus PDF et l'analyse financière en temps réel, le tout en **Francs CFA**.


## ✨ Fonctionnalités Principales

*   **Point de Vente Hybride (POS) :**
    *   Saisie libre (Nom + Prix + Qté) pour les ventes rapides.
    *   Sélection depuis un catalogue de produits enregistrés.
    *   Calcul automatique du total en FCFA.
*   **Impression de Reçus :**
    *   Génération de tickets de caisse au format PDF (80mm - imprimante thermique).
    *   Option d'impression immédiate ou différée après l'enregistrement.
*   **Tableau de Bord Analytique :**
    *   KPIs en temps réel : Ventes du jour, du mois et de l'année.
    *   Graphique interactif des 7 derniers jours (Correction hauteur Recharts intégrée).
    *   Historique détaillé des transactions.
*   **Gestion Complète (CRUD) :**
    *   **Produits :** Ajouter, modifier, supprimer des articles du catalogue.
    *   **Ventes :** Modifier une vente passée (erreur de caisse) ou la supprimer complètement.
*   **Sécurité :**
    *   Authentification Vendeur (Email/Mot de passe).
    *   Protection des routes via JWT (JSON Web Token).
*   **Base de Données :**
    *   Utilisation de **SQLite** (rapide, local, sans configuration complexe).

## 🛠 Technologies Utilisées

### Frontend
*   **React (Vite)** : Framework UI rapide.
*   **Tailwind CSS** : Styles modernes et responsive.
*   **Recharts** : Visualisation de données graphiques.
*   **jsPDF** : Génération des tickets de caisse côté client.
*   **Lucide React** : Icônes vectorielles légères.

### Backend
*   **Node.js & Express** : API RESTful.
*   **Better-sqlite3** : Gestionnaire de base de données SQL synchrone haute performance.
*   **Bcrypt & JWT** : Sécurité et hashage des mots de passe.

## 🚀 Installation et Démarrage

Ce projet nécessite **Node.js** installé sur votre machine.

### 1. Préparer le Backend

Ouvrez un terminal à la racine du projet (ou dans le dossier `server` si vous avez séparé) :

```bash
# Installer les dépendances serveur
npm install express better-sqlite3 cors bcryptjs jsonwebtoken

# Démarrer le serveur API (Port 3001)
node server.js
```
*Le fichier de base de données `boutique_v2.db` sera créé automatiquement au premier lancement.*

### 2. Préparer le Frontend

Ouvrez un **deuxième terminal** :

```bash
# Installer les dépendances React
npm install react react-dom lucide-react recharts jspdf clsx tailwind-merge

# Démarrer l'interface (Port 5173 par défaut)
npm run dev
```

Ouvrez ensuite votre navigateur sur `http://localhost:5173`.

## 📖 Guide d'Utilisation

1.  **Inscription :** Au premier lancement, utilisez le formulaire pour créer un compte vendeur.
2.  **Caisse (POS) :**
    *   Remplissez les champs (Nom, Prix, Qté) et cliquez sur `+` ou Entrée.
    *   Ou cliquez sur les "tags" de produits suggérés en haut.
    *   Cliquez sur **"Enregistrer Vente"**. Une confirmation vous demandera si vous voulez imprimer le reçu.
3.  **Gestion Produits :**
    *   Allez dans l'onglet "Produits" pour pré-enregistrer vos articles fréquents (Robe, Pantalon, etc.) pour gagner du temps en caisse.
4.  **Tableau de Bord :**
    *   Visualisez vos revenus.
    *   Dans "Historique Récent", cliquez sur l'icône **Crayon** pour corriger une vente ou **Poubelle** pour l'annuler.

## 📂 Structure du Projet

```
/
├── server.js           # Point d'entrée Backend (API + SQLite config)
├── boutique_v2.db      # Fichier BDD (généré auto)
├── src/
│   ├── App.tsx         # Application Frontend principale (Monolithique)
│   ├── main.tsx        # Point d'entrée React
│   └── index.css       # Tailwind imports
├── package.json        # Dépendances
└── README.md           # Documentation
```

## ⚠️ Notes Techniques

*   **Base de données :** Pour réinitialiser complètement l'application, supprimez simplement le fichier `boutique_v2.db` et relancez le serveur.
*   **Impression :** Le navigateur peut bloquer les pop-ups. Autorisez les pop-ups pour permettre l'ouverture du PDF.

## 📜 Licence

Ce projet est à usage éducatif et commercial libre (MIT).