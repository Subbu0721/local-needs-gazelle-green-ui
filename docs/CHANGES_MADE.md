# Changes Made

## Contract and Build Fixes

- Aligned backend auth responses with the frontend `{ token, user }` shape.
- Added `ADMIN` to the frontend role type while blocking public admin signup on the backend.
- Added missing frontend subscription API methods.
- Fixed TypeScript compile errors in dashboard and navigation code.

## Location and Feed

- The feed requests browser location access on load.
- After location permission is granted, the feed automatically loads needs within 5 km.
- Added a visible retry action when location permission is blocked or unavailable.
- Disabled third-party reverse geocoding by default; it can be enabled with `VITE_ENABLE_REVERSE_GEOCODING=true`.

## Backend Hardening

- Added request validation for coordinates, radius, paging, titles, areas, and categories.
- Restricted need posting and voting to resident accounts.
- Scoped the business dashboard to local needs instead of global needs.
- Replaced the hard-coded 300-row feed cap with a bounded location query and exact distance filtering.
- Improved API error responses and removed raw 500 exception leakage.

## Data and Deployment

- Added Flyway migration `V1__init_schema.sql`.
- Changed Hibernate to validate schema instead of mutating it.
- Removed unused Redis/cache dependencies and Docker service.
- Removed unused Razorpay Java SDK dependency and secret property.
- Made demo subscription activation environment-gated and disabled in the production profile.
- Added nginx SPA fallback config for Docker frontend routes.

## Tests

- Added backend tests for admin registration blocking, auth response shape, resident-only posting, radius filtering, and geo distance behavior.
- Verified backend tests and frontend production build.
