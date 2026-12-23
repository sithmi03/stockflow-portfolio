import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/stockflow/authorization";
import { setEmployeeStatus } from "@/lib/stockflow/auth-actions";
import { Title, Badge, button } from "@/components/stockflow/ui";

async function UsersContent() {
  await requireAdmin();
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, isActive: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <Title>Users</Title>
      <p className="text-sm text-slate-400">Approve employee requests and manage access.</p>
      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/5 text-slate-300"><tr>{["Name", "Email", "Role", "Status", "Action"].map((heading) => <th key={heading} className="px-4 py-3 font-medium">{heading}</th>)}</tr></thead>
          <tbody className="divide-y divide-white/10">
            {users.map((u) => (
              <tr key={u.id} className="text-slate-100 hover:bg-white/5">
                <td className="px-4 py-3">{u.name}</td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">{u.role}</td>
                <td className="px-4 py-3"><Badge value={u.isActive ? "Active" : "Inactive"} /></td>
                <td className="px-4 py-3">
                  {u.role === "EMPLOYEE" ? (
                    <form action={setEmployeeStatus}>
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="action" value={u.isActive ? "deactivate" : "activate"} />
                      <button className={button}>{u.isActive ? "Deactivate" : "Approve / activate"}</button>
                    </form>
                  ) : <span className="text-slate-400">Administrator</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
export default function UsersPage() {
  return <Suspense fallback={<p>Loading users…</p>}><UsersContent /></Suspense>;
}
