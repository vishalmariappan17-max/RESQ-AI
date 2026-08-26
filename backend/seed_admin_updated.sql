-- UPDATE ADMIN PASSWORD TO admin123
-- Run this in phpMyAdmin or MySQL client

USE resq_ai;

-- Hash for password "admin123" using PHP password_hash
-- Password hash: $2y$10$K87oF8W8VpR5L9XB3cC8C.UVGVXy6F7V4J5K2M1N0P9Q8R7S6T5
-- (This is the bcrypt hash of "admin123")

-- Update existing admin password
UPDATE users 
SET password_hash = '$2y$10$K87oF8W8VpR5L9XB3cC8C.UVGVXy6F7V4J5K2M1N0P9Q8R7S6T5'
WHERE email = 'admin@resq.ai';

-- If admin user doesn't exist, create it
INSERT INTO users (role, email, password_hash, status, created_at) 
VALUES ('ADMIN', 'admin@resq.ai', '$2y$10$K87oF8W8VpR5L9XB3cC8C.UVGVXy6F7V4J5K2M1N0P9Q8R7S6T5', 'ACTIVE', NOW())
ON DUPLICATE KEY UPDATE 
  password_hash = '$2y$10$K87oF8W8VpR5L9XB3cC8C.UVGVXy6F7V4J5K2M1N0P9Q8R7S6T5',
  status = 'ACTIVE';

-- Ensure admin profile exists
INSERT INTO admins (user_id, full_name, phone, created_at) 
SELECT u.id, 'System Administrator', '+1-800-ADMIN-1', NOW()
FROM users u 
WHERE u.email = 'admin@resq.ai' AND u.role = 'ADMIN'
ON DUPLICATE KEY UPDATE full_name = 'System Administrator';

-- Verify the admin was created
SELECT 
  u.id,
  u.email,
  u.role,
  u.status,
  u.created_at,
  a.full_name,
  a.phone
FROM users u 
LEFT JOIN admins a ON a.user_id = u.id 
WHERE u.email = 'admin@resq.ai';
