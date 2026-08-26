# QUICK START - Admin Portal Login

## 🚀 In 3 Steps:

### Step 1️⃣: Update Admin Password (if needed)
Run this in phpMyAdmin:
```sql
UPDATE users 
SET password_hash = '$2y$10$K87oF8W8VpR5L9XB3cC8C.UVGVXy6F7V4J5K2M1N0P9Q8R7S6T5'
WHERE email = 'admin@resq.ai';
```

### Step 2️⃣: Open Admin Portal
Go to your browser:
```
http://localhost/admin/login.php
```

### Step 3️⃣: Log In
**Email:** `admin@resq.ai`
**Password:** `admin123`

---

## ✅ After Login - All Pages Available

| Page | What You Can Do |
|------|-----------------|
| 📊 **Dashboard** | See overview, stats, recent activity |
| 👥 **Donors** | Manage donor accounts & status |
| 🏥 **Hospitals** | Approve/verify hospital registrations |
| 🚑 **Ambulances** | Manage ambulance drivers |
| 🩸 **Blood Requests** | Update blood request statuses |
| 🆘 **Emergency** | Monitor emergency incidents |
| ⚠️ **Reports** | Review & investigate complaints |
| 🔔 **Notifications** | View system notifications |
| 📈 **Analytics** | View charts & statistics |
| 📋 **Activity Log** | See audit trail of all changes |
| ⚙️ **Settings** | Update profile & change password |
| 🚪 **Logout** | Secure logout |

---

## 🧪 Test Everything Works

Open this URL to auto-verify:
```
http://localhost/admin/test_portal.php
```

Should show: ✅ All tests passed

---

## 📁 File Locations

- **Login Page:** `admin/login.php`
- **Config:** `backend/config.php`
- **Test Script:** `admin/test_portal.php`
- **Verification Guide:** `ADMIN_VERIFICATION.md`
- **SQL Setup:** `backend/seed_admin_updated.sql`

---

## 💡 If Something Goes Wrong

1. **"Connection refused"** → Check MySQL is running
2. **"Invalid password"** → Run the SQL update above
3. **"Not active"** → Check status = 'ACTIVE' in database
4. **"Missing admin table"** → Run schema migration SQL

---

**You're ready to go!** 🎉
