

CREATE DATABASE IF NOT EXISTS smart_library CHARACTER SET utf8mb4;
USE smart_library;

-- -----------------------
-- Table : utilisateur
-- -----------------------
CREATE TABLE utilisateur (
    id_utilisateur   INT AUTO_INCREMENT PRIMARY KEY,
    nom              VARCHAR(100) NOT NULL,
    email            VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe     VARCHAR(255) NOT NULL,
    role             ENUM('etudiant', 'enseignant', 'lecteur', 'admin') NOT NULL DEFAULT 'lecteur',
    date_inscription DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- --------------------
-- Table : categorie
-- --------------------
CREATE TABLE categorie (
    id_categorie INT AUTO_INCREMENT PRIMARY KEY,
    nom          VARCHAR(80) NOT NULL UNIQUE
);

-- ------------------------------
-- Table : preference_utilisateur 
-- ------------------------------
CREATE TABLE preference_utilisateur (
    id_utilisateur INT NOT NULL,
    id_categorie   INT NOT NULL,
    PRIMARY KEY (id_utilisateur, id_categorie),
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE,
    FOREIGN KEY (id_categorie) REFERENCES categorie(id_categorie) ON DELETE CASCADE
);

-- ---------------------------------------------------------
-- Table : auteur
-- ---------------------------------------------------------
CREATE TABLE auteur (
    id_auteur INT AUTO_INCREMENT PRIMARY KEY,
    nom       VARCHAR(150) NOT NULL
);

-- ---------------
-- Table : livre
-- ---------------
CREATE TABLE livre (
    id_livre           INT AUTO_INCREMENT PRIMARY KEY,
    titre               VARCHAR(255) NOT NULL,
    description          TEXT,
    annee_publication   YEAR,
    cote                VARCHAR(30),
    nb_exemplaires_total     INT NOT NULL DEFAULT 1,
    nb_exemplaires_dispo     INT NOT NULL DEFAULT 1,
    date_ajout          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------
-- Table : livre_auteur 
-- ---------------------
CREATE TABLE livre_auteur (
    id_livre  INT NOT NULL,
    id_auteur INT NOT NULL,
    PRIMARY KEY (id_livre, id_auteur),
    FOREIGN KEY (id_livre) REFERENCES livre(id_livre) ON DELETE CASCADE,
    FOREIGN KEY (id_auteur) REFERENCES auteur(id_auteur) ON DELETE CASCADE
);

-- ------------------------
-- Table : livre_categorie 
-- ------------------------
CREATE TABLE livre_categorie (
    id_livre     INT NOT NULL,
    id_categorie INT NOT NULL,
    PRIMARY KEY (id_livre, id_categorie),
    FOREIGN KEY (id_livre) REFERENCES livre(id_livre) ON DELETE CASCADE,
    FOREIGN KEY (id_categorie) REFERENCES categorie(id_categorie) ON DELETE CASCADE
);

-- -----------------
-- Table : emprunt
-- -----------------
CREATE TABLE emprunt (
    id_emprunt      INT AUTO_INCREMENT PRIMARY KEY,
    id_utilisateur  INT NOT NULL,
    id_livre        INT NOT NULL,
    date_emprunt    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_retour_prevue DATETIME NOT NULL,
    date_retour_effective DATETIME NULL,
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE,
    FOREIGN KEY (id_livre) REFERENCES livre(id_livre) ON DELETE CASCADE
);

-- ---------------------------------------------------------
-- Table : reservation
-- ---------------------------------------------------------
CREATE TABLE reservation (
    id_reservation  INT AUTO_INCREMENT PRIMARY KEY,
    id_utilisateur  INT NOT NULL,
    id_livre        INT NOT NULL,
    date_reservation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    statut          ENUM('en_attente', 'disponible', 'annulee') NOT NULL DEFAULT 'en_attente',
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE,
    FOREIGN KEY (id_livre) REFERENCES livre(id_livre) ON DELETE CASCADE
);

-- ---------------------------------------------------------
-- Table : avis
-- ---------------------------------------------------------
CREATE TABLE avis (
    id_avis        INT AUTO_INCREMENT PRIMARY KEY,
    id_utilisateur INT NOT NULL,
    id_livre       INT NOT NULL,
    note           TINYINT NOT NULL CHECK (note BETWEEN 1 AND 5),
    commentaire    TEXT,
    date_avis      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_avis_utilisateur_livre (id_utilisateur, id_livre),
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE,
    FOREIGN KEY (id_livre) REFERENCES livre(id_livre) ON DELETE CASCADE
);

-- ---------------------------
-- Données de démonstration
-- --------------------------
INSERT INTO categorie (nom) VALUES
('Science-fiction'), ('Romance'), ('Histoire'), ('Essai'),
('Policier'), ('Fantasy'), ('Biographie'), ('Poésie');

-- Mot de passe pour tous les comptes de démo : "demo123" (haché avec bcrypt côté application à l'inscription)
INSERT INTO utilisateur (nom, email, mot_de_passe, role) VALUES
('Admin Principal', 'admin@smartlib.fr', '$2a$10$replace_with_real_bcrypt_hash', 'admin'),
('Léa Martin', 'lea@etu.fr', '$2a$10$replace_with_real_bcrypt_hash', 'etudiant'),
('Marc Dubois', 'marc@ens.fr', '$2a$10$replace_with_real_bcrypt_hash', 'enseignant');

INSERT INTO auteur (nom) VALUES ('N. Vasseur'), ('C. Ferrand'), ('P. Armagnac');

INSERT INTO livre (titre, description, annee_publication, cote, nb_exemplaires_total, nb_exemplaires_dispo) VALUES
('Les Ombres de Callisto', 'Sur une lune glacée, une équipe scientifique découvre un signal qui remet en question tout ce qu''elle croyait savoir.', 2019, '823.9 VAS', 3, 1),
('Le Sillage des Heures', 'Deux libraires échangent, sans le savoir, des lettres glissées dans les mêmes ouvrages pendant dix ans.', 2021, '841.2 FER', 2, 0),
('Enquête sur la Rue Vide', 'Un inspecteur à la retraite est rappelé pour résoudre une affaire vieille de vingt ans.', 2017, '843.7 ARM', 4, 2);

INSERT INTO livre_auteur (id_livre, id_auteur) VALUES (1,1), (2,2), (3,3);
INSERT INTO livre_categorie (id_livre, id_categorie) VALUES (1,1), (2,2), (3,5);
