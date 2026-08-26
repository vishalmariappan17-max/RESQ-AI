# Admin Portal Setup Guide

## Step 1: Database Setup

Run the schema in your MySQL client:

```bash
mysql -u root -p < backend/schema.sql
mysql -u root -p resq_ai < backend/migrations/admin_portal.sql
```

Or paste the contents of `backend/schema.sql` and `backend/migrations/admin_portal.sql` directly into phpMyAdmin or MySQL Workbench.

## Step 2: Create Admin User

Run these SQL commands in your MySQL client to create a test admin account:

```sql
-- Insert admin user into users table
INSERT INTO users (role, email, password_hash, status, created_at) 
VALUES ('ADMIN', 'admin@resq.ai', '$2y$10$EixZaYVK1fsbw1ZfbX3OzeIKZzQvci3r.6sLnL5.5VYCUIv0LEaZe', 'ACTIVE', NOW());

-- Get the user ID (it will be auto-incremented)
-- Then insert into admins table (replace 1 with the actual user ID if different)
INSERT INTO admins (user_id, full_name, phone, created_at) 
VALUES (1, 'System Administrator', '+1-800-ADMIN', NOW());
```

**Default Test Credentials:**
- **Email:** `admin@resq.ai`
- **Password:** `password` (this is what the hashed value decodes to)

## Step 3: Access the Admin Portal

1. Make sure your project is running on Apache/PHP
2. Navigate to: `http://localhost/admin/login.php` (or `http://localhost/resq-ai/admin/login.php` if in subfolder)
3. Log in with the credentials above
4. Change your password in Settings after first login

---

## All Admin Pages Available

| Page | URL | Purpose |
|------|-----|---------|
| Login | `/admin/login.php` | Secure admin authentication |
| Dashboard | `/admin/dashboard.php` | Overview and quick stats |
| Donors | `/admin/donors.php` | Manage donor accounts and status |
| Hospitals | `/admin/hospitals.php` | Approve/verify/manage hospitals |
| Ambulance Drivers | `/admin/ambulances.php` | Verify and manage ambulance drivers |
| Blood Requests | `/admin/blood-requests.php` | Monitor and update blood requests |
| Emergency Requests | `/admin/emergency.php` | Track emergency requests |
| Reports | `/admin/reports.php` | Review user reports and incidents |
| Notifications | `/admin/notifications.php` | View system notifications |
| Activity Log | `/admin/activity.php` | Audit trail of admin actions |
| Analytics | `/admin/analytics.php` | Statistics and charts |
| Settings | `/admin/settings.php` | Admin profile and password change |
| Logout | `/admin/logout.php` | Secure logout |

---

## Database Configuration

The file `backend/config.php` contains your local database settings:
- Host: `127.0.0.1`
- Database: `resq_ai`
- User: `root`
- Password: (empty - standard XAMPP default)

Edit this file if your MySQL credentials are different.

---

## Next Steps

1. ✅ Run the schema SQL files to set up all tables
2. ✅ Run the admin user creation SQL above
3. ✅ Start your Apache + MySQL (XAMPP)
4. ✅ Log in at `/admin/login.php`
5. ✅ Test each admin page
6. ✅ Change your password in Settings

**Note:** If PHP/MySQL is not installed locally, follow the setup instructions for XAMPP:
- Download from https://www.apachefriends.org/
- Install Apache, MySQL, PHP
- Place the RESQ-AI project in `C:\xampp\htdocs\resq-ai\`
- Start Apache and MySQL from the XAMPP Control Panel
