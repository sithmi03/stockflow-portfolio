import { Suspense, type ReactNode } from "react";
import Shell from "@/components/stockflow/shell";
import { requireViewer } from "@/lib/stockflow/authorization";

async function ProtectedShell({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireViewer();

  return (
    <Shell user={{ name: user.name, role: user.role }}>
      {children}
    </Shell>
  );
}

export default function Layout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<p>Loading StockFlow...</p>}>
      <ProtectedShell>{children}</ProtectedShell>
    </Suspense>
  );
}