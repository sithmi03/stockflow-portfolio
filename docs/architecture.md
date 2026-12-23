# StockFlow architecture and database design

## Request flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js
    participant A as Authorization
    participant P as Prisma
    participant DB as PostgreSQL
    B->>N: Submit sale
    N->>A: Verify session and active user
    A->>P: Read account status and session version
    P->>DB: Query user
    DB-->>A: Account details
    A-->>N: Authenticated actor
    N->>P: Begin sale transaction
    P->>DB: Read active products and prices
    P->>DB: Insert sale and item snapshots
    P->>DB: Conditionally decrement stock
    alt All products have sufficient stock
        P->>DB: Record stock-out history and commit
        N-->>B: Success and invoice
    else Invalid product or insufficient stock
        P->>DB: Roll back
        N-->>B: Validation error
    end
```

The database owns durable inventory quantities, transaction records and account state. Server Actions handle mutations; server-side validation and authorization remain authoritative even if a browser control is disabled or hidden.

## Conceptual entity relationship diagram

This is a simplified relationship view of the key models established during development, not a replacement for the exact `prisma/schema.prisma` file. Cardinalities and secondary audit relationships should be checked against the final schema before publication.

```mermaid
erDiagram
    CATEGORY ||--o{ PRODUCT : categorizes
    SUPPLIER |o--o{ PRODUCT : supplies
    PRODUCT ||--o{ STOCK_MOVEMENT : records
    USER ||--o{ STOCK_MOVEMENT : records
    SUPPLIER ||--o{ PURCHASE_ORDER : receives
    USER ||--o{ PURCHASE_ORDER : creates
    PURCHASE_ORDER ||--o{ PURCHASE_ORDER_ITEM : contains
    PRODUCT ||--o{ PURCHASE_ORDER_ITEM : ordered
    USER ||--o{ SALE : creates
    SALE ||--o{ SALE_ITEM : contains
    PRODUCT ||--o{ SALE_ITEM : sold
    USER ||--o{ EXPENSE : records
    PRODUCT {
        string id PK
        string sku UK
        string name
        decimal costPrice
        decimal sellingPrice
        int stockQuantity
        int reorderLevel
    }
    CATEGORY {
        string id PK
        string name
    }
    SUPPLIER {
        string id PK
        string name
    }
    USER {
        string id PK
        string email UK
        string role
        boolean isActive
        int sessionVersion
    }
    STOCK_MOVEMENT {
        string id PK
        string productId FK
        string userId FK
        string type
        int quantity
        string reason
    }
    PURCHASE_ORDER {
        string id PK
        string reference UK
        string supplierId FK
        string status
        decimal total
    }
    PURCHASE_ORDER_ITEM {
        string id PK
        string purchaseOrderId FK
        string productId FK
        int quantity
        decimal unitCost
    }
    SALE {
        string id PK
        string reference UK
        string createdById FK
        string customerName
        decimal total
        string issuerName
    }
    SALE_ITEM {
        string id PK
        string saleId FK
        string productId FK
        int quantity
        decimal unitPrice
        decimal unitCost
    }
    EXPENSE {
        string id PK
        string createdById FK
        decimal amount
        string category
        datetime occurredOn
    }
```

Other supporting models:

- **BusinessSettings** — singleton business identity, contact information and default reorder level used for future invoices and new products.
- **AuthThrottle** — expiring, secret-derived account-action attempt counters.
- Purchase orders also record receiving and cancellation actors; expenses retain voiding information. The diagram omits these secondary relations to improve readability.

## Authorization model

| Operation | Administrator | Active employee |
| --- | --- | --- |
| Read dashboard, catalog, inventory and stock alerts | Yes | Yes |
| Create/edit/archive catalog records | Yes | No |
| Record stock movements and sales | Yes | Yes |
| Create/receive/cancel purchase orders | Yes | No |
| Record/void operating expenses and access financial reports | Yes | No |
| Approve/deactivate employees | Yes | No |
| Edit own profile and change password | Yes | Yes |
| Modify business settings | Yes | No |

The matrix describes the intended server-side role rules in the Phase 11 code. Final end-to-end employee permission testing remains necessary. Screens hidden from a role's navigation are also protected on the server where required; merely hiding a link is not a security control.

## Design decisions

- **Transactional inventory:** conditional stock updates and order status transitions prevent negative inventory and duplicate receipts; transaction rollback avoids leaving partial sales.
- **Auditable movements:** quantities, reasons, actors and timestamps support traceability.
- **Historical snapshots:** invoice issuer, product names, SKUs, prices and catalog cost at sale time preserve historical data even after settings and prices change.
- **Account security:** passwords use salted bcrypt hashes, a current password is required to change the password, and the server compares a JWT session version to the current account version. Changes to password/activation invalidate older sessions.
- **Operational reporting:** authenticated views calculate current inventory status and selected-period sales/expense totals. The live badge refreshes on navigation, window focus and approximately every 30 seconds; it is not a websocket, email or persisted inbox.
- **Boundaries:** single business, LKR currency and Asia/Colombo dates; no inventory-cost accounting method such as FIFO, tax calculation, payment settlement or full accounting ledger.
