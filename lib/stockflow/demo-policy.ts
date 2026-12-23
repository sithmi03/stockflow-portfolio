// The demo is an explicitly enabled guest session, not a database user.
// Require registration to be explicitly closed before offering public access.
export const DEMO_PROVIDER = "stockflow-demo";
export const DEMO_ID = "stockflow-public-demo";
export const demoPrincipal = { name: "Demo visitor", role: "DEMO" as const };

export function demoEnabled(value: string | undefined, registration: string | undefined): boolean {
  return value === "true" && registration === "false";
}

export function isDemoEnabled(): boolean {
  return demoEnabled(process.env.STOCKFLOW_ENABLE_DEMO, process.env.STOCKFLOW_ALLOW_REGISTRATION);
}

export const demoModules = ["dashboard", "notifications", "products", "categories", "inventory", "analytics", "reports"] as const;
export function isDemoModule(module: string): boolean {
  return demoModules.some((allowed) => allowed === module);
}
