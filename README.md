# StockFlow

**Inventory management, business operations and reporting in one place.**

StockFlow is a full-stack web application designed to help small retail businesses manage products, monitor inventory, receive supplier purchases, record sales and track operating performance. It brings everyday stock workflows and actionable insights into a single dashboard.

[**Try the live demo**](https://stockflow-n7n6.onrender.com/stockflow/login) · [Architecture](docs/architecture.md) · [Testing documentation](docs/testing.md)

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma)
![Tests](https://img.shields.io/badge/Automated%20tests-28%20passed-198754)
![Deployment](https://img.shields.io/badge/Deployment-Render-46E3B7)

## Live demo

Visit the [StockFlow login page](https://stockflow-n7n6.onrender.com/stockflow/login) and select **Try Live Demo**. No account or administrator password is required.

The public demo contains fictional sample data. Visitors can explore the dashboard, notifications, products, categories, inventory, inventory analytics and aggregate financial reports. Guests cannot modify records or access staff-only transaction and administration pages.

The app is hosted on Render's free tier, so the first visit after inactivity may take about a minute to load.

## Key features

| Module | Functionality |
| --- | --- |
| Dashboard | Product counts, stock value, sales revenue, stock activity and reorder alerts |
| Products and categories | SKU management, cost and selling prices, search, filters and archiving |
| Inventory and stock movements | Stock-in/out, movement reasons, quantity validation and history |
| Suppliers and purchase orders | Supplier management, multi-item orders, receiving and cancellation |
| Sales and invoices | Multi-item sales, automatic stock deductions and print/save-as-PDF invoices |
| Expenses | Operating expense recording, categorization and audited voiding |
| Inventory analytics | Best sellers, stock health, movement totals and products with no recorded recent sales |
| Notifications | Automatically updated low-stock and out-of-stock alerts |
| Financial reports | Revenue, cost of goods, gross profit, expenses, estimated operating profit and CSV export |
| Users and settings | Administrator/employee roles, account approval, profile updates, password changes and business settings |

## Screenshots

Explore the screens directly in the [read-only live demo](https://stockflow-n7n6.onrender.com/stockflow/login).

<!--
Portfolio screenshot gallery: activate only after replacing or reviewing the existing
images for personal information, real contacts and sensitive data.
These references use the filenames already present in docs/screenshots.

### Dashboard
![StockFlow dashboard](docs/screenshots/Dashboard.png)

### Products and inventory
![Product catalog](docs/screenshots/Product.png)
![Inventory management](docs/screenshots/Inventory.png)

### Analytics and notifications
![Inventory analytics](docs/screenshots/Inventory%20Analytics.png)
![Stock notifications](docs/screenshots/Notification.png)

### Financial reporting and invoice
![Financial reports](docs/screenshots/Financial%20Reports.png)
![Sales invoice](docs/screenshots/Sales%20Invoice.png)
-->

## Technology stack

| Layer | Technologies |
| --- | --- |
| Full-stack framework | Next.js 16 (App Router, Server Components, Server Actions, Route Handlers) |
| Interface | React, TypeScript, Tailwind CSS, Lucide React |
| Database | PostgreSQL (Prisma Postgres) |
| ORM | Prisma ORM 7 |
| Authentication | Auth.js, JWT sessions, bcryptjs |
| Testing | Node.js test runner, unit tests, mocked database tests and manual browser checks |
| Version control and hosting | Git, GitHub, Render |

## Architecture

```mermaid
flowchart LR
    A["Admin / Employee / Demo visitor"] --> B["Next.js App Router"]
    B --> C["Server Components and Actions"]
    B --> D["Auth and Alert API Routes"]
    C --> E["Authentication and Authorization"]
    D --> E
    C --> F["Prisma Client"]
    D --> F
    E --> F
    F --> G[("PostgreSQL")]
```

The application uses server-side authorization, validation and database transactions. Inventory changes and their history records are committed together. Sales store unit-price and catalog-cost snapshots; invoices retain their original issuer details.

For the entity relationship diagram and request flows, see [Architecture and database design](docs/architecture.md).

## Quality assurance and testing

**28/28 automated tests passed** in the local test suite, including the six tests added for the public demo. The production build and TypeScript checks also passed during development.

| Test area | Coverage |
| --- | --- |
| Inventory and alerts | Reorder threshold boundaries, zero-stock conditions, archived products and empty datasets |
| Purchasing and sales | Single receipt, cancellation, stock deduction, invalid quantities, transaction rollback and server-side price validation |
| Financial calculations | Decimal money arithmetic, reporting date boundaries, expenses and negative operating profit |
| Authentication | Password policy, login throttling, session versions and account activation |
| Authorization | Administrator/employee permissions, read-only guest sessions and rejection of guest mutation attempts |

[Download QA Test Cases and Execution Report](docs/StockFlow_QA_Test_Portfolio.xlsx)

### Manual verification

Manual checks include profile updates, business settings persistence, default reorder thresholds, new invoice business details, password changes, inventory analytics and notification clearance after replenishment. The deployed login, public demo and sample-data reporting were also checked.

Example validation using the demonstration dataset:

| Metric | Verified result |
| --- | ---: |
| Available inventory (133 units in − 15 units out) | 118 units |
| Sales revenue | LKR 62,500.00 |
| Catalog cost of goods sold | LKR 40,000.00 |
| Gross profit | LKR 22,500.00 |
| Operating expenses | LKR 7,000.00 |
| Estimated operating profit | LKR 15,500.00 |

Run the test suite from the project root with Node.js 24:

```sh
node --test tests/*.test.mjs
```

See [Testing and verification](docs/testing.md) for evidence, scenarios and remaining checks. Mocked tests and manual verification do not replace full browser automation, live database concurrency testing or an independent security audit.

## Getting started locally

### Prerequisites

- Node.js 24 LTS and npm
- Git
- A PostgreSQL development database that you control
- Access to this repository

### 1. Install dependencies

Clone the repository and open a terminal in the project directory.

```sh
npm ci
```

### 2. Configure environment variables

In Windows PowerShell, copy the example configuration:

```powershell
Copy-Item .env.example .env
```

Edit the new `.env` file using your own development database connection string and a unique authentication secret.

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=verify-full"
AUTH_SECRET="REPLACE_WITH_A_UNIQUE_RANDOM_SECRET"
AUTH_URL="http://localhost:3000"
AUTH_TRUST_HOST=true
STOCKFLOW_ALLOW_REGISTRATION=true
STOCKFLOW_ENABLE_DEMO=false
```

Generate a random secret locally with:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Use the database provider's required SSL configuration. These host and registration settings are for local development only. Never commit a real `.env` file or authentication credentials.

### 3. Initialize the database

Apply the checked-in migrations to your own empty development database:

```sh
npx prisma validate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
```

Do not reset an existing database.

### 4. Start the development server

```sh
npm run dev -- --hostname 127.0.0.1
```

Open [http://localhost:3000/stockflow/register](http://localhost:3000/stockflow/register) and request a development account. New passwords must be at least 15 characters and no more than 72 UTF-8 bytes.

In a separate terminal, run:

```sh
npx prisma studio --config prisma7.config.ts
```

In your **own development database only**, locate the initial account in the User table and set its role to `ADMIN` and `isActive` to `true`. Do not change its password hash. Close Prisma Studio afterward.

Sign in at [http://localhost:3000/stockflow/login](http://localhost:3000/stockflow/login). Subsequent employee account requests can be managed through the Users page when registration is enabled.

### 5. Build and start in production mode locally

Stop the development server first.

```powershell
$env:STOCKFLOW_ALLOW_REGISTRATION = "false"
npm run build
npm run start -- --hostname 127.0.0.1
```

Use the approved account to test production-mode sign-in. The production deployment uses a separate database, HTTPS URL and environment-specific secret.

## Project structure

```text
app/
  api/                    Authentication and stock alert endpoints
  stockflow/              Business screens, login and registration
components/stockflow/     Reusable forms, charts and navigation
lib/
  prisma.ts               Prisma client
  stockflow/              Server actions, validation and business logic
prisma/
  schema.prisma           Relational database models
  migrations/             Database migration history
tests/                    Automated logic and mock-database tests
docs/                     Architecture, testing and screenshots
auth.ts                   Authentication configuration
prisma7.config.ts         Prisma configuration
```

## Security and business rules

- Role-based access checks are performed on the server, not just in the interface.
- Credentials are hashed using bcryptjs; account-based throttling limits repeated authentication attempts.
- Session version checks invalidate old sessions after password or account-status changes.
- Stock cannot be deducted below zero, and receiving a purchase order twice cannot increase stock twice.
- Low-stock alerts remain active at or below the reorder threshold and clear after replenishment above it.
- The optional public demo requires `STOCKFLOW_ENABLE_DEMO=true` and `STOCKFLOW_ALLOW_REGISTRATION=false`. It must only be enabled on a dedicated fictional sample-data database. See [demo configuration](INSTALL-PHASE12.md).

### Project scope

StockFlow is a single-business portfolio application, not a multi-tenant SaaS platform or full accounting system. Its estimated operating profit excludes taxes, refunds, payments and other accounting adjustments. Email verification, password recovery and MFA are outside the current scope. Production use would require further security, concurrency, monitoring and operational review.

## Author

**Sithmi Weerakoon**  
BSc in Management Information Systems (Special) — NSBM Green University

Portfolio project demonstrating full-stack development, relational database design, business-logic validation, software quality assurance and cloud deployment.
