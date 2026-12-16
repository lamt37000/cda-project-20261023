-- Database dump loaded by the browser (sql.js / SQLite) at startup.
--
-- Schema: converted from the MySQL schema export (mysqldump, table list of docs/DataDiagramV2.mmd
-- plus analysis_results). Conversion for SQLite: no ENGINE/CHARSET/COLLATE, AUTO_INCREMENT ids become
-- INTEGER PRIMARY KEY, tinyint(1) becomes BOOLEAN, plain KEY indexes dropped, flyway_schema_history left out.
-- See "Browser database" in the README.

CREATE TABLE address_types (
  id INTEGER PRIMARY KEY NOT NULL,
  code varchar(10) NOT NULL,
  label varchar(50) NOT NULL,
  CONSTRAINT uk_address_types_code UNIQUE (code)
);

CREATE TABLE addresses (
  id INTEGER PRIMARY KEY NOT NULL,
  person_id INTEGER NOT NULL,
  address_type_id INTEGER NOT NULL,
  address_line_2 varchar(38) DEFAULT NULL,
  address_line_3 varchar(38) DEFAULT NULL,
  address_line_4 varchar(38) DEFAULT NULL,
  address_line_5 varchar(38) DEFAULT NULL,
  postal_code varchar(15) DEFAULT NULL,
  city varchar(38) DEFAULT NULL,
  country varchar(38) DEFAULT NULL,
  CONSTRAINT fk_addresses_person FOREIGN KEY (person_id) REFERENCES persons (id),
  CONSTRAINT fk_addresses_type FOREIGN KEY (address_type_id) REFERENCES address_types (id)
);

CREATE TABLE analysis_results (
  id INTEGER PRIMARY KEY NOT NULL,
  person_id INTEGER NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  activity_count INTEGER NOT NULL,
  total_duration INTEGER NOT NULL,
  total_calories INTEGER NOT NULL,
  average_heart_rate INTEGER DEFAULT NULL,
  goal_label varchar(50) DEFAULT NULL,
  goal_unit varchar(10) DEFAULT NULL,
  goal_target decimal(10,2) DEFAULT NULL,
  goal_weekly_actual decimal(10,2) DEFAULT NULL,
  progress_percent INTEGER DEFAULT NULL,
  trend varchar(20) NOT NULL,
  recommendations text NOT NULL,
  created_at datetime NOT NULL,
  CONSTRAINT fk_analysis_results_person FOREIGN KEY (person_id) REFERENCES persons (id)
);

CREATE TABLE bookings (
  id INTEGER PRIMARY KEY NOT NULL,
  person_id INTEGER NOT NULL,
  session_id INTEGER NOT NULL,
  status_id INTEGER NOT NULL,
  cancellation_date datetime DEFAULT NULL,
  created_at datetime NOT NULL,
  CONSTRAINT uk_bookings_person_session UNIQUE (person_id, session_id),
  CONSTRAINT fk_bookings_person FOREIGN KEY (person_id) REFERENCES persons (id),
  CONSTRAINT fk_bookings_session FOREIGN KEY (session_id) REFERENCES sessions (id),
  CONSTRAINT fk_bookings_status FOREIGN KEY (status_id) REFERENCES statuses (id)
);

CREATE TABLE courses (
  id INTEGER PRIMARY KEY NOT NULL,
  code varchar(10) NOT NULL,
  name varchar(50) NOT NULL,
  description text,
  max_capacity INTEGER NOT NULL,
  duration_minutes INTEGER NOT NULL,
  tags varchar(500) DEFAULT NULL,
  is_active BOOLEAN NOT NULL DEFAULT 1,
  created_at datetime NOT NULL,
  updated_at datetime DEFAULT NULL,
  CONSTRAINT uk_courses_code UNIQUE (code)
);

CREATE TABLE equipment (
  id INTEGER PRIMARY KEY NOT NULL,
  code varchar(10) NOT NULL,
  name varchar(50) NOT NULL,
  description text,
  reference varchar(50) DEFAULT NULL,
  tags varchar(500) DEFAULT NULL,
  equipment_type_id INTEGER NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT 1,
  created_at datetime NOT NULL,
  updated_at datetime DEFAULT NULL,
  CONSTRAINT uk_equipment_code UNIQUE (code),
  CONSTRAINT fk_equipment_type FOREIGN KEY (equipment_type_id) REFERENCES equipment_types (id)
);

CREATE TABLE equipment_maintenance (
  id INTEGER PRIMARY KEY NOT NULL,
  equipment_unit_id INTEGER NOT NULL,
  maintenance_date date NOT NULL,
  description text NOT NULL,
  person_id INTEGER NOT NULL,
  cost decimal(10,2) DEFAULT NULL,
  equipment_status_id INTEGER NOT NULL,
  created_at datetime NOT NULL,
  CONSTRAINT fk_equipment_maintenance_unit FOREIGN KEY (equipment_unit_id) REFERENCES equipment_units (id),
  CONSTRAINT fk_equipment_maintenance_person FOREIGN KEY (person_id) REFERENCES persons (id),
  CONSTRAINT fk_equipment_maintenance_status FOREIGN KEY (equipment_status_id) REFERENCES equipment_statuses (id)
);

CREATE TABLE equipment_statuses (
  id INTEGER PRIMARY KEY NOT NULL,
  code varchar(10) NOT NULL,
  label varchar(50) NOT NULL,
  description text,
  is_active BOOLEAN NOT NULL DEFAULT 1,
  CONSTRAINT uk_equipment_statuses_code UNIQUE (code)
);

CREATE TABLE equipment_types (
  id INTEGER PRIMARY KEY NOT NULL,
  code varchar(10) NOT NULL,
  name varchar(50) NOT NULL,
  description text,
  is_active BOOLEAN NOT NULL DEFAULT 1,
  CONSTRAINT uk_equipment_types_code UNIQUE (code)
);

-- One row per machine or accessory: the equipment table only describes the model.
CREATE TABLE equipment_units (
  id INTEGER PRIMARY KEY NOT NULL,
  equipment_id INTEGER NOT NULL,
  serial_number varchar(50) NOT NULL,
  equipment_status_id INTEGER NOT NULL,
  purchase_date date DEFAULT NULL,
  created_at datetime NOT NULL,
  updated_at datetime DEFAULT NULL,
  CONSTRAINT uk_equipment_units_serial_number UNIQUE (serial_number),
  CONSTRAINT fk_equipment_units_equipment FOREIGN KEY (equipment_id) REFERENCES equipment (id),
  CONSTRAINT fk_equipment_units_status FOREIGN KEY (equipment_status_id) REFERENCES equipment_statuses (id)
);

