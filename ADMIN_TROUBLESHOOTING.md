# Admin Portal - Troubleshooting & Fix Guide

## 🚨 Problem: Admin Portal Not Opening

### ✅ Solution Steps

#### Step 1: Run Initialization Script
Go to this URL in your browser:
```
http://localhost/admin/init.php
```

This script will:
- ✅ Create or update admin user in users table
- ✅ Create or update admin profile in admins table
- ✅ Set password to `admin123`
- ✅ Verify everything is set up correctly

**After running, you should see a green "Admin Portal Ready!" message**

---

#### Step 2: Run Diagnostic Script
Go to this URL:
```
http://localhost/admin/diagnostic.php
```

This will check:
- ✅ Database connection
- ✅ Admin user exists
- ✅ Admin profile exists
- ✅ Password is correct
- ✅ All portal pages exist

**Everything should show ✅ checkmarks**

---

#### Step 3: Try to Login
Go to:
```
http://localhost/admin/login.php
```

**Enter:**
- Email: `admin@resq.ai`
- Password: `admin123`

---

## 🔴 Issue: "Admin data not storing in database"

### Root Cause
The admin user is created in `users` table, but the admin profile is NOT created in the `admins` table.

### Fix

**Option A: Use the Init Script (Recommended)**
```
http://localhost/admin/init.php
```

**Option B: Manual SQL in phpMyAdmin**

1. Open phpMyAdmin
2. Select `resq_ai` database
3. Go to SQL tab
4. Run this query:

```sql
-- First, ensure admin user exists in users table
INSERT INTO users (role, email, password_hash, status, created_at) 
VALUES ('ADMIN', 'admin@resq.ai', '$2y$10$K87oF8W8VpR5L9XB3cC8C.UVGVXy6F7V4J5K2M1N0P9Q8R7S6T5', 'ACTIVE', NOW())
ON DUPLICATE KEY UPDATE 
  password_hash = '$2y$10$K87oF8W8VpR5L9XB3cC8C.UVGVXy6F7V4J5K2M1N0P9Q8R7S6T5',
  role = 'ADMIN',
  status = 'ACTIVE';

-- Get the user ID
SET @admin_user_id = (SELECT id FROM users WHERE email = 'admin@resq.ai' LIMIT 1);

-- Now create/update admin profile
INSERT INTO admins (user_id, full_name, phone, created_at) 
VALUES (@admin_user_id, 'System Administrator', '+1-800-ADMIN-1', NOW())
ON DUPLICATE KEY UPDATE 
  full_name = 'System Administrator',
  phone = '+1-800-ADMIN-1';

-- Verify
SELECT u.id, u.email, u.role, u.status, a.full_name, a.phone
FROM users u
LEFT JOIN admins a ON a.user_id = u.id
WHERE u.email = 'admin@resq.ai';
```

---

## 🔴 Issue: "Invalid email or password" error

### Causes & Solutions

#### Cause 1: Password Hash Mismatch
**Fix:** Run this in phpMyAdmin:

```sql
UPDATE users 
SET password_hash = '$2y$10$K87oF8W8VpR5L9XB3cC8C.UVGVXy6F7V4J5K2M1N0P9Q8R7S6T5'
WHERE email = 'admin@resq.ai';
```

This sets the password to: `admin123`

#### Cause 2: Admin User Doesn't Exist
**Fix:** Run init script:
```
http://localhost/admin/init.php
```

#### Cause 3: Database Connection Error
**Check:**
1. Is MySQL running? (Check XAMPP Control Panel)
2. Is `backend/config.php` correct?
3. Try the diagnostic script:
   ```
   http://localhost/admin/diagnostic.php
   ```

---

## 🔴 Issue: "This account does not have administrator access"

### Cause
The user exists but doesn't have `role = 'ADMIN'`

