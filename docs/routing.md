# Routing & Domain Architecture

XNR uses two domains:

| Domain | Purpose |
|---|---|
| `xnr.test` (main) | Public marketing / landing page |
| `app.xnr.test` (subdomain) | All authenticated app routes, auth, settings, portal |

---

## Environment Variables

```dotenv
APP_URL=https://xnr.test
APP_DOMAIN=xnr.test
APP_SUBDOMAIN=app.xnr.test
SESSION_DOMAIN=.xnr.test
SESSION_SECURE_COOKIE=true
```

`APP_DOMAIN` and `APP_SUBDOMAIN` are used by `config/app.php` and `config/fortify.php`. If they are absent, both values are derived from `APP_URL` via `parse_url()` — so the minimum required entry is `APP_URL`.

`SESSION_DOMAIN=.xnr.test` (leading dot) is required so the session cookie and `XSRF-TOKEN` are shared across both domains. `SESSION_SECURE_COOKIE=true` is required when running HTTPS so the browser actually sends the cookies on each request.

---

## Route Groups

### `routes/web.php`

Two top-level `Route::domain()` groups:

```php
// xnr.test — public only
Route::domain(config('app.domain'))->group(function () {
    Route::get('/', ...)->name('home');
});

// app.xnr.test — all app routes
Route::domain(config('app.subdomain'))->group(function () {
    Route::get('dashboard', ...)->name('dashboard');
    Route::prefix('tools')->...
    Route::middleware(['auth', 'verified'])->group(...); // workspace picker, invitations
    require 'settings.php';
    require 'admin.php';
    require 'project-management.php';
    require 'time-tracking.php';
});
```

`require`d route files inherit the subdomain from the outer group — no additional `Route::domain()` call is needed inside them.

### `routes/portal.php`

Registered separately in `bootstrap/app.php` via the `then` callback:

```php
Route::middleware('web')
    ->domain(config('app.subdomain'))
    ->group(base_path('routes/portal.php'));
```

### Fortify auth routes (`/login`, `/register`, `/forgot-password`, etc.)

Scoped to `app.xnr.test` via `config/fortify.php`:

```php
'domain' => env('APP_SUBDOMAIN', 'app.'.parse_url(env('APP_URL', 'http://localhost'), PHP_URL_HOST)),
```

This means `xnr.test/login` returns **404** — auth is only reachable at `app.xnr.test/login`.

---

## Config Keys

| Key | Source | Default (when env absent) |
|---|---|---|
| `config('app.domain')` | `APP_DOMAIN` | Host extracted from `APP_URL` |
| `config('app.subdomain')` | `APP_SUBDOMAIN` | `app.` + host from `APP_URL` |
| `config('fortify.domain')` | `APP_SUBDOMAIN` | `app.` + host from `APP_URL` |

All three fall back to deriving from `APP_URL`, so you never need to set them explicitly in a standard environment — they are explicit for production clarity.

---

## Route URL Generation

Because Fortify routes are domain-scoped, `route()` generates absolute URLs pointing to the correct domain:

| Named route | Generated URL |
|---|---|
| `route('home')` | `https://xnr.test` |
| `route('login')` | `https://app.xnr.test/login` |
| `route('register')` | `https://app.xnr.test/register` |
| `route('dashboard')` | `https://app.xnr.test/dashboard` |
| `route('password.request')` | `https://app.xnr.test/forgot-password` |
| `route('verification.notice')` | `https://app.xnr.test/email/verify` |
| `route('portal.enter', ['token' => ...])` | `https://app.xnr.test/portal/enter/{token}` |

Email links (verification, password reset) are built with `URL::temporarySignedRoute()` — they also resolve to `app.xnr.test` because Fortify's `verification.verify` and `password.reset` routes are domain-scoped.

---

## Landing Page → App Navigation

The landing page (`xnr.test`) lives outside Inertia's SPA context relative to the app. Inertia `<Link>` cannot navigate cross-domain (it uses XHR). All links from the landing page to app routes must be plain `<a>` tags with absolute URLs.

The landing page controller passes these as props:

```php
Route::get('/', function () {
    return Inertia::render('index', [
        'loginUrl'    => route('login'),
        'registerUrl' => Features::enabled(Features::registration()) ? route('register') : null,
        'dashboardUrl'=> route('dashboard'),
        'canonicalUrl'=> 'https://'.config('app.domain').'/',
    ]);
})->name('home');
```

The frontend uses them as plain anchors:

```tsx
<a href={loginUrl}>Log in</a>
<a href={dashboardUrl}>Dashboard</a>
```

Do not use Wayfinder-generated paths for cross-domain navigation — Wayfinder returns relative paths which resolve against the current origin (`xnr.test`), not the app subdomain.

---

## Logout & Account Deletion

After logout (Fortify `LogoutResponse` contract) and after account deletion (`ProfileController::destroy`), the app redirects to `app.xnr.test/login`.

Both use `Inertia::location()` instead of `redirect()`:

```php
return Inertia::location(route('login'));
```

`redirect()` returns an HTTP 302, which Inertia intercepts as an internal SPA navigation. Cross-domain `302` redirects silently fail in Inertia because it cannot navigate to a different origin via XHR. `Inertia::location()` returns a `409` with an `X-Inertia-Location` header, which tells the client to do `window.location = url` — a full hard navigation that works cross-domain.

---

## CSRF / Session Cookies

With two domains sharing the same session, cookies must be configured correctly:

| Setting | Value | Why |
|---|---|---|
| `SESSION_DOMAIN` | `.xnr.test` | Leading dot makes the cookie available to `xnr.test` and all subdomains |
| `SESSION_SECURE_COOKIE` | `true` | Required on HTTPS — without it, browsers may refuse to send the cookie |
| `SESSION_PATH` | `/` | Cookie applies to all paths |

If you change `SESSION_SECURE_COOKIE` or `SESSION_DOMAIN`, clear existing cookies in your browser — old cookies with the wrong flags will cause CSRF 419 errors even after the configuration is corrected.

---

## Local Development (Herd / Valet)

Both the main domain and subdomain must be secured separately:

```bash
# Herd
herd secure xnr
herd secure app.xnr       # creates app.xnr.test with a separate cert
```

Then set your `.env`:

```dotenv
APP_URL=https://xnr.test
APP_DOMAIN=xnr.test
APP_SUBDOMAIN=app.xnr.test
SESSION_DOMAIN=.xnr.test
SESSION_SECURE_COOKIE=true
```

Run `php artisan optimize:clear` after any `.env` change to flush the config cache.

---

## Adding New Routes

- Routes for authenticated users belong inside the `Route::domain(config('app.subdomain'))` group in `routes/web.php`, or in one of the `require`d files that is already inside that group.
- The marketing domain group should only ever contain `home` and any other public-facing marketing pages.
- Portal routes belong in `routes/portal.php` — they are automatically scoped to the subdomain via `bootstrap/app.php`.
- Never register auth or app routes without a domain scope — an undomain-scoped route responds on every domain.

---

## Testing

In tests, `route()` generates URLs based on the routes registered by the test environment. No `APP_DOMAIN` or `APP_SUBDOMAIN` override is needed in `phpunit.xml` — the values are derived from `APP_URL` via `config/app.php`.

```php
// Correct — uses named routes, domain is resolved automatically
$this->get(route('home'))->assertOk();
$this->post(route('login'), [...])->assertRedirect(route('dashboard', absolute: false));
$this->post(route('logout'))->assertRedirect(route('login'));
```
