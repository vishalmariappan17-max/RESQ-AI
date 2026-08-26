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
