# LocalNeeds

LocalNeeds is a Spring Boot + React app for discovering local resident demand signals. Residents post and vote on needs near their current location. Business users unlock a protected dashboard to see real-time demand counts for the same local radius.

## What It Does

- Prompts the browser for location access on the feed.
- Automatically loads needs posted within 5 km of the user's current coordinates.
- Lets resident accounts post needs and toggle votes.
- Hides exact real-time vote counts from resident feeds.
- Lets subscribed business accounts see real-time local demand counts.
- Blocks public admin registration and keeps admin creation out of the public signup API.

## Tech Stack

- Frontend: React 18, React Router, TypeScript, Vite, plain CSS
- Backend: Java 17, Spring Boot 3.3, Spring Security, JWT, Spring Data JPA
- Database: MySQL
- Migrations: Flyway
- API docs: Swagger / OpenAPI
- Subscription flow: local demo order + demo activation, disabled by default in production profile

## Run Locally

### 1. Start MySQL

```powershell
docker compose up -d mysql
```

The local backend uses MySQL username `root` and password `root`.
The JDBC URL includes `createDatabaseIfNotExist=true`, so the `localneeds` database is created automatically if it does not already exist:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/localneeds?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=root
```

### 2. Run backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Backend:

```text
http://localhost:8080
```

Swagger:

```text
http://localhost:8080/swagger-ui.html
```

### 3. Run frontend

```powershell
cd frontend
npm install
npm run dev
```

Frontend:

```text
http://localhost:5173
```

## Test Flow

1. Register a resident account and allow browser location access.
2. The feed automatically loads needs within 5 km of the current browser location.
3. Post a need as a resident.
4. Vote once to support a need, then click again to withdraw the vote.
5. Register a business account.
6. Open the business dashboard and create a local demo order to activate the subscription.
7. View real-time vote counts for needs within 5 km of the business account location.

## Verification

```powershell
cd backend
mvn.cmd test
```

```powershell
npm --prefix frontend run build
```

## Important Notes

- Production should set `APP_DEMO_SUBSCRIPTIONS_ENABLED=false`; the `prod` profile already does this.
- Production must set a strong `APP_JWT_SECRET`.
- Flyway owns database schema creation; Hibernate validates the schema instead of mutating it.
- If backend startup fails after you previously ran an older copy of this app, recreate the local MySQL volume with `docker compose down -v` and then `docker compose up -d mysql`. This resets demo data but removes old schema/user conflicts.
- Reverse geocoding is off by default to avoid sending coordinates to a third-party service. Set `VITE_ENABLE_REVERSE_GEOCODING=true` only when that tradeoff is acceptable.
- Do not commit `.env`, `node_modules`, `target`, `dist`, build info files, logs, or local tooling scratch folders.
