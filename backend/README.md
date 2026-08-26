# RESQ AI Emergency Response Network

This backend is additive to the existing Vite first-aid application. The browser calls `backend/api.php` with same-origin session cookies. PHP validates input, uses PDO prepared statements, hashes passwords with `password_hash()`, verifies with `password_verify()`, and checks the authenticated role before every protected action.

## XAMPP setup

1. Install XAMPP with Apache, PHP, and MySQL/MariaDB.
2. Copy the project folder to `C:\xampp\htdocs\resq-ai` (or create an Apache alias that points to `C:\RESQ AI`).
3. Start Apache and MySQL in the XAMPP Control Panel.
4. Open phpMyAdmin at `http://localhost/phpmyadmin`.
5. Import `backend/schema.sql`. It creates the `resq_ai` database and all network tables.
6. Copy `backend/config.example.php` to `backend/config.php` and set the database values. `config.php` must remain server-only and must not contain frontend secrets.
7. Open the app through Apache, for example `http://localhost/resq-ai/`. Do not use `file:///...`; geolocation, service workers, and cookies require a secure context or localhost.

For a Vite-only development session, the old RESQ AI UI and fallback knowledge base continue to work, but the PHP network correctly shows that its backend is unavailable. Vite does not execute PHP.

## First admin account

Generate a password hash on the server. Do not store a plain password in SQL:

```powershell
php -r "echo password_hash('replace-with-a-long-password', PASSWORD_DEFAULT), PHP_EOL;"
```

Then insert the returned hash in phpMyAdmin:

```sql
USE resq_ai;
INSERT INTO users (role, email, password_hash, status)
VALUES ('ADMIN', 'admin@example.test', 'PASTE_GENERATED_HASH_HERE', 'ACTIVE');
```

Delete the hash from shell history where appropriate, use HTTPS in production, and change the account email/password before deployment.

## Registering and testing

1. Scroll to **Emergency Network** and select **Blood Donor**, **Hospital Portal**, or **Ambulance Portal**.
2. Register with a password of at least 10 characters. Registration automatically starts a PHP session; the UI never displays donor phone/email to other users.
3. Donors must separately enable availability, 24/7 notifications, and approximate location. Each permission is explicit. Browser notification permission is never silently granted.
4. A hospital account starts as `Verification Status: PENDING`. An administrator must verify it in the database or through a future admin action endpoint before treating it as operationally verified.
5. A hospital creates a blood request. PHP matches the requested blood group against donors who are available, have emergency notifications enabled, and have location sharing enabled. Matching uses private latest donor coordinates and sends only approximate distance to the donor/hospital workflow.
6. A donor sees the request and can choose **I CAN DONATE** or **NOT AVAILABLE**. No exact donor location is exposed to the hospital.
7. An ambulance driver sets `AVAILABLE`, grants location permission, and starts location sharing. The page uses `navigator.geolocation.watchPosition()` and posts timestamped coordinates while the page is active. The driver should stop sharing when done.
8. A user selects **Find Ambulance**, grants location permission, sees only available drivers with approximate distance/type, and can request a selected ambulance. The driver receives the pending request and can accept or reject it.

## Web Push configuration

The app uses the Notification API, a service worker at `public/sw.js`, browser PushSubscription storage, and PHP triggering through `backend/notifications.php`.

1. Install Composer on the XAMPP/PHP machine.
2. From `backend`, run `composer install`; this installs `minishlink/web-push`.
3. Generate VAPID keys using a trusted server-side process. Never put private keys in `src`, `public`, or `localStorage`.
4. Configure server environment variables: `RESQ_VAPID_SUBJECT`, `RESQ_VAPID_PUBLIC_KEY`, and `RESQ_VAPID_PRIVATE_KEY`.
5. Expose only the public key to the page at deployment time, for example with a small server-rendered config before `src/main.js`:

```html
<script>window.RESQ_PUSH_CONFIG = { publicKey: 'YOUR_PUBLIC_VAPID_KEY' };</script>
```

Do not commit that value if your deployment treats it as sensitive. The private key must exist only in the PHP server environment. Without Composer/VAPID, requests are still stored and visible after sign-in, but the API explicitly reports that push delivery is not configured.

## Architecture and data flow

- Browser portal -> `src/api/network.js` -> same-origin `backend/api.php`.
- PHP session identifies the user; role checks gate donor, hospital, driver, and admin actions.
- `users` stores identity and password hash; role-specific tables store only relevant profile data.
- Hospitals create `blood_requests`; PHP writes eligible `blood_request_notifications` rows and optionally calls `notifications.php` for Web Push.
- Donor location is stored in `donor_locations`; driver location is stored in `ambulance_locations`. Both are private operational data and are only used for approximate distance calculations.
- Ambulance requests move through `PENDING`, `ACCEPTED`, `EN_ROUTE`, `ARRIVED`, `COMPLETED`, or `CANCELLED` in the database. This frontend currently exposes creation and accept/reject; later status transitions should be protected driver/user actions.
- `public/sw.js` displays only payloads actually delivered by the Web Push service.

## Failure handling and localhost limitations

- No PHP/database: the portal shows a backend unavailable message; existing first-aid fallback and hospital locator remain usable.
- Location denied: nearby searches and sharing stop with a permission message; no fallback coordinates are used for network operations.
- Notifications denied: the UI explains how to enable them; no silent permission bypass is attempted.
- No matching donors/ambulances: the UI shows an explicit empty state.
- Service workers and geolocation work on `localhost` and HTTPS, not ordinary insecure LAN origins. Browser tabs cannot provide unrestricted background ambulance tracking; production needs a native app or a separately reviewed background-location design.
- This starter backend does not claim hospital/driver verification until an administrator actually sets the verification status. It also does not expose exact personal coordinates in ordinary UI.

## Before public deployment

Use HTTPS, move the API behind a production web server, restrict CORS to the exact frontend origin, add CSRF tokens and stricter session cookie settings, add login/request rate limiting, rotate secrets, add audit/admin verification screens, add a queue/worker for reliable push retries, validate emergency operator workflows, encrypt backups, configure monitoring, and perform a security/privacy review. Do not treat this prototype as a certified medical dispatch service without appropriate clinical, legal, and operational review.
