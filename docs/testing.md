# StockFlow testing and verification

## Confirmed evidence

| Check | Result |
| --- | --- |
| Phase 11 logic and mock-database test suite | 22 passed when tested with earlier patches |
| Local Next.js production compilation and TypeScript check | Passed |
| Local production page generation | 25/25 static pages generated during the reported build |
| Local production sign-in | Passed after local Auth.js host configuration |
| Profile update | Passed (manual) |
| Persistent business settings | Passed (manual) |
| Product default reorder level | Passed (manual) |
| New invoice issuer details | Passed (manual) |
| Password change | Passed (manual) |
| Inventory analytics | Passed (manual) |
| Alert cleared after replenishing above threshold | Passed (manual) |

The mock-database tests exercise validation, money arithmetic, purchase receipt/sale transaction behavior, expense reporting, date boundaries, alert access, account policy and throttling logic. They are not live PostgreSQL concurrency or full browser integration tests.

## Demonstration consistency checks

The demonstration captured on 23 December 2026 includes six products and two completed sales. The figures below come from the supplied demonstration screenshots, not live business data.

| Metric | Verification |
| --- | ---: |
| Stock movements into inventory | 173 units |
| Stock movements out of inventory | 30 units |
| Available inventory (173 − 30) | 143 units |
| Stock value (sum of quantity × catalog unit cost) | LKR 313,800 |
| Stock status | 4 healthy, 1 low, 1 out of stock |
| Sales revenue | LKR 60,000 |
| Catalog cost of goods sold | LKR 40,000 |
| Gross profit (60,000 − 40,000) | LKR 20,000 |
| Operating expenses | LKR 62,500 |
| Estimated operating profit (20,000 − 62,500) | −LKR 42,500 |

The negative operating profit is an expected result of the example expense values, not an application error.

## Remaining release verification

These checks are **not yet claimed as passed end-to-end**. Use a demo/test account and database, not real customer data.

| ID | Scenario | Expected result |
| --- | --- | --- |
| T01 | Attempt to record stock-out for a product with zero stock | Rejected; no stock movement committed |
| T02 | Attempt a sale containing more stock than is available | Rejected; no completed sale or partial stock change |
| T03 | Attempt a repeat receipt of a received purchase order | No duplicate quantity increase; receive control disabled or request rejected |
| T04 | Create a product using an existing SKU | Duplicate rejected; existing product remains unchanged |
| T05 | Open protected dashboard in a signed-out private window | Redirect to login |
| T06 | Sign in with an active test employee and visit /stockflow/users, /stockflow/reports and /stockflow/expenses directly | Unauthorized access denied; no protected list or values displayed |
| T07 | Attempt catalog/business-settings mutations as employee | Not permitted on UI or server |
| T08 | Deactivate the test employee while signed in on another device/window | Old session cannot access protected data on a new request |
| T09 | Change a test password while another session is active | Old session cannot authorize new requests |
| T10 | Narrow browser viewport and operate navigation, product and sales forms | Usable mobile layout; wide tables scroll within their containers |
| T11 | Export report CSV | Downloaded data matches report period and figures |
| T12 | Check invoice Print / Save PDF | Correct values; only invoice shown on print preview |
| T13 | Set up a clean clone against an empty test database | Dependencies, migrations, client generation, build and local sign-in work using README instructions |
| T14 | Public staging security and operational review | Proper HTTPS/domain, non-shared secrets, protected data, restricted registration and reviewed abuse controls |

## Running automated tests

```sh
node --experimental-strip-types --test "tests/*.mjs"
```

Run in the project root with Node.js 24. The suite uses mocked dependencies; it should not point at the live database.

## Phase 12: public read-only demo

Run the full test suite with `node --test tests/*.test.mjs` on Node 24.
The six new mock/authorization tests cover the opt-in flags, provider identity,
token/session separation, guest access guards, attempts to directly call all
eleven existing authenticated mutation actions, disabling a guest session, and
preservation of administrator/employee checks. Framework mocks do not verify
deployment-specific cookies, database behavior or UI; follow the incognito
browser checks in [INSTALL-PHASE12.md](../INSTALL-PHASE12.md) too.

Verification during preparation (temporary isolated PGlite database loaded using
the existing migration SQL, not your hosted database):
- Production Next.js build and TypeScript checking completed successfully.
- 28/28 automated tests passed (22 previous tests and 6 new Phase 12 tests).
- HTTP smoke test of the actual demo login form issued a guest session; all
  seven allowed pages rendered sample data as applicable, and all eight tested
  restricted URLs denied access. Anonymous alert API returned 401; guest and
  administrator alert API returned 200. Guest logout and existing administrator
  sign-in/Users page also passed.
- Render deployment, real Prisma Postgres behavior, browser visuals and user
  interaction still require verification after installation.
