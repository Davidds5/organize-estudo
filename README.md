# 🎯 OrganizeEstudo (Jornada 180 Dias)

Web App oficial do David (Clovin DEV) para acompanhamento, registro e planejamento da meta dos **180 Dias de Estudo Efetivo** rumo ao Fullstack / SaaS Pro.

---

## 🎨 Design System Clovin Tátil (`/front_padrao`)
- **Paleta Terrosa Mineral:** Linho `#F7F3EE`, Branco Puro `#FFFFFF`, Café Escuro `#1F140E`, Terracota `#C85A17`.
- **Física & Relevo Tátil:** Botões `.btn-tactile` e `.btn-secondary-tactile` com deslocamento físico e sombras offset profundas.
- **Mobile First & PWA:** Barra de navegação inferior fixa para controle com uma mão e suporte a PWA (Adicionar à Tela de Início).

---

## 🚀 Como Executar

### 1. No Computador:
```bash
npm install
npm run dev
```
Acesse em: `http://localhost:3000`

### 2. Abrir no Celular (Mesma Rede Wi-Fi):
```bash
npx next dev -H 0.0.0.0 -p 3000
```
No navegador do celular, digite o IP da sua máquina (ex: `http://192.168.1.15:3000`).

### 3. Deploy Gratuito na Vercel (Para Acessar de Qualquer Lugar):
1. Suba o repositório no seu GitHub.
2. Acesse a [Vercel](https://vercel.com) e importe o repositório `OrganizeEstudo`.
3. Pronto! O app estará no ar com link HTTPS (ex: `https://organize-estudo.vercel.app`) para você abrir no Safari/Chrome do celular e tocar em **"Adicionar à Tela de Início"**.

---

## 📊 Funcionalidades
- **Placar dos 180 Dias:** Dias cumpridos (seed inicial: 26/180), dias restantes, % e barra visual.
- **Meta Diária de Horas:** Alternador inteligente *Trabalho (1h30–2h)* vs *Folga (3h–5h)* com medição em tempo real.
- **Timer Pomodoro em Blocos de 30m:** Metodologia 4 passos (Vídeo 10m ➔ Fundamento 5m ➔ Código 10m ➔ Desafio 5m) com cálculo por timestamp imune ao bloqueio de tela.
- **Trilha dos 6 Meses:** Módulos M1 a M6 com checkboxes interativos (Concluído, Em Andamento, Pendente) e adição de aulas customizadas.
- **Histórico & Diário:** Lista de sessões estudadas com notas, estrelas e resumo de foco rápido.
- **Backup Local:** Exportar e Importar JSON para nunca perder seus dados e sincronizar entre dispositivos.

