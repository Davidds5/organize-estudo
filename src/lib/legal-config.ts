/**
 * Configuração dos Documentos Legais (LGPD & Termos de Uso)
 * Centraliza controlador, contatos e versão dos termos.
 */
export const LEGAL_CONFIG = {
  controllerName: "David Silva",
  platformName: "OrganizeEstudo",
  contactEmail: process.env.NEXT_PUBLIC_DPO_EMAIL || "privacidade@clovin.dev",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "contato@clovin.dev",
  versionDate: "06 de novembro de 2026",
  versionCode: "2026-11-06",
  jurisdiction: "Brasil",
  retentionBackupDays: 30,
};

