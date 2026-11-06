import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  UserCheck,
  Trophy,
  ShieldAlert,
  Ban,
  Mail,
  ExternalLink,
  BookOpen,
} from "lucide-react";
import { LEGAL_CONFIG } from "@/lib/legal-config";

export const metadata = {
  title: "Termos de Uso • OrganizeEstudo",
  description: "Regras de utilização, direitos e responsabilidades no OrganizeEstudo.",
};

export default function TermosPage() {
  return (
    <div className="min-h-screen bg-[#F6F4F0] text-[#24211E] p-4 sm:p-8">
      <div className="max-w-4xl w-full mx-auto space-y-6">
        {/* Navegação de Topo */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="btn-secondary-tactile inline-flex items-center gap-2 text-xs font-bold py-2 px-3.5 rounded-xl cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Voltar ao OrganizeEstudo</span>
          </Link>

          <Link
            href="/privacidade"
            className="text-xs font-bold text-[#A25E35] hover:underline flex items-center gap-1"
          >
            <span>Ver Política de Privacidade</span>
            <ExternalLink size={12} />
          </Link>
        </div>

        {/* Card Principal dos Termos */}
        <article className="bg-[#FFFFFF] border border-[#E6E2DC] rounded-3xl p-6 sm:p-10 shadow-sm space-y-8">
          {/* Cabeçalho */}
          <header className="border-b border-[#E6E2DC] pb-6 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#A25E35]/10 border border-[#A25E35]/20 rounded-full text-[#A25E35] text-xs font-bold">
              <FileText size={14} />
              Termos de Uso
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-[#24211E] tracking-tight">
              Termos e Condições de Uso
            </h1>

            <p className="text-xs sm:text-sm text-[#24211E]/75 leading-relaxed">
              Bem-vindo ao <strong>{LEGAL_CONFIG.platformName}</strong>. Estes termos regem a utilização da
              nossa plataforma de organização e acompanhamento de estudos para desenvolvedores. Ao criar uma
              conta ou navegar no app, você concorda com as condições descritas abaixo.
            </p>

            <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#24211E]/60 pt-1 font-medium">
              <span>Versão em vigor: {LEGAL_CONFIG.versionDate}</span>
              <span>•</span>
              <span>Controlador: {LEGAL_CONFIG.controllerName}</span>
            </div>
          </header>

          {/* 1. OBJETIVO DA PLATAFORMA */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <BookOpen size={18} className="text-[#A25E35]" />
              1. Finalidade do OrganizeEstudo
            </h2>
            <p className="text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              O {LEGAL_CONFIG.platformName} é uma ferramenta web de apoio educacional e gerenciamento de rotina de
              estudos técnicos. Seu propósito é ajudar estudantes e programadores a estruturarem metas, cronogramas
              em módulos, cronômetros de foco (Pomodoro) e registros diários de produtividade rumo a metas de
              carreira.
            </p>
          </section>

          {/* 2. CONTA, ACESSO E RESPONSABILIDADES */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <UserCheck size={18} className="text-[#A25E35]" />
              2. Cadastro, conta e responsabilidades do usuário
            </h2>
            <div className="space-y-2 text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              <p>
                Para usufruir da sincronização de dados entre dispositivos, o usuário deve criar uma conta individual:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Veracidade das informações:</strong> Você se compromete a fornecer dados verdadeiros no
                  cadastro, especialmente um e-mail válido para autenticação e eventual recuperação de senha.
                </li>
                <li>
                  <strong>Sigilo da senha:</strong> Sua conta é pessoal e intransferível. A guarda e o sigilo de suas
                  credenciais de acesso são de sua inteira responsabilidade. Recomendamos o uso de senhas fortes com no
                  mínimo 8 caracteres.
                </li>
                <li>
                  <strong>Notificação de uso indevido:</strong> Caso perceba qualquer atividade suspeita ou acesso não
                  autorizado à sua conta, você deve alterar sua senha imediatamente e nos comunicar pelo canal de
                  suporte.
                </li>
              </ul>
            </div>
          </section>

          {/* 3. CONTEÚDO, CONDUTA E RANKING DA COMUNIDADE */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <Trophy size={18} className="text-[#A25E35]" />
              3. Regras de conduta, conteúdo e ranking comunitário
            </h2>
            <div className="space-y-2 text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              <p>
                O ranking comunitário e as áreas de interação foram concebidos para motivar a turma através da
                constância e do esforço real de aprendizado:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Respeito no apelido público:</strong> É terminantemente proibido utilizar apelidos públicos
                  (displayName) ou descrições de metas que contenham termos ofensivos, discriminatórios, racistas, de
                  incitação ao ódio, apologia ao crime ou marcas registradas de terceiros sem autorização.
                </li>
                <li>
                  <strong>Integridade dos registros:</strong> O ranking baseia-se na confiança mútua e na constância
                  genuína. É vedado fraudar intencionalmente números de horas por meio de robôs, scripts automatizados
                  ou registros fictícios com o objetivo de burlar a classificação.
                </li>
                <li>
                  <strong>Poder de moderação:</strong> A administração do OrganizeEstudo reserva-se o direito de
                  remover do ranking comunitário ou alterar administrativamente apelidos que violem estas diretrizes de
                  convivência, sem prejuízo de advertência ao usuário.
                </li>
              </ul>
            </div>
          </section>

          {/* 4. PROPRIEDADE INTELECTUAL */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <FileText size={18} className="text-[#A25E35]" />
              4. Propriedade intelectual e titularidade
            </h2>
            <div className="space-y-2 text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              <p>
                A estrutura do software, layouts visuais, paleta de cores (Clovin Tátil), marcas, código-fonte e
                documentação do OrganizeEstudo pertencem a {LEGAL_CONFIG.controllerName} e estão protegidos pelas leis
                brasileiras de direitos autorais e propriedade de software.
              </p>
              <p>
                <strong>Seus dados continuam seus:</strong> As anotações pessoais de estudo, registros do diário e metas
                criadas por você são de sua exclusiva titularidade. Concedemos a você uma licença de uso limitada,
                revogável e não exclusiva para utilizar o aplicativo em seus estudos.
              </p>
            </div>
          </section>

          {/* 5. LIMITES DE RESPONSABILIDADE */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <ShieldAlert size={18} className="text-[#A25E35]" />
              5. Limite de responsabilidade e natureza do serviço
            </h2>
            <div className="space-y-2 text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              <p>
                A plataforma é disponibilizada no estado em que se encontra (&quot;as is&quot;), buscando constante
                estabilidade e evolução técnica. No entanto:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Sem promessas de contratação ou aprovação:</strong> O OrganizeEstudo é um instrumento de
                  organização. Não garantimos contratações no mercado de trabalho, aprovação em processos seletivos ou
                  resultados acadêmicos específicos, os quais dependem do estudo individual, mérito e conjuntura de
                  mercado.
                </li>
                <li>
                  <strong>Disponibilidade e infraestrutura:</strong> Embora mantenhamos monitoramento ativo, o serviço
                  pode sofrer interrupções momentâneas para manutenção, atualizações de versão ou falhas técnicas em
                  provedores de nuvem que fujam ao nosso controle imediato.
                </li>
                <li>
                  <strong>Responsabilidade por backups locais:</strong> Recomendamos que os usuários utilizem
                  periodicamente a função de <em>Exportar Meus Dados em JSON</em> em Ajustes para manter cópias
                  pessoais de seus registros históricos.
                </li>
              </ul>
            </div>
          </section>

          {/* 6. SUSPENSÃO E ENCERRAMENTO */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <Ban size={18} className="text-[#A25E35]" />
              6. Suspensão e encerramento de contas
            </h2>
            <div className="space-y-2 text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              <p>
                O encerramento do uso pode ocorrer das seguintes formas:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Por iniciativa do usuário:</strong> Você pode excluir sua conta e todos os seus dados a
                  qualquer momento através da opção disponível na aba Ajustes do app, com efeito imediato e
                  definitivo.
                </li>
                <li>
                  <strong>Por iniciativa da plataforma:</strong> Reservamo-nos o direito de suspender ou desativar o
                  acesso de contas que cometam abusos deliberados, tentativas de invasão, sobrecarga intencional de
                  servidores (DDoS), engenharia reversa ilícita ou descumprimento reiterado destes Termos.
                </li>
              </ul>
            </div>
          </section>

          {/* 7. LEGISLAÇÃO APLICÁVEL E FORO */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <FileText size={18} className="text-[#A25E35]" />
              7. Legislação aplicável e foro
            </h2>
            <p className="text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              Estes Termos de Uso são regidos e interpretados de acordo com a legislação da República Federativa do
              Brasil, incluindo o Marco Civil da Internet (Lei nº 12.965/2014) e a Lei Geral de Proteção de Dados (Lei
              nº 13.709/2018). Em caso de disputas legais decorrentes do uso da plataforma, fica eleito o foro da
              comarca de domicílio do usuário para dirimir eventuais controvérsias.
            </p>
          </section>

          {/* 8. CONTATO E SUPORTE */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <Mail size={18} className="text-[#A25E35]" />
              8. Canal de dúvidas e contato
            </h2>
            <p className="text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              Para esclarecer dúvidas sobre estes Termos de Uso ou enviar sugestões para a evolução da plataforma,
              entre em contato conosco:
            </p>
            <div className="bg-[#F6F4F0] border border-[#E6E2DC] rounded-2xl p-3.5 flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-mono font-bold text-[#24211E]">
                {LEGAL_CONFIG.supportEmail}
              </span>
              <a
                href={`mailto:${LEGAL_CONFIG.supportEmail}?subject=D%C3%BAvida%20sobre%20os%20Termos%20de%20Uso`}
                className="btn-secondary-tactile text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer"
              >
                Falar com Suporte
              </a>
            </div>
          </section>

          {/* Rodapé Interno */}
          <footer className="pt-6 border-t border-[#E6E2DC] flex flex-wrap items-center justify-between gap-3 text-xs text-[#24211E]/70">
            <Link
              href="/"
              className="btn-tactile px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={14} />
              Voltar ao Meu Estudo
            </Link>

            <Link href="/privacidade" className="font-bold text-[#A25E35] hover:underline">
              Ler Política de Privacidade →
            </Link>
          </footer>
        </article>
      </div>
    </div>
  );
}