CREATE TABLE goal_types (
  id INTEGER PRIMARY KEY NOT NULL,
  code varchar(20) NOT NULL,
  label varchar(50) NOT NULL,
  unit varchar(10) NOT NULL,
  CONSTRAINT uk_goal_types_code UNIQUE (code)
);

CREATE TABLE goals (
  id INTEGER PRIMARY KEY NOT NULL,
  person_id INTEGER NOT NULL,
  equipment_id INTEGER DEFAULT NULL,
  goal_type_id INTEGER NOT NULL,
  value decimal(10,2) NOT NULL,
  created_at datetime NOT NULL,
  updated_at datetime DEFAULT NULL,
  CONSTRAINT uk_goals_person UNIQUE (person_id),
  CONSTRAINT fk_goals_equipment FOREIGN KEY (equipment_id) REFERENCES equipment (id),
  CONSTRAINT fk_goals_goal_type FOREIGN KEY (goal_type_id) REFERENCES goal_types (id),
  CONSTRAINT fk_goals_person FOREIGN KEY (person_id) REFERENCES persons (id)
);

CREATE TABLE payment_methods (
  id INTEGER PRIMARY KEY NOT NULL,
  code varchar(3) NOT NULL,
  description text,
  CONSTRAINT uk_payment_methods_code UNIQUE (code)
);

CREATE TABLE payments (
  id INTEGER PRIMARY KEY NOT NULL,
  person_id INTEGER NOT NULL,
  person_subscription_id INTEGER NOT NULL,
  amount decimal(10,2) NOT NULL,
  device varchar(3) NOT NULL,
  payment_method_id INTEGER NOT NULL,
  deposit_date date DEFAULT NULL,
  payment_date date DEFAULT NULL,
  status varchar(50) NOT NULL,
  external_reference varchar(50) NOT NULL,
  created_at datetime NOT NULL,
  idempotency_key varchar(64) DEFAULT NULL,
  CONSTRAINT uk_payments_external_reference UNIQUE (external_reference),
  CONSTRAINT uk_payments_person_idempotency UNIQUE (person_id, idempotency_key),
  CONSTRAINT fk_payments_method FOREIGN KEY (payment_method_id) REFERENCES payment_methods (id),
  CONSTRAINT fk_payments_person FOREIGN KEY (person_id) REFERENCES persons (id),
  CONSTRAINT fk_payments_person_subscription FOREIGN KEY (person_subscription_id) REFERENCES person_subscriptions (id)
);

CREATE TABLE person_subscriptions (
  id INTEGER PRIMARY KEY NOT NULL,
  person_id INTEGER NOT NULL,
  subscription_id INTEGER NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  applied_price decimal(10,2) NOT NULL,
  status varchar(50) NOT NULL,
  created_at datetime NOT NULL,
  CONSTRAINT fk_person_subscriptions_person FOREIGN KEY (person_id) REFERENCES persons (id),
  CONSTRAINT fk_person_subscriptions_subscription FOREIGN KEY (subscription_id) REFERENCES subscriptions (id)
);

CREATE TABLE persons (
  id INTEGER PRIMARY KEY NOT NULL,
  title_id INTEGER DEFAULT NULL,
  last_name varchar(30) NOT NULL,
  first_name varchar(30) NOT NULL,
  date_of_birth date DEFAULT NULL,
  email varchar(128) NOT NULL,
  phone varchar(16) DEFAULT NULL,
  status_id INTEGER DEFAULT NULL,
  is_active BOOLEAN NOT NULL DEFAULT 1,
  created_at datetime NOT NULL,
  updated_at datetime DEFAULT NULL,
  CONSTRAINT uk_persons_email UNIQUE (email),
  CONSTRAINT fk_persons_title FOREIGN KEY (title_id) REFERENCES titles (id),
  CONSTRAINT fk_persons_status FOREIGN KEY (status_id) REFERENCES statuses (id)
);

CREATE TABLE room_equipment (
  id INTEGER PRIMARY KEY NOT NULL,
  room_id INTEGER NOT NULL,
  equipment_unit_id INTEGER NOT NULL,
  start_date date NOT NULL,
  end_date date DEFAULT NULL,
  created_at datetime NOT NULL,
  CONSTRAINT fk_room_equipment_unit FOREIGN KEY (equipment_unit_id) REFERENCES equipment_units (id),
  CONSTRAINT fk_room_equipment_room FOREIGN KEY (room_id) REFERENCES rooms (id)
);

CREATE TABLE rooms (
  id INTEGER PRIMARY KEY NOT NULL,
  code varchar(10) NOT NULL,
  label varchar(50) NOT NULL,
  description text,
  capacity INTEGER NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT 1,
  created_at datetime NOT NULL,
  updated_at datetime DEFAULT NULL,
  color varchar(7) NOT NULL DEFAULT '#5B6B82',
  CONSTRAINT uk_rooms_code UNIQUE (code)
);

CREATE TABLE security_roles (
  id INTEGER PRIMARY KEY NOT NULL,
  code varchar(50) NOT NULL,
  name varchar(100) NOT NULL,
  description text,
  is_system BOOLEAN NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT 1,
  created_at datetime NOT NULL,
  updated_at datetime DEFAULT NULL,
  CONSTRAINT uk_security_roles_code UNIQUE (code)
);

CREATE TABLE session_history (
  id INTEGER PRIMARY KEY NOT NULL,
  person_id INTEGER NOT NULL,
  session_id INTEGER DEFAULT NULL,
  equipment_id INTEGER DEFAULT NULL,
  activity_date datetime NOT NULL,
  duration INTEGER NOT NULL,
  heart_rate INTEGER DEFAULT NULL,
  calories_burned INTEGER DEFAULT NULL,
  created_at datetime NOT NULL,
  CONSTRAINT fk_session_history_equipment FOREIGN KEY (equipment_id) REFERENCES equipment (id),
  CONSTRAINT fk_session_history_person FOREIGN KEY (person_id) REFERENCES persons (id),
  CONSTRAINT fk_session_history_session FOREIGN KEY (session_id) REFERENCES sessions (id)
);

CREATE TABLE sessions (
  id INTEGER PRIMARY KEY NOT NULL,
  course_id INTEGER NOT NULL,
  room_id INTEGER NOT NULL,
  professor_id INTEGER NOT NULL,
  start_datetime datetime NOT NULL,
  end_datetime datetime NOT NULL,
  capacity INTEGER NOT NULL,
  cancelled_at datetime NULL,
  created_at datetime NOT NULL,
  CONSTRAINT fk_sessions_course FOREIGN KEY (course_id) REFERENCES courses (id),
  CONSTRAINT fk_sessions_professor FOREIGN KEY (professor_id) REFERENCES persons (id),
  CONSTRAINT fk_sessions_room FOREIGN KEY (room_id) REFERENCES rooms (id)
);

