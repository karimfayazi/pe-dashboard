# PE Dashboard

Next.js (App Router) login app with SQL Server auth and JWT session in httpOnly cookie.

## Setup

1. **Create the app** (if not already created):

   ```bash
   npx create-next-app@latest . --typescript --tailwind=false --eslint --app --src-dir --import-alias "@/*"
   ```

   If you already have this repo, skip and use existing `package.json`.

2. **Install dependencies**:

   ```bash
   npm install mssql jose
   ```

   (`jose` is used for JWT so middleware can verify tokens on the Edge.)

3. **Environment**:

   Copy the example env and set real values (do not commit `.env.local`):

   ```bash
   cp .env.local.example .env.local
   ```

   Edit `.env.local`:

   - `SQLSERVER_CONNECTION_STRING` – your SQL Server connection string.
   - `JWT_SECRET` – at least 32 characters (e.g. `openssl rand -base64 32`).

4. **Run**:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). You should be redirected to `/login`.

## Auth config (table/columns)

To match your database schema, edit **`src/lib/authConfig.ts`**:

- **`tableName`** – user table (e.g. `UsersTable`, `PE_Users`).
- **`regionIdColumn`** – column for region/user ID (e.g. `RegionID`).
- **`passwordColumn`** – column that stores the password (hash or plain).
- **`useHashedPassword`** – `true` if the column stores `HASHBYTES('SHA2_256', password)`; `false` for plain text.
- **`fullNameColumn`** – display name column (e.g. `FullName`).
- **`userTypeColumn`** – optional role/type column (e.g. `UserType`).

If the table or columns don’t exist yet, create them (e.g. with hashed password) and point `authConfig` to the correct names.

## Routes

- `/` – redirects to `/login` or `/dashboard` if already logged in.
- `/login` – login form (Region ID, Password). On success, sets JWT in httpOnly cookie and redirects to `/dashboard`.
- `/dashboard` – protected; shows “Welcome to PE Dashboard” and user info from the token. Redirects to `/login` if not authenticated.

## Build

```bash
npm run build
npm start
```
