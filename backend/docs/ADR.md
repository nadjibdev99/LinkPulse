# LinkPulse Architecture Decision Records (ADR)

## ADR-001: Atomic Click Counter for `max_clicks` Concurrency

- **Context:** Multiple concurrent visitors clicking a short link with a remaining quota of 1 (`click_count == max_clicks - 1`) can race if the backend reads `click_count` in Python and writes `click_count + 1` in a separate step.
- **Decision:** Enforce availability and increment the counter in a single atomic SQL statement in `services/link_service.py`:
  ```sql
  UPDATE links
  SET click_count = click_count + 1
  WHERE id = :id
    AND is_disabled = false
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > :now)
    AND (max_clicks IS NULL OR click_count < max_clicks)
  ```
- **Consequences:** PostgreSQL acquires a row-level lock for the `UPDATE`. Exactly `max_clicks` requests succeed (`rowcount == 1`), and any concurrent request beyond the limit receives `rowcount == 0` and is served the `410 Gone` HTML page.

---

## ADR-002: Background Click Analytics, GeoIP Timeout, and In-Memory Cache

- **Context:** External IP geolocation (`https://ipwho.is/{ip}`) must never block the `302` redirect or break if the third-party service is slow or unreachable, and raw visitor IP addresses must never be stored.
- **Decision:**
  - Execute click enrichment (`record_click_in_background`) via FastAPI `BackgroundTasks` using its own SQLAlchemy session after the redirect response is dispatched.
  - Apply a strict timeout (`GEOIP_TIMEOUT_SECONDS`, default `1.5s`) and skip private/loopback IPs.
  - Cache resolved `(country_code, country, city)` results in memory per IP for 1 hour (`_CACHE_TTL_SECONDS = 3600`) to avoid redundant API calls.
  - On timeout, error, or missing IP, fall back safely without fabricating geographic data and always store `ip_address = None`.
- **Consequences:** Redirect latency remains independent of external API availability, and visitor privacy is preserved.

---

## ADR-003: Role-Based Access Control (RBAC) and Server-Side Ownership

- **Context:** LinkPulse serves both standard users (who manage only their own links) and administrators (who moderate abuse across all users).
- **Decision:**
  - Store `role` (`"user"` or `"admin"`) on `users` and embed `role` inside the signed JWT payload alongside `sub` and `exp`.
  - Always assign `role = "user"` on public registration (`POST /api/auth/register`); administrator accounts are provisioned strictly via `seed.py` or database administration.
  - Enforce authentication in `get_current_user` (`401 not_authenticated` / `token_expired`), admin privileges in `require_admin` (`403 admin_only`), and link ownership in `get_owned_link` (`403 forbidden` / `404 not_found`).
  - Prevent owners from editing links disabled by an admin (`409 link_disabled`) while still allowing them to view analytics or delete the link.
- **Consequences:** Authorization rules are enforced consistently on the server regardless of client requests.