CREATE TABLE statuses (
  id INTEGER PRIMARY KEY NOT NULL,
  code varchar(10) NOT NULL,
  name varchar(50) NOT NULL,
  description text,
  domain varchar(50) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT 1,
  CONSTRAINT uk_statuses_domain_code UNIQUE (domain, code)
);

CREATE TABLE subscriptions (
  id INTEGER PRIMARY KEY NOT NULL,
  code varchar(10) NOT NULL,
  name varchar(50) NOT NULL,
  description text,
  duration INTEGER NOT NULL,
  price decimal(10,2) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT 1,
  created_at datetime NOT NULL,
  CONSTRAINT uk_subscriptions_code UNIQUE (code)
);

CREATE TABLE titles (
  id INTEGER PRIMARY KEY NOT NULL,
  code varchar(10) NOT NULL,
  label varchar(50) NOT NULL,
  CONSTRAINT uk_titles_code UNIQUE (code)
);

CREATE TABLE user_security_roles (
  id INTEGER PRIMARY KEY NOT NULL,
  user_id INTEGER NOT NULL,
  security_role_id INTEGER NOT NULL,
  assigned_at datetime NOT NULL,
  assigned_by_id INTEGER DEFAULT NULL,
  CONSTRAINT uk_user_security_roles UNIQUE (user_id, security_role_id),
  CONSTRAINT fk_usr_assigned_by FOREIGN KEY (assigned_by_id) REFERENCES users (id),
  CONSTRAINT fk_usr_role FOREIGN KEY (security_role_id) REFERENCES security_roles (id),
  CONSTRAINT fk_usr_user FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE TABLE user_tokens (
  id INTEGER PRIMARY KEY NOT NULL,
  person_id INTEGER NOT NULL,
  purpose varchar(30) NOT NULL,
  token_hash char(64) NOT NULL,
  expires_at datetime NOT NULL,
  used_at datetime DEFAULT NULL,
  created_at datetime NOT NULL,
  CONSTRAINT uk_user_tokens_hash UNIQUE (token_hash),
  CONSTRAINT fk_user_tokens_person FOREIGN KEY (person_id) REFERENCES persons (id)
);

CREATE TABLE users (
  id INTEGER PRIMARY KEY NOT NULL,
  person_id INTEGER NOT NULL,
  password_hash varchar(255) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT 1,
  email_verified BOOLEAN NOT NULL DEFAULT 0,
  last_login_at datetime DEFAULT NULL,
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until datetime DEFAULT NULL,
  password_changed_at datetime DEFAULT NULL,
  gdpr_accepted_at datetime DEFAULT NULL,
  created_at datetime NOT NULL,
  updated_at datetime DEFAULT NULL,
  CONSTRAINT uk_users_person UNIQUE (person_id),
  CONSTRAINT fk_users_person FOREIGN KEY (person_id) REFERENCES persons (id)
);

-- ---------------------------------------------------------------------------
-- Seed data: fictional, taken from src/app/services/mock/*-mock.ts.
-- Rows are inserted parents first (foreign keys are enforced at load time).
-- ---------------------------------------------------------------------------

INSERT INTO titles (id, code, label) VALUES
  (1, 'M', 'M.'),
  (2, 'MME', 'Mme');

INSERT INTO address_types (id, code, label) VALUES
  (1, 'MAIN', 'Principale'),
  (2, 'BILLING', 'Facturation');

INSERT INTO statuses (id, code, name, description, domain, is_active) VALUES
  (1, 'CONFIRMED', 'Confirmée', NULL, 'BOOKING', 1),
  (2, 'PENDING', 'En attente', NULL, 'BOOKING', 1),
  (3, 'WAITING', 'Liste d''attente', NULL, 'BOOKING', 1),
  (4, 'CANCELLED', 'Annulée', NULL, 'BOOKING', 1),
  (5, 'REPAIRER', 'Réparateur', 'Répare le matériel de la salle.', 'PERSON', 1),
  (6, 'BREAKDOWN', 'Dépanneur', 'Intervient en urgence sur le matériel en panne.', 'PERSON', 1);

INSERT INTO security_roles (id, code, name, description, is_system, is_active, created_at, updated_at) VALUES
  (1, 'OWNER', 'Patron', NULL, 1, 1, '2026-01-01 00:00:00', NULL),
  (2, 'MANAGER', 'Manager', NULL, 1, 1, '2026-01-01 00:00:00', NULL),
  (3, 'ADMIN', 'Administrateur', NULL, 1, 1, '2026-01-01 00:00:00', NULL),
  (4, 'COACH', 'Coach', NULL, 1, 1, '2026-01-01 00:00:00', NULL),
  (5, 'MEMBER', 'Adhérent', NULL, 1, 1, '2026-01-01 00:00:00', NULL);

INSERT INTO equipment_types (id, code, name, description, is_active) VALUES
  (1, 'CARDIO', 'Cardio', NULL, 1),
  (2, 'STRENGTH', 'Force', NULL, 1),
  (3, 'ACCESSORY', 'Accessoire', NULL, 1);

INSERT INTO equipment_statuses (id, code, label, description, is_active) VALUES
  (1, 'GOOD', 'Bon', NULL, 1),
  (2, 'TO_REPAIR', 'À réparer', NULL, 1),
  (3, 'BROKEN', 'Hors service', NULL, 1);

INSERT INTO goal_types (id, code, label, unit) VALUES
  (1, 'REGULARITY', 'Régularité (séances par semaine)', 'séance/sem'),
  (2, 'MONTHLY_TIME', 'Temps d''entraînement par mois', 'h/mois'),
  (3, 'FREE', 'Objectif libre', '');

INSERT INTO payment_methods (id, code, description) VALUES
  (1, 'CB', 'Carte bancaire'),
  (2, 'VIR', 'Virement');

INSERT INTO subscriptions (id, code, name, description, duration, price, is_active, created_at) VALUES
  (1, 'ABO-Mois', 'Mensuel', 'Séances collectives incluses.', 30, 30.00, 1, '2026-01-01 00:00:00'),
  (2, 'ABO-3M', 'Trimestriel', 'Séances collectives incluses, sur trois mois.', 90, 85.00, 1, '2026-01-01 00:00:00'),
  (3, 'ABO-1AN', 'Annuel', 'Engagement de 12 mois.', 365, 289.00, 1, '2026-01-01 00:00:00');

INSERT INTO courses (id, code, name, description, max_capacity, duration_minutes, tags, is_active, created_at, updated_at) VALUES
  (1, 'CROSS', 'Cross training', 'Séance collective mêlant renforcement musculaire et cardio.', 12, 60, '["Cardio","Renfort"]', 1, '2026-01-01 00:00:00', NULL),
  (2, 'CARDIO', 'Fitness Cardio', 'Entraînement cardiovasculaire visant à améliorer l''endurance et brûler des calories.', 20, 45, '["Cardio"]', 1, '2026-01-01 00:00:00', NULL),
  (3, 'MUSCU', 'Musculation', 'Séance de renforcement musculaire avec exercices adaptés à tous les niveaux.', 15, 60, '["Muscle"]', 1, '2026-01-01 00:00:00', NULL),
  (4, 'YOGA', 'Yoga', 'Séance axée sur la souplesse, la respiration, l''équilibre et la relaxation.', 12, 60, '["Relaxation"]', 1, '2026-01-01 00:00:00', NULL),
  (5, 'ZUMBA', 'Zumba', 'Activité cardio dynamique combinant danse et mouvements fitness sur musique.', 25, 30, '["Rythme","Cardio"]', 1, '2026-01-01 00:00:00', NULL),
  (6, 'PILATES', 'Pilates', 'Travail des muscles profonds, de la posture et du gainage.', 15, 45, '["Renfort","Relaxation"]', 0, '2026-01-01 00:00:00', NULL);

INSERT INTO rooms (id, code, label, description, capacity, is_active, created_at, updated_at, color) VALUES
  (1, 'S1', 'Salle 1', 'Salle de cours collectifs.', 12, 1, '2026-01-01 00:00:00', NULL, '#5B6B82'),
  (2, 'S2', 'Salle 2', 'Salle de yoga et de pilates.', 15, 1, '2026-01-01 00:00:00', NULL, '#5B6B82'),
  (3, 'SP', 'Salle principale', 'Grande salle de musculation.', 30, 1, '2026-01-01 00:00:00', NULL, '#5B6B82'),
  (4, 'SZ', 'Salle Zen', 'Salle calme pour la relaxation.', 12, 0, '2026-01-01 00:00:00', NULL, '#5B6B82');

INSERT INTO persons (id, title_id, last_name, first_name, date_of_birth, email, phone, is_active, created_at, updated_at) VALUES
  (1, 1, 'Dupont', 'Jean', '1990-05-14', 'jean.dupont@mail.fr', '06 00 00 00 01', 1, '2026-01-01 00:00:00', NULL),
  (2, 2, 'Martin', 'Sophie', '1985-09-02', 'sophie.martin@mail.fr', '06 00 00 00 02', 1, '2026-01-01 00:00:00', NULL),
  (3, 1, 'Petit', 'Thomas', '1982-11-23', 'thomas.petit@mail.fr', '06 00 00 00 03', 1, '2026-01-01 00:00:00', NULL),
  (4, 2, 'Durand', 'Marie', '1993-03-30', 'marie.durand@mail.fr', '06 00 00 00 04', 1, '2026-01-01 00:00:00', NULL),
  (5, 1, 'Leroy', 'Paul', '1988-07-19', 'paul.leroy@mail.fr', '06 00 00 00 05', 0, '2026-01-01 00:00:00', NULL),
  (6, 2, 'Rousseau', 'Camille', '1991-01-08', 'camille.rousseau@mail.fr', '06 00 00 00 06', 1, '2026-01-01 00:00:00', NULL),
  (7, 1, 'Bernard', 'Thomas', '1987-12-12', 'thomas.bernard@mail.fr', '06 00 00 00 07', 1, '2026-01-01 00:00:00', NULL),
  (8, 2, 'Doe', 'Alice', '1995-06-25', 'alice.doe@mail.fr', '06 00 00 00 08', 1, '2026-01-01 00:00:00', NULL),
  (9, 1, 'Doe', 'Michel', '1979-04-17', 'michel.doe@mail.fr', '06 00 00 00 09', 1, '2026-01-01 00:00:00', NULL),
  (10, 2, 'Garnier', 'Hélène', '1975-10-05', 'helene.garnier@mail.fr', '06 00 00 00 10', 1, '2026-01-01 00:00:00', NULL),
  (11, 1, 'Moreau', 'Lucas', '1970-01-01', 'lucas.moreau@mail.fr', '06 00 00 00 11', 1, '2026-01-01 00:00:00', NULL),
  (12, 2, 'Lefebvre', 'Emma', '1977-06-12', 'emma.lefebvre@mail.fr', '06 00 00 00 12', 1, '2026-01-01 00:00:00', NULL),
  (13, 1, 'Girard', 'Hugo', '1984-11-23', 'hugo.girard@mail.fr', '06 00 00 00 13', 0, '2026-01-01 00:00:00', NULL),
  (14, 2, 'Fournier', 'Léa', '1991-04-06', 'lea.fournier@mail.fr', '06 00 00 00 14', 1, '2026-01-01 00:00:00', NULL),
  (15, 1, 'Mercier', 'Nathan', '1998-09-17', 'nathan.mercier@mail.fr', '06 00 00 00 15', 1, '2026-01-01 00:00:00', NULL),
  (16, 2, 'Blanc', 'Chloé', '1970-02-28', 'chloe.blanc@mail.fr', '06 00 00 00 16', 1, '2026-01-01 00:00:00', NULL),
  (17, 1, 'Guerin', 'Louis', '1977-07-11', 'louis.guerin@mail.fr', '06 00 00 00 17', 1, '2026-01-01 00:00:00', NULL),
  (18, 2, 'Muller', 'Manon', '1984-12-22', 'manon.muller@mail.fr', '06 00 00 00 18', 1, '2026-01-01 00:00:00', NULL),
  (19, 1, 'Henry', 'Arthur', '1991-05-05', 'arthur.henry@mail.fr', '06 00 00 00 19', 1, '2026-01-01 00:00:00', NULL),
  (20, 2, 'Roussel', 'Inès', '1998-10-16', 'ines.roussel@mail.fr', '06 00 00 00 20', 1, '2026-01-01 00:00:00', NULL),
  (21, 1, 'Nicolas', 'Jules', '1970-03-27', 'jules.nicolas@mail.fr', '06 00 00 00 21', 1, '2026-01-01 00:00:00', NULL),
  (22, 2, 'Perrin', 'Sarah', '1977-08-10', 'sarah.perrin@mail.fr', '06 00 00 00 22', 1, '2026-01-01 00:00:00', NULL),
  (23, 1, 'Morin', 'Gabriel', '1984-01-21', 'gabriel.morin@mail.fr', '06 00 00 00 23', 1, '2026-01-01 00:00:00', NULL),
  (24, 2, 'Mathieu', 'Zoé', '1991-06-04', 'zoe.mathieu@mail.fr', '06 00 00 00 24', 0, '2026-01-01 00:00:00', NULL),
  (25, 1, 'Clement', 'Raphaël', '1998-11-15', 'raphael.clement@mail.fr', '06 00 00 00 25', 1, '2026-01-01 00:00:00', NULL),
  (26, 2, 'Gauthier', 'Camille', '1970-04-26', 'camille.gauthier@mail.fr', '06 00 00 00 26', 1, '2026-01-01 00:00:00', NULL),
  (27, 1, 'Dumont', 'Maxime', '1977-09-09', 'maxime.dumont@mail.fr', '06 00 00 00 27', 1, '2026-01-01 00:00:00', NULL),
  (28, 2, 'Lopez', 'Julie', '1984-02-20', 'julie.lopez@mail.fr', '06 00 00 00 28', 1, '2026-01-01 00:00:00', NULL),
  (29, 1, 'Fontaine', 'Antoine', '1991-07-03', 'antoine.fontaine@mail.fr', '06 00 00 00 29', 1, '2026-01-01 00:00:00', NULL),
  (30, 2, 'Chevalier', 'Laura', '1998-12-14', 'laura.chevalier@mail.fr', '06 00 00 00 30', 1, '2026-01-01 00:00:00', NULL),
  (31, 1, 'Admin', 'Alex', '1984-02-20', 'alex.admin@mail.fr', '06 00 00 00 31', 1, '2026-01-01 00:00:00', NULL);

-- Maintenance workers (statuses domain PERSON): they have no account. Olivier Lambert is inactive.
INSERT INTO persons (id, title_id, last_name, first_name, date_of_birth, email, phone, status_id, is_active, created_at, updated_at) VALUES
  (32, 1, 'Roux', 'Bastien', '1980-03-12', 'bastien.roux@mail.fr', '06 00 00 00 32', 5, 1, '2026-01-01 00:00:00', NULL),
  (33, 2, 'Faure', 'Nadia', '1986-08-21', 'nadia.faure@mail.fr', '06 00 00 00 33', 5, 1, '2026-01-01 00:00:00', NULL),
  (34, 1, 'André', 'Karim', '1979-05-02', 'karim.andre@mail.fr', '06 00 00 00 34', 6, 1, '2026-01-01 00:00:00', NULL),
  (35, 1, 'Lambert', 'Olivier', '1990-11-30', 'olivier.lambert@mail.fr', '06 00 00 00 35', 6, 0, '2026-01-01 00:00:00', NULL);

-- Every seeded account uses the test password "Kinetik2026!" (PBKDF2-SHA256, see
-- src/app/services/auth/password-hasher.ts). Paul Leroy (user 5) is inactive.
-- '!' is not a valid hash: seed accounts cannot sign in.
INSERT INTO addresses (id, person_id, address_type_id, address_line_2, address_line_3, address_line_4, address_line_5, postal_code, city, country) VALUES
  (1, 1, 1, NULL, 'Résidence Les Tilleuls', '12 rue du Sport', NULL, '69000', 'Lyon', 'France'),
  (2, 1, 2, 'Bureau 3', NULL, '8 avenue de la République', NULL, '69003', 'Lyon', 'France'),
  (3, 2, 1, 'Appartement 4', NULL, '4 avenue de la Gare', NULL, '69003', 'Lyon', 'France'),
  (4, 3, 1, NULL, NULL, '25 rue des Lilas', 'Le Petit Bois', '69100', 'Villeurbanne', 'France');

-- Activation link already used by person 1 (only the SHA-256 hash of a token is stored).
INSERT INTO user_tokens (id, person_id, purpose, token_hash, expires_at, used_at, created_at) VALUES
  (1, 1, 'ACTIVATION', '2e438a48296ef7ba971f7c601ee43963fe40df0a488c507c87f5cd4dc539a2b1', '2026-01-08 00:00:00', '2026-01-01 00:10:00', '2026-01-01 00:00:00');

INSERT INTO users (id, person_id, password_hash, is_active, email_verified, last_login_at, failed_login_attempts, locked_until, password_changed_at, gdpr_accepted_at, created_at, updated_at) VALUES
  (1, 1, 'pbkdf2-sha256$100000$MP4WGWI28NBoMwZmufxYBQ==$oYXgA3Ffig0G3OajFpyY9LEzqfzFUEhVB8D9YwVxcAw=', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (2, 2, 'pbkdf2-sha256$100000$jYJv982AV3P/k6hJWHsooQ==$3zLKArXvssD4k5uE4Y/1Yp3W7yRST7pTv5XJo7OPwYg=', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (3, 3, 'pbkdf2-sha256$100000$p3GARHCwnNL8nZNzkFznTw==$lWyuZY83oLqwOXIrJ007dHA6Rp+eyywZ4SDn3yfoh18=', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (4, 4, 'pbkdf2-sha256$100000$ohpEG7cybeWGzXPiu3PCRQ==$ovRtPhOKpDx0gKBf152G7yuTXZuXF+vYMIdqpBT78PU=', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (5, 5, 'pbkdf2-sha256$100000$BxLoe1Px88NeWxYL2OAXCw==$tk0MbqKTwnyZ51KY+54N0Bxoo0aJbXrG5dREcVER4QU=', 0, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (6, 6, 'pbkdf2-sha256$100000$/5dHEEI0NgpULgYruTTkuQ==$IXabVjhXkn61f/dVhgEp8ti28FQSbFB0k0WVe6Y9/3k=', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (7, 7, 'pbkdf2-sha256$100000$EZRDOJakFcYiU71cJFUS0g==$asalugkz81nzjQ7Qi+6Cb4qQIli0JXx/DmHivI6vabM=', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (8, 8, 'pbkdf2-sha256$100000$mmc13EvvHH+xxQRvu9C35g==$tSL8zdHUFYmA2S30rAhgnRpkzRakSHRujhujCdB4S4M=', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (9, 9, 'pbkdf2-sha256$100000$+OVVqwobEAI6kpagKyQ2wA==$PsHwH/STf2A5HP6eMp0yBhC1TfHkWYvECnGw+HdpQ/4=', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (10, 10, 'pbkdf2-sha256$100000$/2nWikakpzSEzku/PFk2bA==$xudx27NV8TdBp9DY+stniM1rMRtkninTMTYRNfDTpBQ=', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (11, 11, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (12, 12, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (13, 13, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (14, 14, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (15, 15, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (16, 16, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (17, 17, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (18, 18, '!', 0, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (19, 19, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (20, 20, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (21, 21, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (22, 22, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (23, 23, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (24, 24, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (25, 25, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (26, 26, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (27, 27, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (28, 29, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (29, 30, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL),
  (30, 31, '!', 1, 1, NULL, 0, NULL, NULL, NULL, '2026-01-01 00:00:00', NULL);

INSERT INTO user_security_roles (id, user_id, security_role_id, assigned_at, assigned_by_id) VALUES
  (1, 1, 5, '2026-01-01 00:00:00', NULL),
  (2, 2, 4, '2026-01-01 00:00:00', NULL),
  (3, 3, 2, '2026-01-01 00:00:00', NULL),
  (4, 4, 5, '2026-01-01 00:00:00', NULL),
  (5, 5, 5, '2026-01-01 00:00:00', NULL),
  (6, 6, 4, '2026-01-01 00:00:00', NULL),
  (7, 7, 4, '2026-01-01 00:00:00', NULL),
  (8, 8, 5, '2026-01-01 00:00:00', NULL),
  (9, 9, 5, '2026-01-01 00:00:00', NULL),
  (10, 10, 1, '2026-01-01 00:00:00', NULL),
  (11, 11, 5, '2026-01-01 00:00:00', NULL),
  (12, 12, 5, '2026-01-01 00:00:00', NULL),
  (13, 13, 4, '2026-01-01 00:00:00', NULL),
  (14, 14, 5, '2026-01-01 00:00:00', NULL),
  (15, 15, 5, '2026-01-01 00:00:00', NULL),
  (16, 16, 4, '2026-01-01 00:00:00', NULL),
  (17, 17, 5, '2026-01-01 00:00:00', NULL),
  (18, 18, 5, '2026-01-01 00:00:00', NULL),
  (19, 19, 5, '2026-01-01 00:00:00', NULL),
  (20, 20, 4, '2026-01-01 00:00:00', NULL),
  (21, 21, 5, '2026-01-01 00:00:00', NULL),
  (22, 22, 5, '2026-01-01 00:00:00', NULL),
  (23, 23, 4, '2026-01-01 00:00:00', NULL),
  (24, 24, 5, '2026-01-01 00:00:00', NULL),
  (25, 25, 5, '2026-01-01 00:00:00', NULL),
  (26, 26, 4, '2026-01-01 00:00:00', NULL),
  (27, 27, 5, '2026-01-01 00:00:00', NULL),
  (28, 28, 5, '2026-01-01 00:00:00', NULL),
  (29, 29, 2, '2026-01-01 00:00:00', NULL),
  (30, 30, 3, '2026-01-01 00:00:00', NULL);

INSERT INTO equipment (id, code, name, description, reference, tags, equipment_type_id, is_active, created_at, updated_at) VALUES
  (1, 'MAT-01', 'Tapis de course', 'Tapis de course électrique.', 'TC-2000', '["cardio"]', 1, 1, '2026-01-01 00:00:00', NULL),
  (2, 'MAT-02', 'Rameur', 'Rameur à résistance magnétique.', 'RM-450', '["cardio"]', 1, 1, '2026-01-01 00:00:00', NULL),
  (3, 'MAT-03', 'Kettlebell', 'Kettlebell en fonte de 12 kg.', 'KB-12', '["force"]', 2, 1, '2026-01-01 00:00:00', NULL),
  (4, 'MAT-04', 'Corde à sauter', 'Corde à sauter réglable.', 'CS-01', '["cardio"]', 3, 1, '2026-01-01 00:00:00', NULL),
  (5, 'MAT-05', 'Tapis de yoga', 'Tapis antidérapant.', 'TY-10', '["souplesse"]', 3, 1, '2026-01-01 00:00:00', NULL),
  (6, 'MAT-06', 'Banc de musculation', 'Banc réglable.', 'BM-300', '["force"]', 2, 1, '2026-01-01 00:00:00', NULL);

-- 28 units: the rope CS01-77561 is to repair, the bench BM300-1905-061 is broken.
INSERT INTO equipment_units (id, equipment_id, serial_number, equipment_status_id, purchase_date, created_at, updated_at) VALUES
  (1, 1, 'TC24F81-0093', 1, '2024-02-10', '2026-01-01 00:00:00', NULL),
  (2, 1, 'TC24F81-0127', 1, '2024-02-10', '2026-01-01 00:00:00', NULL),
  (3, 1, 'TC24F82-0310', 1, '2024-02-10', '2026-01-01 00:00:00', NULL),
  (4, 1, 'TC24F82-0466', 1, '2024-02-10', '2026-01-01 00:00:00', NULL),
  (5, 2, 'RM45-2271835', 1, '2024-03-18', '2026-01-01 00:00:00', NULL),
  (6, 2, 'RM45-2271902', 1, '2024-03-18', '2026-01-01 00:00:00', NULL),
  (7, 2, 'RM45-2272214', 1, '2024-03-18', '2026-01-01 00:00:00', NULL),
  (8, 3, 'KB12-A3317', 1, '2023-11-05', '2026-01-01 00:00:00', NULL),
  (9, 3, 'KB12-A3352', 1, '2023-11-05', '2026-01-01 00:00:00', NULL),
  (10, 3, 'KB12-A3388', 1, '2023-11-05', '2026-01-01 00:00:00', NULL),
  (11, 3, 'KB12-A3405', 1, '2023-11-05', '2026-01-01 00:00:00', NULL),
  (12, 3, 'KB12-A3471', 1, '2023-11-05', '2026-01-01 00:00:00', NULL),
  (13, 3, 'KB12-A3490', 1, '2023-11-05', '2026-01-01 00:00:00', NULL),
  (14, 4, 'CS01-77412', 1, '2023-09-21', '2026-01-01 00:00:00', NULL),
  (15, 4, 'CS01-77458', 1, '2023-09-21', '2026-01-01 00:00:00', NULL),
  (16, 4, 'CS01-77493', 1, '2023-09-21', '2026-01-01 00:00:00', NULL),
  (17, 4, 'CS01-77520', 1, '2023-09-21', '2026-01-01 00:00:00', NULL),
  (18, 4, 'CS01-77561', 2, '2023-09-21', '2026-01-01 00:00:00', NULL),
  (19, 5, 'TY10-B0921', 1, '2024-06-01', '2026-01-01 00:00:00', NULL),
  (20, 5, 'TY10-B0947', 1, '2024-06-01', '2026-01-01 00:00:00', NULL),
  (21, 5, 'TY10-B0983', 1, '2024-06-01', '2026-01-01 00:00:00', NULL),
  (22, 5, 'TY10-B1006', 1, '2024-06-01', '2026-01-01 00:00:00', NULL),
  (23, 5, 'TY10-B1032', 1, '2024-06-01', '2026-01-01 00:00:00', NULL),
  (24, 5, 'TY10-B1077', 1, '2024-06-01', '2026-01-01 00:00:00', NULL),
  (25, 6, 'BM300-1904-112', 1, '2022-05-12', '2026-01-01 00:00:00', NULL),
  (26, 6, 'BM300-1904-187', 1, '2022-05-12', '2026-01-01 00:00:00', NULL),
  (27, 6, 'BM300-1905-023', 1, '2022-05-12', '2026-01-01 00:00:00', NULL),
  (28, 6, 'BM300-1905-061', 3, '2022-05-12', '2026-01-01 00:00:00', NULL);

-- Maintenance done by the repairers (32, 33) and the breakdown worker (34).
-- equipment_status_id: state of the unit after the maintenance.
INSERT INTO equipment_maintenance (id, equipment_unit_id, maintenance_date, description, person_id, cost, equipment_status_id, created_at) VALUES
  (1, 1, '2026-06-15', 'Graissage de la bande et contrôle du moteur.', 32, 120.00, 1, '2026-06-15 10:00:00'),
  (2, 18, '2026-10-02', 'Poignée cassée : pièce commandée.', 34, NULL, 2, '2026-10-02 18:30:00'),
  (3, 28, '2026-11-20', 'Vérin hors service, réparation impossible.', 33, 80.00, 3, '2026-11-20 09:15:00');

-- Room of each unit. The broken bench BM300-1905-061 left the main room after its maintenance (end_date).
INSERT INTO room_equipment (id, room_id, equipment_unit_id, start_date, end_date, created_at) VALUES
  (1, 3, 1, '2024-02-10', NULL, '2026-01-01 00:00:00'),
  (2, 3, 2, '2024-02-10', NULL, '2026-01-01 00:00:00'),
  (3, 3, 3, '2024-02-10', NULL, '2026-01-01 00:00:00'),
  (4, 3, 4, '2024-02-10', NULL, '2026-01-01 00:00:00'),
  (5, 3, 5, '2024-03-18', NULL, '2026-01-01 00:00:00'),
  (6, 3, 6, '2024-03-18', NULL, '2026-01-01 00:00:00'),
  (7, 3, 7, '2024-03-18', NULL, '2026-01-01 00:00:00'),
  (8, 1, 8, '2023-11-05', NULL, '2026-01-01 00:00:00'),
  (9, 1, 9, '2023-11-05', NULL, '2026-01-01 00:00:00'),
  (10, 1, 10, '2023-11-05', NULL, '2026-01-01 00:00:00'),
  (11, 1, 11, '2023-11-05', NULL, '2026-01-01 00:00:00'),
  (12, 1, 12, '2023-11-05', NULL, '2026-01-01 00:00:00'),
  (13, 1, 13, '2023-11-05', NULL, '2026-01-01 00:00:00'),
  (14, 1, 14, '2023-09-21', NULL, '2026-01-01 00:00:00'),
  (15, 1, 15, '2023-09-21', NULL, '2026-01-01 00:00:00'),
  (16, 1, 16, '2023-09-21', NULL, '2026-01-01 00:00:00'),
  (17, 1, 17, '2023-09-21', NULL, '2026-01-01 00:00:00'),
  (18, 1, 18, '2023-09-21', NULL, '2026-01-01 00:00:00'),
  (19, 2, 19, '2024-06-01', NULL, '2026-01-01 00:00:00'),
  (20, 2, 20, '2024-06-01', NULL, '2026-01-01 00:00:00'),
  (21, 2, 21, '2024-06-01', NULL, '2026-01-01 00:00:00'),
  (22, 2, 22, '2024-06-01', NULL, '2026-01-01 00:00:00'),
  (23, 2, 23, '2024-06-01', NULL, '2026-01-01 00:00:00'),
  (24, 2, 24, '2024-06-01', NULL, '2026-01-01 00:00:00'),
  (25, 3, 25, '2022-05-12', NULL, '2026-01-01 00:00:00'),
  (26, 3, 26, '2022-05-12', NULL, '2026-01-01 00:00:00'),
  (27, 3, 27, '2022-05-12', NULL, '2026-01-01 00:00:00'),
  (28, 3, 28, '2022-05-12', '2026-11-20', '2026-01-01 00:00:00');

INSERT INTO goals (id, person_id, equipment_id, goal_type_id, value, created_at, updated_at) VALUES
  (1, 1, NULL, 1, 3.00, '2026-11-01 00:00:00', NULL);

INSERT INTO person_subscriptions (id, person_id, subscription_id, start_date, end_date, applied_price, status, created_at) VALUES
  (1, 1, 1, '2026-11-01', '2026-12-01', 30.00, 'ACTIVE', '2026-11-01 00:00:00'),
  (2, 4, 3, '2026-01-15', '2027-01-15', 120.00, 'ACTIVE', '2026-01-15 00:00:00'),
  (3, 5, 2, '2026-06-01', '2026-09-01', 80.00, 'EXPIRED', '2026-06-01 00:00:00'),
  (4, 8, 1, '2026-11-04', '2026-12-04', 30.00, 'ACTIVE', '2026-11-04 00:00:00'),
  (5, 9, 1, '2026-11-02', '2026-12-02', 30.00, 'PENDING', '2026-11-02 00:00:00');

INSERT INTO payments (id, person_id, person_subscription_id, amount, device, payment_method_id, deposit_date, payment_date, status, external_reference, created_at, idempotency_key) VALUES
  (1, 1, 1, 30.00, 'EUR', 1, NULL, '2026-11-01', 'PAID', 'pay-0001', '2026-11-01 00:00:00', NULL),
  (2, 9, 5, 30.00, 'EUR', 1, NULL, '2026-11-02', 'PENDING', 'pay-0002', '2026-11-02 00:00:00', NULL),
  (3, 4, 2, 120.00, 'EUR', 2, NULL, '2026-01-15', 'PAID', 'pay-0003', '2026-01-15 00:00:00', NULL),
  (4, 8, 4, 30.00, 'EUR', 1, NULL, '2026-11-04', 'PAID', '123abc', '2026-11-04 00:00:00', NULL),
  (5, 5, 3, 80.00, 'EUR', 1, NULL, '2026-06-01', 'FAILED', 'pay-0005', '2026-06-01 00:00:00', NULL);

INSERT INTO sessions (id, course_id, room_id, professor_id, start_datetime, end_datetime, capacity, cancelled_at, created_at) VALUES
  -- October and early November 2026
  (1, 1, 1, 6, '2026-10-30 09:00:00', '2026-10-30 10:00:00', 12, NULL, '2026-10-01 00:00:00'),
  (3, 4, 2, 2, '2026-10-30 17:00:00', '2026-10-30 18:00:00', 15, NULL, '2026-10-01 00:00:00'),
  (5, 1, 1, 6, '2026-11-09 09:00:00', '2026-11-09 10:00:00', 12, NULL, '2026-11-01 00:00:00'),
  (6, 4, 2, 2, '2026-11-09 12:30:00', '2026-11-09 13:30:00', 12, NULL, '2026-11-01 00:00:00'),
  (7, 3, 3, 7, '2026-11-09 18:00:00', '2026-11-09 19:00:00', 3, NULL, '2026-11-01 00:00:00'),
  (8, 3, 3, 7, '2026-11-11 17:00:00', '2026-11-11 18:00:00', 15, NULL, '2026-11-01 00:00:00'),
  -- Week of 30 November 2026
  (9, 4, 2, 2, '2026-11-30 12:30:00', '2026-11-30 13:30:00', 12, NULL, '2026-11-01 00:00:00'),
  (10, 3, 3, 7, '2026-12-02 18:00:00', '2026-12-02 19:00:00', 15, NULL, '2026-11-01 00:00:00'),
  (11, 1, 1, 6, '2026-12-05 10:00:00', '2026-12-05 11:00:00', 12, NULL, '2026-11-01 00:00:00'),
  -- Week of 7 December 2026
  (12, 1, 1, 6, '2026-12-07 09:00:00', '2026-12-07 10:00:00', 12, NULL, '2026-11-01 00:00:00'),
  (13, 4, 2, 2, '2026-12-09 18:00:00', '2026-12-09 19:00:00', 12, NULL, '2026-11-01 00:00:00'),
  (14, 3, 3, 7, '2026-12-10 17:00:00', '2026-12-10 18:00:00', 15, '2026-12-08 14:00:00', '2026-11-01 00:00:00'),
  (15, 4, 2, 2, '2026-12-11 12:30:00', '2026-12-11 13:30:00', 12, NULL, '2026-11-01 00:00:00'),
  (16, 3, 3, 7, '2026-12-11 18:00:00', '2026-12-11 19:00:00', 3, NULL, '2026-11-01 00:00:00'),
  (17, 1, 1, 6, '2026-12-12 09:00:00', '2026-12-12 10:00:00', 12, NULL, '2026-11-01 00:00:00'),
  (18, 2, 1, 6, '2026-12-12 10:30:00', '2026-12-12 11:15:00', 12, NULL, '2026-11-01 00:00:00'),
  (19, 5, 2, 2, '2026-12-13 10:00:00', '2026-12-13 10:30:00', 15, NULL, '2026-11-01 00:00:00'),
  -- Week of 14 December 2026
  (20, 1, 1, 6, '2026-12-14 09:00:00', '2026-12-14 10:00:00', 12, NULL, '2026-11-01 00:00:00'),
  (21, 3, 3, 7, '2026-12-16 17:00:00', '2026-12-16 18:00:00', 15, NULL, '2026-11-01 00:00:00'),
  (22, 2, 1, 6, '2026-12-17 18:00:00', '2026-12-17 18:45:00', 12, '2026-12-14 16:00:00', '2026-11-01 00:00:00'),
  (23, 4, 2, 2, '2026-12-18 12:30:00', '2026-12-18 13:30:00', 12, NULL, '2026-11-01 00:00:00');


INSERT INTO bookings (id, person_id, session_id, status_id, cancellation_date, created_at) VALUES
  (1, 1, 17, 1, NULL, '2026-11-02 10:00:00'),
  (2, 1, 21, 2, NULL, '2026-11-03 18:30:00'),
  (3, 4, 17, 1, NULL, '2026-11-03 09:15:00'),
  (4, 4, 16, 1, NULL, '2026-11-04 12:00:00'),
  (5, 5, 16, 1, NULL, '2026-11-04 12:10:00'),
  (6, 8, 16, 1, NULL, '2026-11-04 12:20:00'),
  (7, 9, 16, 3, NULL, '2026-11-05 08:00:00'),
  (8, 1, 1, 1, NULL, '2026-10-25 10:00:00'),
  (9, 5, 15, 4, '2026-11-06 09:00:00', '2026-11-02 14:00:00');

-- One equipment per row: when a mock activity used several, the first one is kept.
-- The mock "effort" and "title" have no column in the schema.
INSERT INTO session_history (id, person_id, session_id, equipment_id, activity_date, duration, heart_rate, calories_burned, created_at) VALUES
  (1, 1, 1, 3, '2026-10-30 09:00:00', 60, NULL, NULL, '2026-10-30 10:00:00'),
  (2, 1, NULL, 1, '2026-10-29 18:00:00', 45, NULL, NULL, '2026-10-29 18:45:00'),
  (3, 1, NULL, 2, '2026-10-27 18:00:00', 45, NULL, NULL, '2026-10-27 18:45:00'),
  (4, 1, 3, 5, '2026-10-30 17:00:00', 60, NULL, NULL, '2026-10-30 18:00:00'),
  (5, 1, NULL, 4, '2026-10-23 18:00:00', 45, NULL, NULL, '2026-10-23 18:45:00'),
  (6, 1, NULL, 3, '2026-10-21 18:00:00', 60, NULL, NULL, '2026-10-21 19:00:00'),
  (7, 1, NULL, NULL, '2026-10-19 18:00:00', 45, NULL, NULL, '2026-10-19 18:45:00'),
  (8, 1, NULL, 2, '2026-10-16 18:00:00', 60, NULL, NULL, '2026-10-16 19:00:00'),
  (9, 1, NULL, NULL, '2026-10-14 18:00:00', 30, NULL, NULL, '2026-10-14 18:30:00');

-- Totals follow the mock history above (9 activities, 450 minutes); calories and heart rate are invented.
INSERT INTO analysis_results (id, person_id, period_start, period_end, activity_count, total_duration, total_calories, average_heart_rate, goal_label, goal_unit, goal_target, goal_weekly_actual, progress_percent, trend, recommendations, created_at) VALUES
  (1, 1, '2026-11-01', '2026-11-30', 9, 450, 3200, 128, 'Régularité', 'séance/sem', 3.00, 2.50, 83, 'STABLE',
   '["Vous êtes régulier : essayez d''allonger légèrement vos séances.","Ajoutez une séance de yoga pour travailler la souplesse."]',
   '2026-11-30 00:00:00');
