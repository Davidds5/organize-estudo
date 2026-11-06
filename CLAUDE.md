<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# REGRA ABSOLUTA: NUNCA ALTERAR O QUE O USUÁRIO MEXEU

O usuário (David Silva) vai preencher o OrganizeEstudo com os estudos reais dele (módulos, aulas, subtarefas, registros, notas, horas, configurações) e também pode editar arquivos do projeto à mão. **Nada disso pode ser alterado, apagado, sobrescrito, reordenado, renomeado ou "corrigido" sem pedido explícito dele naquela mesma conversa.**

---

## 🗄️ 1. Dados do Usuário (Banco de Dados Postgres / Neon)

1. **PROIBIÇÃO DE COMANDOS DESTRUTIVOS:**
   - **NUNCA** rodar seed, reset, `prisma migrate reset`, `prisma db push --force-reset`, `truncate`, `deleteMany` ou o script `reset-dev-data` em banco com dados reais.
2. **MIGRATIONS ESTREITAMENTE ADITIVAS E COMPATÍVEIS:**
   - Nunca dropar tabela ou coluna que contenha dados.
   - Nunca alterar tipos de colunas de forma destrutiva.
   - Se qualquer mudança de schema puder ter impacto destrutivo ou exigir remoção, **PARAR IMEDIATAMENTE E PERGUNTAR AO USUÁRIO**.
3. **PROTEÇÃO DE CONTAS EXISTENTES (SEED E TEMPLATES):**
   - O seed ou template padrão (`startTemplate`) só pode ser executado em contas **NOVAS e TOTALMENTE VAZIAS** (sem nenhum módulo ou aula cadastrados).
   - "Restaurar trilha padrão" é um modo **100% aditivo**: nunca sobrescreve aulas e módulos existentes; apenas adiciona os itens faltantes, emitindo resumo prévio com aviso explícito.
   - Ao alterar o template padrão no código, as alterações valem **exclusivamente para contas futuras**; módulos e aulas já existentes de usuários nunca são modificados.
4. **IMUTABILIDADE DE DADOS DO USUÁRIO EM REFATORAÇÕES:**
   - Jamais renomear, mover, apagar ou recalcular dados gerados pelo usuário (títulos, status, horas gastas, ordem, notas do diário, datas de conclusão e parâmetros).
   - Flag de versionamento `userEdited`: itens com `userEdited = true` são blindados e devem ser sumariamente ignorados por qualquer rotina de automação ou sincronização.
5. **BACKUP OBRIGATÓRIO ANTES DE MIGRATIONS:**
   - Antes de aplicar qualquer migration em produção: gerar backup JSON automático e avisar o usuário.
6. **SOBERANIA DOS DADOS DO USUÁRIO:**
   - Todo e qualquer conteúdo que o usuário escreveu tem precedência absoluta sobre qualquer valor padrão ou seed do sistema.

---

## 💻 2. Arquivos Editados à Mão pelo Usuário

1. **INSPEÇÃO PRÉVIA OBRIGATÓRIA:**
   - Antes de tocar em qualquer arquivo, rodar obrigatoriamente `git status` e `git diff`.
   - Se houver mudanças do usuário não commitadas, **NÃO sobrescrever**; trabalhar cirurgicamente em cima delas.
2. **EDIÇÕES MÍNIMAS E CIRÚRGICAS:**
   - Fazer alterações estritamente no escopo do que foi solicitado.
   - Nunca reescrever, reformatar, renomear ou reorganizar arquivos inteiros.
   - Não rodar formatadores automáticos ou `eslint --fix` em arquivos fora do escopo da solicitação.
3. **RESPEITO AO CÓDIGO DO USUÁRIO:**
   - Não reverter, "limpar", reorganizar ou apagar código que o usuário escreveu, mesmo que pareça estranho, duplicado ou fora do padrão.
   - Se notar qualquer inconsistência ou oportunidade de melhoria, **APENAS AVISAR E PERGUNTAR**, jamais alterar por conta própria.
4. **PROIBIÇÃO DE COMANDOS DESTRUTIVOS NO GIT:**
   - **NUNCA** usar `git reset --hard`, `git checkout -- .`, `git clean`, `git push --force` ou `git stash drop`.
5. **COMMITS PEQUENOS E RASTREÁVEIS:**
   - Realizar commits atômicos e bem explicados para cada alteração, permitindo reversão pontual se o usuário desejar.

---

## ❓ 3. Em Caso de Dúvida

Se qualquer alteração no código, banco ou infraestrutura puder, de qualquer forma, afetar algo que o usuário criou:
1. **PARE imediatamente.**
2. **Explique a situação e pergunte antes de executar.**
3. **Ao finalizar qualquer tarefa**, liste explicitamente:
   - Quais arquivos foram alterados;
   - Quais dados foram tocados;
   - Confirmação formal de que nenhum dado ou código criado pelo usuário foi apagado ou alterado.
