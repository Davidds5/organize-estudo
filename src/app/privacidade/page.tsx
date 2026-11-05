import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Lock, Database, Trash2, Download } from "lucide-react";

export default function PrivacidadePage() {
  return (
    <div className="min-h-screen bg-canvas text-stone p-4 sm:p-8">
      <div className="max-w-3xl w-full mx-auto">
        {/* Top Link */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-stone/70 hover:text-accent transition-colors py-2 px-3 bg-card border border-stone/15 rounded-xl shadow-tactile-sm"
          >
            <ArrowLeft size={14} />
            Voltar ao OrganizeEstudo
          </Link>
        </div>

        {/* Content Box */}
        <div className="bg-card border border-stone/15 rounded-2xl p-6 sm:p-10 shadow-tactile space-y-8">
          <div className="border-b border-stone/10 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-accent/10 border border-accent/20 rounded-full text-accent text-xs font-bold mb-3">
              <ShieldCheck size={14} />
              LGPD & Transparência
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone">
              Política de Privacidade & Proteção de Dados
            </h1>
            <p className="text-xs sm:text-sm text-stone/70 mt-1">
              Última atualização: 05 de novembro de 2026. Em total conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-stone flex items-center gap-2">
              <Database size={18} className="text-accent" />
              1. Quais dados coletamos e por quê?
            </h2>
            <p className="text-xs sm:text-sm text-stone/80 leading-relaxed">
              O <strong>OrganizeEstudo</strong> coleta estritamente o necessário para você acompanhar seu progresso de estudos:
            </p>
            <ul className="list-disc pl-5 text-xs sm:text-sm text-stone/80 space-y-1.5">
              <li>
                <strong>Identificação:</strong> Nome completo, apelido público (displayName) e endereço de e-mail (usado apenas para login e recuperação).
              </li>
              <li>
                <strong>Credenciais:</strong> Senha criptografada unidirecionalmente com algoritmo <code>bcryptjs</code> (custo 12). Ninguém, nem os administradores, tem acesso à sua senha original.
              </li>
              <li>
                <strong>Registros de Estudo:</strong> Horas dedicadas, datas, tópicos estudados, notas de produtividade (1 a 10) e anotações pessoais do seu diário de estudo.
              </li>
              <li>
                <strong>Preferências:</strong> Fuso horário e meta de dias de estudo (padrão 180 dias).
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-stone flex items-center gap-2">
              <Lock size={18} className="text-accent" />
              2. Como protegemos suas informações?
            </h2>
            <p className="text-xs sm:text-sm text-stone/80 leading-relaxed">
              Adotamos práticas de segurança de ponta para aplicações modernas:
            </p>
            <ul className="list-disc pl-5 text-xs sm:text-sm text-stone/80 space-y-1.5">
              <li>
                <strong>Cookies Seguros:</strong> Tokens de sessão JWT assinados via <code>jose</code>, transmitidos em cookies <code>HttpOnly</code>, <code>Secure</code> e com proteção contra CSRF (<code>SameSite=Lax</code>).
              </li>
              <li>
                <strong>Banco de Dados Isolado:</strong> Conexões seguras com SSL/TLS criptografado diretamente para o servidor PostgreSQL (Neon).
              </li>
              <li>
                <strong>Zero Compartilhamento com Terceiros:</strong> Seus dados de estudo NUNCA são vendidos, transferidos ou usados para fins de marketing ou anúncios.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-stone flex items-center gap-2">
              <Download size={18} className="text-accent" />
              3. Seus Direitos (Exportação de Dados)
            </h2>
            <p className="text-xs sm:text-sm text-stone/80 leading-relaxed">
              Você é o único proprietário dos seus dados. A qualquer momento, dentro da aba <strong>Configurações</strong>, você pode clicar em <strong>&quot;Exportar meus dados em JSON&quot;</strong> para baixar um arquivo completo com todo o seu histórico de registros, tarefas e anotações.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-stone flex items-center gap-2">
              <Trash2 size={18} className="text-red-700" />
              4. Direito de Esquecimento (Exclusão Completa)
            </h2>
            <p className="text-xs sm:text-sm text-stone/80 leading-relaxed">
              Você pode encerrar sua conta e solicitar a exclusão de todos os dados imediatamente. Na tela de Configurações, utilize o botão <strong>&quot;Excluir minha conta e todos os meus dados&quot;</strong>. Ao confirmar, o sistema executa a exclusão definitiva em cascata no banco de dados (removendo usuário, registros de estudo, tarefas e histórico sem possibilidade de recuperação).
            </p>
          </section>

          <div className="pt-4 border-t border-stone/10 text-center">
            <Link href="/" className="btn-tactile inline-flex items-center gap-2 py-2.5 px-6 text-xs font-bold">
              Entendido, voltar aos estudos
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

