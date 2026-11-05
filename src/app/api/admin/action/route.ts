import { NextResponse } from "next/server";
import { getSession, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Página não encontrada" }, { status: 404 });
    }

    // Validação de Admin no banco
    const currentAdmin = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, email: true, role: true, status: true },
    });

    if (!currentAdmin || currentAdmin.role !== "ADMIN" || currentAdmin.status === "SUSPENDED") {
      return NextResponse.json({ error: "Página não encontrada" }, { status: 404 });
    }

    const body = await request.json();
    const { action, targetUserId, details, reportId } = body;

    const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";

    // Moderação de Relatórios/Denúncias
    if (action === "DISMISS_REPORT" || action === "RESOLVE_REPORT") {
      if (!reportId) {
        return NextResponse.json({ error: "ID da denúncia é obrigatório" }, { status: 400 });
      }

      const updatedReport = await prisma.rankingReport.update({
        where: { id: reportId },
        data: {
          status: action === "RESOLVE_REPORT" ? "RESOLVED" : "DISMISSED",
          resolvedAt: new Date(),
        },
      });

      await prisma.adminLog.create({
        data: {
          adminId: currentAdmin.id,
          adminEmail: currentAdmin.email,
          action,
          targetId: updatedReport.reportedId,
          details: `Denúncia ${reportId} marcada como ${updatedReport.status}`,
          ipAddress,
        },
      });

      return NextResponse.json({ ok: true, report: updatedReport });
    }

    if (!targetUserId) {
      return NextResponse.json({ error: "ID do usuário alvo é obrigatório" }, { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, email: true, name: true, role: true, status: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "Usuário alvo não encontrado" }, { status: 404 });
    }

    // Regras de Segurança:
    // 1. Admin não pode se excluir nem se suspender
    if ((action === "DELETE_USER" || action === "SUSPEND_USER") && targetUser.id === currentAdmin.id) {
      return NextResponse.json(
        { error: "Você não pode executar esta ação na sua própria conta de administrador." },
        { status: 400 }
      );
    }

    // 2. Não pode rebaixar o último admin
    if (action === "DEMOTE_ADMIN") {
      if (targetUser.id === currentAdmin.id) {
        return NextResponse.json(
          { error: "Você não pode rebaixar a si mesmo." },
          { status: 400 }
        );
      }
      const totalAdmins = await prisma.user.count({ where: { role: "ADMIN" } });
      if (totalAdmins <= 1) {
        return NextResponse.json(
          { error: "Ação bloqueada: o sistema precisa ter pelo menos um administrador ativo." },
          { status: 400 }
        );
      }
    }

    const responsePayload: Record<string, any> = { ok: true };

    switch (action) {
      case "PROMOTE_ADMIN": {
        await prisma.user.update({
          where: { id: targetUser.id },
          data: { role: "ADMIN" },
        });
        break;
      }

      case "DEMOTE_ADMIN": {
        await prisma.user.update({
          where: { id: targetUser.id },
          data: { role: "USER" },
        });
        break;
      }

      case "SUSPEND_USER": {
        await prisma.user.update({
          where: { id: targetUser.id },
          data: { status: "SUSPENDED", showInRanking: false },
        });
        break;
      }

      case "REACTIVATE_USER": {
        await prisma.user.update({
          where: { id: targetUser.id },
          data: { status: "ACTIVE" },
        });
        break;
      }

      case "REMOVE_FROM_RANKING": {
        await prisma.user.update({
          where: { id: targetUser.id },
          data: { showInRanking: false },
        });
        break;
      }

      case "RESET_PASSWORD": {
        // Gera senha temporária de 10 caracteres segura
        const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789!@#$%";
        let tempPassword = "";
        for (let i = 0; i < 10; i++) {
          tempPassword += chars.charAt(Math.floor(Math.random() * chars.length));
        }

        const newHash = await hashPassword(tempPassword);
        await prisma.user.update({
          where: { id: targetUser.id },
          data: { passwordHash: newHash },
        });

        responsePayload.tempPassword = tempPassword;
        break;
      }

      case "DELETE_USER": {
        // Exclusão em cascata é automática pelas relações onDelete: Cascade no Prisma
        await prisma.user.delete({
          where: { id: targetUser.id },
        });
        break;
      }

      default:
        return NextResponse.json({ error: "Ação desconhecida" }, { status: 400 });
    }

    // Registrar no Log de Auditoria
    await prisma.adminLog.create({
      data: {
        adminId: currentAdmin.id,
        adminEmail: currentAdmin.email,
        action,
        targetId: targetUser.id,
        targetEmail: targetUser.email,
        details: details || `Ação ${action} realizada sobre ${targetUser.name} (${targetUser.email})`,
        ipAddress,
      },
    });

    return NextResponse.json(responsePayload);
  } catch (err: unknown) {
    console.error("Erro na ação administrativa:", err);
    return NextResponse.json(
      { error: "Erro interno ao processar ação administrativa" },
      { status: 500 }
    );
  }
}
