CREATE DATABASE IF NOT EXISTS resq_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE resq_ai;

CREATE TABLE users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role ENUM('USER','DONOR','HOSPITAL','AMBULANCE_DRIVER','ADMIN') NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  status ENUM('ACTIVE','DISABLED','PENDING') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP NULL
) ENGINE=InnoDB;

CREATE TABLE donors (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  age TINYINT UNSIGNED NOT NULL,
  blood_group ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NOT NULL,
  phone VARCHAR(30) NOT NULL,
  city VARCHAR(80) NOT NULL,
  locality VARCHAR(120) NOT NULL,
  last_donation_date DATE NULL,
  available TINYINT(1) NOT NULL DEFAULT 0,
  emergency_notifications TINYINT(1) NOT NULL DEFAULT 0,
  location_sharing TINYINT(1) NOT NULL DEFAULT 0,
  profile_status ENUM('ACTIVE','SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
  CONSTRAINT fk_donor_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE hospitals (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  hospital_name VARCHAR(160) NOT NULL,
  registration_number VARCHAR(80) NOT NULL UNIQUE,
  phone VARCHAR(30) NOT NULL,
  address VARCHAR(240) NOT NULL,
  city VARCHAR(80) NOT NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  emergency_contact VARCHAR(120) NOT NULL,
  verification_status ENUM('PENDING','VERIFIED','REJECTED') NOT NULL DEFAULT 'PENDING',
  CONSTRAINT fk_hospital_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE donor_locations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  donor_user_id BIGINT UNSIGNED NOT NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_donor_time (donor_user_id, recorded_at),
  CONSTRAINT fk_donor_location_user FOREIGN KEY (donor_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE ambulance_drivers (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  driver_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  ambulance_number VARCHAR(60) NOT NULL UNIQUE,
  ambulance_type ENUM('Basic Life Support','Advanced Life Support','Patient Transport','Other') NOT NULL,
  organization VARCHAR(160) NOT NULL,
  city VARCHAR(80) NOT NULL,
  availability ENUM('AVAILABLE','BUSY','OFFLINE') NOT NULL DEFAULT 'OFFLINE',
  online TINYINT(1) NOT NULL DEFAULT 0,
  location_sharing TINYINT(1) NOT NULL DEFAULT 0,
  verification_status ENUM('PENDING','VERIFIED','REJECTED') NOT NULL DEFAULT 'PENDING',
  CONSTRAINT fk_driver_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE blood_requests (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  hospital_user_id BIGINT UNSIGNED NOT NULL,
  blood_group ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NOT NULL,
  units_required TINYINT UNSIGNED NOT NULL,
  urgency ENUM('NORMAL','URGENT','CRITICAL') NOT NULL,
  required_by DATETIME NOT NULL,
  description VARCHAR(1000) NOT NULL,
  contact_number VARCHAR(30) NOT NULL,
  status ENUM('ACTIVE','FULFILLED','CANCELLED') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_blood_hospital FOREIGN KEY (hospital_user_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE blood_request_notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  blood_request_id BIGINT UNSIGNED NOT NULL,
  donor_user_id BIGINT UNSIGNED NOT NULL,
  distance_km DECIMAL(8,2) NULL,
  response ENUM('PENDING','CAN_DONATE','NOT_AVAILABLE') NOT NULL DEFAULT 'PENDING',
  notified_at TIMESTAMP NULL,
  responded_at TIMESTAMP NULL,
  UNIQUE KEY uq_blood_recipient (blood_request_id, donor_user_id),
  CONSTRAINT fk_blood_notification_request FOREIGN KEY (blood_request_id) REFERENCES blood_requests(id) ON DELETE CASCADE,
  CONSTRAINT fk_blood_notification_donor FOREIGN KEY (donor_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE ambulance_requests (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  requester_user_id BIGINT UNSIGNED NULL,
  driver_user_id BIGINT UNSIGNED NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  description VARCHAR(1000) NOT NULL,
  status ENUM('PENDING','ACCEPTED','EN_ROUTE','ARRIVED','COMPLETED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL,
  CONSTRAINT fk_ambulance_requester FOREIGN KEY (requester_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_ambulance_driver FOREIGN KEY (driver_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE ambulance_locations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  driver_user_id BIGINT UNSIGNED NOT NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  availability ENUM('AVAILABLE','BUSY','OFFLINE') NOT NULL,
  recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_driver_time (driver_user_id, recorded_at),
  CONSTRAINT fk_location_driver FOREIGN KEY (driver_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE notification_subscriptions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  endpoint VARCHAR(1000) NOT NULL UNIQUE,
  p256dh VARCHAR(255) NOT NULL,
  auth_key VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_subscription_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE emergency_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_user_id BIGINT UNSIGNED NULL,
  action_name VARCHAR(80) NOT NULL,
  entity_type VARCHAR(80) NULL,
  entity_id BIGINT UNSIGNED NULL,
  metadata JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_log_actor FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE rate_limits (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ip_address VARBINARY(16) NOT NULL,
  action_name VARCHAR(80) NOT NULL,
  window_started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  request_count SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  UNIQUE KEY uq_rate_window (ip_address, action_name, window_started_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admins (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP NULL,
  CONSTRAINT fk_admin_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS donor_requests (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  donor_user_id BIGINT UNSIGNED NOT NULL,
  hospital_user_id BIGINT UNSIGNED NOT NULL,
  blood_group ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NOT NULL,
  urgency ENUM('NORMAL','URGENT','CRITICAL') NOT NULL,
  distance_km DECIMAL(8,2) NULL,
  status ENUM('SENT','ACCEPTED','DECLINED','EXPIRED','FULFILLED') NOT NULL DEFAULT 'SENT',
  message VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  responded_at TIMESTAMP NULL,
  expires_at DATETIME NULL,
  INDEX idx_donor_request_status (status),
  INDEX idx_donor_request_donor (donor_user_id),
  CONSTRAINT fk_donor_request_donor FOREIGN KEY (donor_user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_donor_request_hospital FOREIGN KEY (hospital_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS emergency_requests (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  requester_user_id BIGINT UNSIGNED NULL,
  emergency_type VARCHAR(80) NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  severity ENUM('LOW','MEDIUM','HIGH','CRITICAL') NOT NULL DEFAULT 'HIGH',
  status ENUM('PENDING','ASSIGNED','RESOLVED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL,
  INDEX idx_emergency_status (status),
  INDEX idx_emergency_user (requester_user_id),
  CONSTRAINT fk_emergency_request_user FOREIGN KEY (requester_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reports (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reporter_user_id BIGINT UNSIGNED NULL,
  reported_entity_type VARCHAR(80) NOT NULL,
  reported_entity_id BIGINT UNSIGNED NULL,
  reason VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  evidence TEXT NULL,
  status ENUM('PENDING','UNDER_REVIEW','INVESTIGATING','RESOLVED','DISMISSED') NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL,
  resolved_by_admin_id BIGINT UNSIGNED NULL,
  resolution_notes TEXT NULL,
  INDEX idx_report_status (status),
  INDEX idx_report_entity (reported_entity_type, reported_entity_id),
  CONSTRAINT fk_report_reporter FOREIGN KEY (reporter_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_report_resolver FOREIGN KEY (resolved_by_admin_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  entity_type VARCHAR(80) NULL,
  entity_id BIGINT UNSIGNED NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notification_user (user_id, is_read),
  CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admin_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  admin_id BIGINT UNSIGNED NOT NULL,
  action VARCHAR(120) NOT NULL,
  target_type VARCHAR(80) NULL,
  target_id BIGINT UNSIGNED NULL,
  description TEXT NOT NULL,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin_logs_admin (admin_id, timestamp),
  CONSTRAINT fk_admin_log_admin FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

ALTER TABLE blood_requests
  ADD COLUMN IF NOT EXISTS search_radius_km TINYINT UNSIGNED NULL AFTER required_by,
  ADD COLUMN IF NOT EXISTS hospital_location VARCHAR(160) NULL AFTER required_by,
  ADD COLUMN IF NOT EXISTS notes TEXT NULL AFTER description,
  ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMP NULL AFTER created_at;

ALTER TABLE blood_requests
  MODIFY COLUMN status ENUM('PENDING','SEARCHING','DONORS_CONTACTED','PARTIALLY_FULFILLED','FULFILLED','CANCELLED','EXPIRED') NOT NULL DEFAULT 'PENDING';

ALTER TABLE hospitals
  MODIFY COLUMN verification_status ENUM('PENDING','APPROVED','REJECTED','SUSPENDED','DEACTIVATED') NOT NULL DEFAULT 'PENDING';

ALTER TABLE donor_locations
  ADD INDEX idx_donor_lat_lng (latitude, longitude);

ALTER TABLE ambulance_drivers
  MODIFY COLUMN availability ENUM('AVAILABLE','ON_CALL','OFFLINE') NOT NULL DEFAULT 'OFFLINE';

ALTER TABLE blood_request_notifications
  ADD COLUMN IF NOT EXISTS request_status ENUM('SENT','ACCEPTED','DECLINED','EXPIRED','FULFILLED') NOT NULL DEFAULT 'SENT' AFTER response;

CREATE INDEX IF NOT EXISTS idx_blood_requests_status ON blood_requests(status);
CREATE INDEX IF NOT EXISTS idx_blood_requests_group ON blood_requests(blood_group);
CREATE INDEX IF NOT EXISTS idx_donors_availability ON donors(available);
CREATE INDEX IF NOT EXISTS idx_hospitals_status ON hospitals(verification_status);
CREATE INDEX IF NOT EXISTS idx_amb_drivers_status ON ambulance_drivers(availability, verification_status);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
