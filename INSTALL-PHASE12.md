# Phase 12 — Public read-only demo

This update is based on the uploaded committed StockFlow source (f9482a3).
It preserves administrator and employee accounts, existing data, and the four
existing database migrations. There is no new Prisma migration or dependency.

## 1. Install locally

1. Stop your running StockFlow development/production server with Ctrl+C.
2. In the StockFlow terminal run `git status --short`. If you have pending
   changes, save them in a separate commit or backup first so you do not lose them.
3. Extract the phase 12 update ZIP somewhere outside the project.
4. Copy its contents into `C:\Users\USER\Projects\stockflow` (the folder that
   contains package.json). Merge folders and replace the included files.
   **Do not paste app inside app.** Do not replace the real .env.
5. For local testing, use only a separate database containing fictional sample
   inventory, names, and financial records. Do not enable demo on real business
   data. Use your normal project environment with the two flags set in PowerShell:

   ```powershell
   $env:STOCKFLOW_ALLOW_REGISTRATION = "false"
   $env:STOCKFLOW_ENABLE_DEMO = "true"
   node --test tests/*.test.mjs
   npm run build
   npm run start -- --hostname 127.0.0.1
   ```

   If you need to install dependencies, run `npm ci --include=dev` first.
   Your normal DATABASE_URL and AUTH_SECRET still need to be configured locally.
   If the local production login gives UntrustedHost, use your previously working
   local AUTH_TRUST_HOST=true and AUTH_URL=http://localhost:3000 setup.

6. Open http://localhost:3000/stockflow/login in an incognito window. Click
   **Try Live Demo**. See the checks below. Then sign out and test your existing
   admin login. Do not put the demo flag into a real business environment.

## 2. Push and deploy

Only after local tests pass:

```powershell
git status --short
git add app components lib auth.ts .env.example tests/phase12-demo.mock.test.mjs README.md docs/testing.md INSTALL-PHASE12.md
git diff --cached --stat
git commit -m "Add opt-in read-only portfolio demo and improve users table"
git push origin main
```

Review the staged diff before committing. Do not commit any actual .env or
database credentials. Leave Render's existing DATABASE_URL, AUTH_SECRET, PORT
and AUTH_TRUST_HOST unchanged. Do not run prisma migrate reset or recreate the
database. Render may automatically deploy after the push; if it does not, use
Manual Deploy > Deploy latest commit.

Wait for the first deployment to succeed. The demo is OFF by default.
Check your Render database is the separate demo database and that everything
visible to the public (including product/category/supplier names, pricing,
stock levels, recent movement quantities and aggregate financial reports)
is fictional and safe to disclose. Review the demo data first. Confirm the
old leaked database credential has been revoked.

In Render > stockflow > Environment, keep STOCKFLOW_ALLOW_REGISTRATION=false.
Add a variable with key STOCKFLOW_ENABLE_DEMO and value true. Save and
rebuild/deploy. Keep the Free plan. Wait for successful deployment.

Your live login page is:
https://stockflow-n7n6.onrender.com/stockflow/login

Setting STOCKFLOW_ENABLE_DEMO=false and redeploying turns the guest mode off.
The server checks both flags when issuing and reading guest sessions. No demo
database user or password is created. No public administrator credential is
needed or should be shared.

## 3. Verify before sharing publicly

Using an incognito window:

- Login page shows Try Live Demo, but no Create an account link.
- Try Live Demo opens the dashboard and shows the read-only banner.
- Sidebar shows Dashboard, Notifications, Products, Categories, Inventory,
  Inventory analytics, Reports. Search, filters, and aggregate CSV export work.
- Products and inventory have no add, edit, archive or stock-adjustment buttons.
- Test direct URLs for /stockflow/users, /stockflow/settings,
  /stockflow/suppliers, /stockflow/purchase-orders, /stockflow/movements,
  /stockflow/sales, /stockflow/expenses, and an existing /stockflow/sales/[id].
  None should reveal their data (a not-found response is expected).
- No account profile, password change, user management or transaction form is
  exposed to the guest. Existing server actions independently require staff or admin.
- Sign out. Reload /stockflow/dashboard; it should redirect to sign-in.
- Sign in as your existing administrator; the Users table should be readable,
  all original sidebar modules and mutation controls should still work.
- Check notification badge and refresh, analytics, and report filters. If the
  instance has been asleep, allow for a cold start.
- Disable the demo flag and redeploy if anything unexpected is seen.

This is a portfolio-only read-only mode, not multi-tenant isolation. It reads a
subset of the configured database, not synthetic data generated independently
of it. Never use it against a real business database or disclose actual employee,
customer, supplier or financial information. Public hosting also needs monitoring
and network-level abuse protection if usage grows.
