import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShieldCheck,
  UserCheck,
  Database,
  Trophy,
  Server,
  Cookie,
  KeyRound,
  Trash2,
  Scale,
  Lock,
  Users,
  Clock,
  ExternalLink,
  Mail,
} from "lucide-react";
import { LEGAL_CONFIG } from "@/lib/legal-config";

export const metadata = {
  title: "Política de Privacidade • OrganizeEstudo",
  description:
    "Transparência sobre o tratamento de dados pessoais no OrganizeEstudo, em conformidade com a LGPD.",
};

export default function PrivacidadePage() {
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
            href="/termos"
            className="text-xs font-bold text-[#C85A17] hover:underline flex items-center gap-1"
          >
            <span>Ver Termos de Uso</span>
            <ExternalLink size={12} />
          </Link>
        </div>

        {/* Card Principal da Política */}
        <article className="bg-[#FFFFFF] border border-[#E6E2DC] rounded-3xl p-6 sm:p-10 shadow-sm space-y-8">
          {/* Cabeçalho */}
          <header className="border-b border-[#E6E2DC] pb-6 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#C85A17]/10 border border-[#C85A17]/20 rounded-full text-[#C85A17] text-xs font-bold">
              <ShieldCheck size={14} />
              Transparência & LGPD
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-[#24211E] tracking-tight">
              Política de Privacidade & Proteção de Dados
            </h1>

            <p className="text-xs sm:text-sm text-[#24211E]/75 leading-relaxed">
              Esta política explica de forma clara como tratamos os seus dados pessoais na plataforma{" "}
              <strong>{LEGAL_CONFIG.platformName}</strong>, quais são os seus direitos e como você pode
              exercê-los a qualquer momento, em conformidade com a Lei Geral de Proteção de Dados
              Pessoais (Lei nº 13.709/2018 — LGPD).
            </p>

            <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#24211E]/60 pt-1 font-medium">
              <span>Versão atual: {LEGAL_CONFIG.versionDate}</span>
              <span>•</span>
              <span>Código: {LEGAL_CONFIG.versionCode}</span>
            </div>
          </header>

          {/* 1. QUEM SOMOS */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <UserCheck size={18} className="text-[#C85A17]" />
              1. Quem somos e quem é o Controlador
            </h2>
            <p className="text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              O controlador dos dados pessoais tratados no {LEGAL_CONFIG.platformName} é{" "}
              <strong>{LEGAL_CONFIG.controllerName}</strong>. Para qualquer dúvida, solicitação ou
              exercício de direitos relacionados aos seus dados, disponibilizamos um canal direto de
              atendimento pelo e-mail:
            </p>
            <div className="bg-[#F6F4F0] border border-[#E6E2DC] rounded-2xl p-3.5 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Mail size={16} className="text-[#C85A17]" />
                <span className="text-xs font-mono font-bold text-[#24211E]">
                  {LEGAL_CONFIG.contactEmail}
                </span>
              </div>
              <a
                href={`mailto:${LEGAL_CONFIG.contactEmail}?subject=LGPD%20-%20Solicita%C3%A7%C3%A3o%20de%20Privacidade`}
                className="btn-secondary-tactile text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer"
              >
                Enviar Mensagem
              </a>
            </div>
          </section>

          {/* 2. DADOS COLETADOS, FINALIDADE E BASE LEGAL */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <Database size={18} className="text-[#C85A17]" />
              2. Dados coletados, finalidades e bases legais
            </h2>
            <p className="text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              Coletamos estritamente os dados necessários para o funcionamento e a organização da sua
              jornada de estudos:
            </p>

            <div className="overflow-x-auto border border-[#E6E2DC] rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F6F4F0] border-b border-[#E6E2DC] text-[#24211E]">
                  <tr>
                    <th className="p-3 font-bold">Categoria de Dado</th>
                    <th className="p-3 font-bold">Exemplos</th>
                    <th className="p-3 font-bold">Finalidade Principal</th>
                    <th className="p-3 font-bold">Base Legal (LGPD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E2DC] text-[#24211E]/85">
                  <tr className="hover:bg-[#F6F4F0]/40 transition-colors">
                    <td className="p-3 font-semibold">Conta e Acesso</td>
                    <td className="p-3">Nome, apelido público, e-mail e senha com hash.</td>
                    <td className="p-3">Identificação na plataforma, login seguro e recuperação de conta.</td>
                    <td className="p-3">Execução de contrato / serviço (Art. 7º, V)</td>
                  </tr>
                  <tr className="hover:bg-[#F6F4F0]/40 transition-colors">
                    <td className="p-3 font-semibold">Registros de Estudo</td>
                    <td className="p-3">Datas, horas dedicadas, matérias/tópicos, notas e avaliação de produtividade.</td>
                    <td className="p-3">Contabilizar progresso na trilha, gerar gráficos e histórico pessoal.</td>
                    <td className="p-3">Execução de contrato / serviço (Art. 7º, V)</td>
                  </tr>
                  <tr className="hover:bg-[#F6F4F0]/40 transition-colors">
                    <td className="p-3 font-semibold">Preferências e Metas</td>
                    <td className="p-3">Fuso horário, metas diárias (trabalho/folga), tempo do Pomodoro e dias base.</td>
                    <td className="p-3">Personalizar os cálculos de hoje/semana e o ritmo de estudos.</td>
                    <td className="p-3">Execução de contrato / serviço (Art. 7º, V)</td>
                  </tr>
                  <tr className="hover:bg-[#F6F4F0]/40 transition-colors">
                    <td className="p-3 font-semibold">Ranking da Comunidade</td>
                    <td className="p-3">Apelido público, horas na semana, total acumulado e sequência de dias.</td>
                    <td className="p-3">Incentivo mútuo entre alunos que optarem por participar publicamente.</td>
                    <td className="p-3">Consentimento explícito (Art. 7º, I) — <em>Opt-in</em></td>
                  </tr>
                  <tr className="hover:bg-[#F6F4F0]/40 transition-colors">
                    <td className="p-3 font-semibold">Dados Técnicos de Navegação</td>
                    <td className="p-3">Cookie de sessão necessário e endereço IP transitório em logs de segurança.</td>
                    <td className="p-3">Manter a sessão conectada e prevenir ataques automatizados ou acessos abusivos.</td>
                    <td className="p-3">Legítimo interesse e segurança (Art. 7º, IX)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* 3. RANKING PÚBLICO */}
          <section id="ranking" className="space-y-3 scroll-mt-20">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <Trophy size={18} className="text-[#C85A17]" />
              3. Ranking público da comunidade & Página Pública (/ranking)
            </h2>
            <div className="space-y-2 text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              <p>
                A participação no ranking comunitário (incluindo a página pública em <code>/ranking</code>) é <strong>estritamente voluntária (opt-in)</strong>. Por padrão,
                toda nova conta tem essa opção desativada, sendo perguntado no cadastro se você deseja participar.
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  <strong>O que fica visível publicamente:</strong> Apenas o seu apelido público
                  (displayName), total de horas estudadas na semana, horas totais e dias seguidos de estudo (streak).
                </li>
                <li>
                  <strong>O que NUNCA é visível no ranking:</strong> Seu endereço de e-mail, notas pessoais do
                  diário, títulos de matérias privadas, IDs internos do banco de dados ou horários exatos de estudo.
                </li>
                <li>
                  <strong>Regras do Ranking Justo & Anti-Fraude:</strong> Para garantir uma disputa saudável e transparente entre os alunos, apenas blocos de estudo cronometrados pelo Pomodoro têm pontuação integral; horas adicionadas por lançamento manual possuem teto de 2.0h/dia no ranking (sem alterar seu histórico pessoal) e há um teto diário global de 12.0h.
                </li>
                <li>
                  <strong>Links de Convite com Origem (?ref=):</strong> Links compartilhados podem conter parâmetros de referência agregada (como <code>?ref=ranking</code> ou <code>?ref=share</code>) usados exclusivamente para contabilizar canais de entrada de novos alunos, sem qualquer rastreamento cruzado ou identificação pessoal de terceiros.
                </li>
                <li>
                  <strong>Como sair a qualquer momento:</strong> Em <em>Ajustes &gt; Minha Conta</em>, basta
                  desmarcar a opção &quot;Participar do Ranking Público&quot;. Seus dados deixarão de aparecer de
                  imediato no ranking e na página pública.
                </li>
              </ul>
            </div>
          </section>

          {/* 4. COM QUEM OS DADOS SÃO TRATADOS (OPERADORES) */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <Server size={18} className="text-[#C85A17]" />
              4. Com quem os dados são tratados (Operadores)
            </h2>
            <div className="space-y-2 text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              <p>
                Para disponibilizar o {LEGAL_CONFIG.platformName} na nuvem, contratamos fornecedores de infraestrutura
                de tecnologia que atuam na condição de <strong>operadores de dados</strong>:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Vercel Inc.:</strong> Hospedagem da aplicação web, entrega de conteúdo (CDN) e execução de
                  rotas de servidor.
                </li>
                <li>
                  <strong>Neon Inc.:</strong> Serviço de banco de dados relacional gerenciado (PostgreSQL), onde as
                  tabelas de usuários, tarefas e estudos ficam salvas de forma persistente.
                </li>
              </ul>
              <p className="bg-[#F6F4F0] p-3 rounded-xl border border-[#E6E2DC] text-xs">
                <strong>Transferência Internacional:</strong> Os servidores desses operadores estão localizados nos Estados
                Unidos e/ou União Europeia, amparados por padrões contratuais internacionais de segurança e
                privacidade compatíveis com os requisitos da LGPD.
              </p>
              <p className="font-semibold text-[#24211E]">
                Nós NÃO vendemos, não alugamos e não compartilhamos seus dados pessoais com corretores de dados, redes
                de publicidade ou parceiros comerciais para fins de anúncios ou marketing.
              </p>
            </div>
          </section>

          {/* 5. COOKIES E ARMAZENAMENTO LOCAL */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <Cookie size={18} className="text-[#C85A17]" />
              5. Cookies e armazenamento local
            </h2>
            <div className="space-y-2 text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              <p>
                Utilizamos tecnologias de armazenamento local estritamente necessárias para a operação da plataforma:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  <strong>Cookie essencial de autenticação:</strong> Nomeado como <code>auth-token</code>, tem a
                  finalidade exclusiva de manter sua sessão autenticada. É configurado com os atributos de proteção{" "}
                  <code>HttpOnly</code> (não acessível por scripts JavaScript no navegador), <code>Secure</code> (apenas
                  via conexão criptografada HTTPS) e <code>SameSite=Lax</code> (proteção contra CSRF).
                </li>
                <li>
                  <strong>Armazenamento Local (localStorage / Cache PWA):</strong> Usado no navegador do usuário
                  para guardar preferências visuais, rascunhos temporários de estudos e suporte a funcionamento offline
                  leve.
                </li>
              </ul>
              <p className="text-xs text-[#24211E]/70">
                Não utilizamos cookies de terceiros para rastreamento entre sites (cross-site tracking) nem cookies de
                redirecionamento de anúncios.
              </p>
            </div>
          </section>

          {/* 6. ACESSO DE ADMINISTRADORES */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <KeyRound size={18} className="text-[#C85A17]" />
              6. Acesso e auditoria de administradores
            </h2>
            <p className="text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              O acesso de administradores da plataforma é restrito ao estritamente necessário para prestar suporte
              técnico, garantir a estabilidade do serviço e moderar condutas no ranking público.
            </p>
            <ul className="list-disc pl-5 text-xs sm:text-sm text-[#24211E]/80 space-y-1">
              <li>Administradores <strong>nunca têm acesso à sua senha</strong> em texto puro.</li>
              <li>Ações administrativas no sistema são registradas em trilhas de auditoria para fins de segurança e integridade.</li>
            </ul>
          </section>

          {/* 7. RETENÇÃO E EXCLUSÃO */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <Trash2 size={18} className="text-[#C85A17]" />
              7. Retenção e exclusão de dados
            </h2>
            <div className="space-y-2 text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              <p>
                Seus dados são mantidos enquanto você mantiver uma conta ativa no OrganizeEstudo.
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  <strong>Exclusão Imediata pelo Usuário:</strong> Você pode excluir sua conta a qualquer momento na aba{" "}
                  <em>Ajustes &gt; Zona de Perigo</em>. Ao confirmar sua senha e digitar a palavra de segurança, a conta e
                  todas as suas tabelas vinculadas (registros de estudo, tarefas, subtarefas e módulos) são excluídas de
                  imediato do banco de dados ativo através de exclusão em cascata.
                </li>
                <li>
                  <strong>Cópias de Segurança (Backups):</strong> Por razões de contingência e recuperação contra desastres,
                  provedores de infraestrutura podem manter backups automatizados da base por até{" "}
                  <strong>{LEGAL_CONFIG.retentionBackupDays} dias</strong>, período após o qual são sobrescritos
                  ciclicamente de forma automatizada.
                </li>
                <li>
                  <strong>Exceções Legais:</strong> Podemos reter informações mínimas estritamente quando exigido por lei
                  (ex: guarda de registros de acesso a aplicações pelo prazo de 6 meses, prevista no Art. 15 do Marco Civil da
                  Internet — Lei nº 12.965/2014) ou para o cumprimento de determinação judicial.
                </li>
              </ul>
            </div>
          </section>

          {/* 8. SEUS DIREITOS (ART. 18 LGPD) */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <Scale size={18} className="text-[#C85A17]" />
              8. Seus direitos como titular (Art. 18 da LGPD)
            </h2>
            <p className="text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              Você possui direitos fundamentais garantidos pela LGPD, que podem ser exercidos diretamente no sistema ou
              por e-mail:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
              <div className="bg-[#F6F4F0] p-3 rounded-xl border border-[#E6E2DC] space-y-1">
                <span className="font-bold text-[#24211E] block">Portabilidade & Cópia de Dados</span>
                <p className="text-[#24211E]/75">
                  Baixe todo o seu histórico em formato aberto (JSON) clicando no botão <strong>&quot;Exportar Meus Dados&quot;</strong> em Ajustes.
                </p>
              </div>
              <div className="bg-[#F6F4F0] p-3 rounded-xl border border-[#E6E2DC] space-y-1">
                <span className="font-bold text-[#24211E] block">Eliminação e Cancelamento</span>
                <p className="text-[#24211E]/75">
                  Apague permanentemente sua conta com um clique através do botão <strong>&quot;Excluir Minha Conta Definitivamente&quot;</strong>.
                </p>
              </div>
              <div className="bg-[#F6F4F0] p-3 rounded-xl border border-[#E6E2DC] space-y-1">
                <span className="font-bold text-[#24211E] block">Revogação de Consentimento</span>
                <p className="text-[#24211E]/75">
                  Entre ou saia do ranking público da comunidade a qualquer momento desmarcando a opção no perfil.
                </p>
              </div>
              <div className="bg-[#F6F4F0] p-3 rounded-xl border border-[#E6E2DC] space-y-1">
                <span className="font-bold text-[#24211E] block">Acesso, Correção e ANPD</span>
                <p className="text-[#24211E]/75">
                  Atualize seu apelido e fuso horário no app ou envie um e-mail para{" "}
                  <strong>{LEGAL_CONFIG.contactEmail}</strong> para dúvidas ou peticionamento perante a ANPD.
                </p>
              </div>
            </div>
          </section>

          {/* 9. MEDIDAS DE SEGURANÇA */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <Lock size={18} className="text-[#C85A17]" />
              9. Medidas de segurança e resposta a incidentes
            </h2>
            <div className="space-y-2 text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              <p>
                Adotamos medidas técnicas e organizacionais proporcionais para proteger suas informações:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Senhas armazenadas com funções criptográficas de mão única que impedem a leitura reversa.</li>
                <li>Comunicação exclusivamente sob protocolos criptografados (HTTPS com certificados TLS).</li>
                <li>Limites de tentativas (rate-limiting) para prevenir ataques de força bruta contra senhas e rotas sensíveis.</li>
                <li>Cookies de sessão protegidos contra roubo por script malicioso.</li>
              </ul>
              <p className="text-xs text-[#24211E]/70 pt-1">
                Na remota hipótese de ocorrência de incidente de segurança relevante que possa acarretar risco ou dano
                significativo aos seus direitos, os usuários afetados e a Autoridade Nacional de Proteção de Dados (ANPD)
                serão devidamente comunicados com orientações preventivas.
              </p>
            </div>
          </section>

          {/* 10. MENORES DE IDADE */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <Users size={18} className="text-[#C85A17]" />
              10. Uso por menores de idade
            </h2>
            <p className="text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              O {LEGAL_CONFIG.platformName} é destinado para uso por pessoas a partir de <strong>18 anos de idade</strong> ou
              por adolescentes com idade entre 16 e 17 anos com a assistência ou consentimento prévio de seus pais ou
              responsáveis legais. Se tomarmos conhecimento de qualquer cadastro de menor de idade realizado sem a devida
              anuência legal, tomaremos providências para a remoção da conta.
            </p>
          </section>

          {/* 11. ALTERAÇÕES NESTA POLÍTICA */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[#24211E] flex items-center gap-2">
              <Clock size={18} className="text-[#C85A17]" />
              11. Atualizações e histórico de versões
            </h2>
            <p className="text-xs sm:text-sm text-[#24211E]/80 leading-relaxed">
              Esta política poderá ser atualizada periodicamente para refletir evoluções da plataforma ou novos requisitos
              legais. Sempre que houver alterações substantivas nas finalidades de tratamento ou nos seus direitos,
              disponibilizaremos um aviso visível no próximo acesso à plataforma para ciência.
            </p>
            <div className="text-[11px] text-[#24211E]/60 pt-2 border-t border-[#E6E2DC]">
              <span>Data de vigência desta versão: {LEGAL_CONFIG.versionDate}</span>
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

            <Link href="/termos" className="font-bold text-[#C85A17] hover:underline">
              Ler Termos de Uso →
            </Link>
          </footer>
        </article>
      </div>
    </div>
  );
}
