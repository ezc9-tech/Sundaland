# Sundaland

## Welcome

This is the Group 7 project for Intro to Software Engineering. Currently, this repository is a work in progress. As the semester continues, this README will be updated with setup instructions, working files, and proper documentation.

## How to Contribute

Firstly, clone the repository. Grab the repo link (SSH or HTTPS), navigate to your terminal, and run: 
`git clone <link>`

Navigate into the project folder, then create and switch to your own branch so that you can make Pull Requests (PRs): 
`git checkout -b <branch name>`

Ensure your branch is up to date with the main branch: 
`git pull origin main`

Once you have made your changes, stage them: 
`git add .` 
*(Note: Use `git add <file name>` if you only want to stage specific files)*

Commit those changes with a descriptive message: 
`git commit -m "<commit message>"`

Push the changes up to your remote branch: 
`git push -u origin <branch name>`

Finally, navigate to GitHub and open a Pull Request against the `main` branch. Make sure to add proper documentation and details about your changes as requested.

## How to run Frontend

Firstly, change your main directory to frontend:
`cd frontend`

Then, install all dependencies:
`npm i`

Finally, run this and navigate to the localhost link it provides:
`npm run dev`

Ensure that if you push changes to the repository to run eslint beforehand:
`npm run lint`

## How to run Backend

Firstly, change your main directory to backend:
`cd backend`

Then, install all dependencies:
`npm i`

### Backend database and Prisma setup

The backend uses Prisma 7 with PostgreSQL. Before starting the server, make sure PostgreSQL is running and create a local database for the project. Configure its connection string in `backend/.env` (this file is ignored by Git and must not be committed):

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/DATABASE_NAME?schema=public"
```

Run the following commands from the `backend` directory after installing dependencies:

```bash
npx prisma generate --config prisma7.config.ts
npx prisma migrate dev --config prisma7.config.ts
```

OR

```bash
npx prisma db push
```

To populate the database with the project's sample data, run the seed script from the `backend` directory:

```bash
npm run seed_db
```

The seed script clears existing application data before inserting its sample users, companies, products, and related records. Only run it against a database where it is safe to replace the current data.

Seeded accounts share the password `1234`. Use `admin@marketplace.com` for the admin, `sarah@techstore.com` for a seller with sales and refund requests, and `bob.buyer@gmail.com` for a buyer with requested, approved, and denied refunds. Approved refunds appear as cancelled orders; denied refunds retain their previous order status. The activity log records the refund decisions. Pending accounts and listings remain available for testing admin approvals; seeded orders contain only approved listings.

The Prisma config is named `prisma7.config.ts` rather than Prisma's default `prisma.config.ts`, so pass `--config prisma7.config.ts` to Prisma CLI commands. `prisma generate` creates the Prisma Client in `backend/generated/prisma`. That generated folder is intentionally ignored by Git, so run generate after cloning, installing dependencies, or changing the Prisma schema. `migrate dev` applies the checked-in migrations to your development database. When you change `prisma/schema.prisma`, create and apply a named migration, then regenerate the client:

```bash
npx prisma migrate dev --name describe_your_change --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
```

Commit the updated `prisma/schema.prisma` and the new migration under `prisma/migrations/`; do not commit generated Prisma Client files or `.env`. For production, apply committed migrations with `npx prisma migrate deploy --config prisma7.config.ts` rather than `migrate dev`.

The PostgreSQL connection is passed to Prisma through the `PrismaPg` adapter in `utils/prisma.ts`. Reuse the shared `prisma` instance in backend code rather than creating a new `PrismaClient` for each request. For example, backend modules can import it with `import { prisma } from "../utils/prisma.ts"` and query a model with `await prisma.user.findMany()`.

Finally, run the backend and navigate to the localhost link it provides:
`npm run dev`

## Automated checks

GitHub Actions runs checks on pushes and pull requests targeting `main` or
`sprint_4`. The frontend job installs dependencies, runs ESLint, and builds the
app. The backend job installs dependencies and runs the Jest test suite. These
checks do not deploy the app; deployment can be added once a deployment process
is selected.

## Admin oversight

The admin dashboard supports approving or denying pending accounts and listings. Admins can revoke or restore access for approved accounts, revoke or restore approved listings, review listing change history, and search recent account, order, and refund activity. Recent listing changes and user activity are searchable, paginated tables showing up to the latest 100 events each; select View to inspect details. Admin API routes require an authenticated admin account.

The activity history is stored in the `ActivityLog` table. Apply the checked-in migrations and regenerate Prisma Client after updating the database schema.


## Tests

### Frontend

Locally, configure the backend to use a test database and seed it before running
the tests. From the `frontend` directory, run `npm run test:e2e`; Playwright
starts the frontend and backend servers. Install the browser binaries first
with `npx playwright install --with-deps`. The GitHub Actions workflow
provisions a PostgreSQL service, applies migrations, seeds the test data, and
runs the Playwright suite.

The admin tests use the seeded admin login and create unique pending accounts
and listings for each test, removing their fixtures afterward. They connect
directly to the database using `DATABASE_URL` from the environment or
`backend/.env`; ensure any reused backend server uses the same test database.
Apply the migrations before running the tests.

### Backend

All you have to do is run `npm run test` to run all unit and integration tests on the backend.