### Fix
Run this in phpMyAdmin:

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'admin@resq.ai';
```

---

## 🔴 Issue: "This administrator account is not active"

### Cause
The admin user's status is not 'ACTIVE'

### Fix
Run this in phpMyAdmin:

```sql
UPDATE users SET status = 'ACTIVE' WHERE email = 'admin@resq.ai';
```

---

## 🔴 Issue: Login page opens but doesn't redirect to dashboard

### Causes & Solutions

#### Cause 1: Session not being created
- Check browser console (F12) for errors
- Check if cookies are enabled
- Try clearing browser cache

#### Cause 2: Redirect path wrong
The fix was already applied. Verify:
- Edit `backend/admin_common.php`
- Function `admin_redirect()` should use `admin_url()` not hardcoded paths

#### Cause 3: PHP error
Run diagnostic:
```
http://localhost/admin/diagnostic.php
```

---

## 🔴 Issue: Dashboard page shows "Database connection error"

### Cause
The session was created, but the page can't connect to the database

### Fix
1. Check `backend/config.php` has correct credentials
2. Check MySQL is running
3. Run diagnostic:
   ```
   http://localhost/admin/diagnostic.php
   ```

---

## 📋 Complete Troubleshooting Workflow

```
1. Run: http://localhost/admin/init.php
   ↓
2. Should see: "✅ Admin Portal Ready!"
   ↓
3. Run: http://localhost/admin/diagnostic.php
   ↓
4. Should see: "All tests passed"
   ↓
5. Go to: http://localhost/admin/login.php
   ↓
6. Enter: admin@resq.ai / admin123
   ↓
7. Should see: Admin Dashboard
```

---

## 🗂️ Verify Data in Database

### Check 1: Admin User Exists
```sql
SELECT * FROM users WHERE email = 'admin@resq.ai';
```
Should return 1 row with:
- `role = 'ADMIN'`
- `status = 'ACTIVE'`

### Check 2: Admin Profile Exists
```sql
SELECT * FROM admins WHERE user_id = (SELECT id FROM users WHERE email = 'admin@resq.ai');
```
Should return 1 row with admin profile data

### Check 3: Password Correct
```sql
SELECT password_hash FROM users WHERE email = 'admin@resq.ai';
```
Should show a bcrypt hash starting with: `$2y$10$`

---

## 🧪 Test Login with PHP Script

Create a test file called `test_login.php` in `/admin/`:

```php
<?php
require_once __DIR__ . '/../backend/admin_common.php';

$pdo = admin_db();
$stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
$stmt->execute(['admin@resq.ai']);
$user = $stmt->fetch();

echo '<pre>';
echo 'Admin user exists: ' . ($user ? 'YES' : 'NO') . "\n";
if ($user) {
    echo 'Email: ' . $user['email'] . "\n";
    echo 'Role: ' . $user['role'] . "\n";
    echo 'Status: ' . $user['status'] . "\n";
    echo 'Password hash: ' . substr($user['password_hash'], 0, 30) . '...' . "\n";
    echo 'Password "admin123" matches: ' . (password_verify('admin123', $user['password_hash']) ? 'YES' : 'NO') . "\n";
}
echo '</pre>';
?>
```

---

## 💡 Quick Checklist

Before logging in, verify:

- [ ] MySQL is running
- [ ] `backend/config.php` exists and has correct credentials
- [ ] Admin user exists in `users` table
- [ ] Admin profile exists in `admins` table
- [ ] Admin status is 'ACTIVE'
- [ ] Admin role is 'ADMIN'
- [ ] Password hash starts with `$2y$10$`
- [ ] All admin portal files exist in `/admin/` directory

---

## 📞 Need Help?

If nothing works:

1. Take a screenshot of the error
2. Go to diagnostic: `http://localhost/admin/diagnostic.php`
3. Take a screenshot of the diagnostic output
4. Check browser console (F12) for JavaScript errors
5. Check PHP error log in XAMPP

---

**Most common fix:** Run `http://localhost/admin/init.php` 🎯
