import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminDashboardClient } from "./AdminDashboardClient";

export const metadata = {
  title: "Painel Master • OrganizeEstudo",
  description: "Administração e moderação da plataforma",
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSession();

  // Se não estiver logado, 404 imediato (não revela que a rota existe)
  if (!session) {
    notFound();
  }

  // Validação direta no banco da flag de role e status
  const dbUser = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, role: true, status: true },
  });

  if (!dbUser || dbUser.role !== "ADMIN" || dbUser.status === "SUSPENDED") {
    notFound();
  }

  return <AdminDashboardClient currentAdminEmail={dbUser.email} />;
}

