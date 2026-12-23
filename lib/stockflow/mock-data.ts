// Temporary mock data. Replace `rows` with Prisma results mapped to the same column order.
export type Module = { title: string; action: string; columns: string[]; rows: string[][] };
const m = (title: string, action: string, columns: string, rows: string[]): Module => ({
  title, action, columns: columns.split("|"), rows: rows.map((r) => r.split("|")),
});

export const modules: Record<string, Module> = {
  products: m("Products", "Add product", "SKU|Name|Category|Price|Status", ["TL-104|Cordless drill 18V|Power tools|Rs 24,500|Active", "HW-221|Hex bolt M8 (box)|Hardware|Rs 1,150|Active", "PT-018|Wall paint 10L|Paint|Rs 9,800|Inactive"]),
  categories: m("Categories", "Add category", "Name|Description|Products|Status", ["Power tools|Drills, saws, grinders|42|Active", "Hardware|Fasteners and fittings|180|Active", "Paint|Paints and primers|36|Active"]),
  inventory: m("Inventory", "Adjust stock", "Product|Warehouse|On hand|Reorder at|Status", ["Cordless drill 18V|Main|34|10|In stock", "Hex bolt M8 (box)|Main|12|40|Low stock", "Wall paint 10L|Annex|0|15|Out of stock"]),
  movements: m("Stock movements", "Record movement", "Date|Product|Type|Quantity|Reference", ["2026-12-22|Cordless drill 18V|Received|+20|PO-0042", "2026-12-22|Hex bolt M8 (box)|Sold|-8|SO-0311", "2026-12-21|Wall paint 10L|Adjusted|-2|ADJ-009"]),
  suppliers: m("Suppliers", "Add supplier", "Name|Contact|Email|Phone|Status", ["Lanka Tools Co|N. Perera|sales@lankatools.example|011 000 0001|Active", "Island Paints|R. Silva|orders@islandpaints.example|011 000 0002|Active"]),
  "purchase-orders": m("Purchase orders", "Create order", "Order|Supplier|Date|Total|Status", ["PO-0043|Island Paints|2026-12-22|Rs 147,000|Pending", "PO-0042|Lanka Tools Co|2026-12-18|Rs 410,000|Received", "PO-0041|Lanka Tools Co|2026-12-10|Rs 86,500|Cancelled"]),
  sales: m("Sales", "New sale", "Invoice|Customer|Date|Total|Status", ["SO-0311|Walk-in customer|2026-12-22|Rs 9,200|Paid", "SO-0310|Metro Builders|2026-12-21|Rs 184,300|Pending", "SO-0309|K. Fernando|2026-12-20|Rs 24,500|Paid"]),
  expenses: m("Expenses", "Add expense", "Date|Category|Description|Amount|Status", ["2026-12-20|Rent|December rent|Rs 120,000|Paid", "2026-12-18|Utilities|Electricity|Rs 28,400|Pending", "2026-12-15|Transport|Delivery fuel|Rs 14,750|Paid"]),
  users: m("Users", "Invite user", "Name|Email|Role|Status", ["Amaya Jayasinghe|amaya@example.com|Admin|Active", "Kasun Bandara|kasun@example.com|Manager|Active", "Dilani Perera|dilani@example.com|Cashier|Inactive"]),
};
export const monthly = [
  { month: "Jul", sales: 820, expenses: 310 }, { month: "Aug", sales: 940, expenses: 335 },
  { month: "Sep", sales: 880, expenses: 300 }, { month: "Oct", sales: 1120, expenses: 390 },
  { month: "Nov", sales: 1260, expenses: 410 }, { month: "Dec", sales: 1390, expenses: 455 },
];
