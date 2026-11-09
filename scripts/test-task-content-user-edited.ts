import assert from 'node:assert';
import { INITIAL_TASKS_SEED } from '../src/lib/storage';
import { isTaskContentEdited } from '../src/lib/task-content';

console.log('=== TESTE TDD: REGRAS DE USEREDITED (CONTEÚDO VS STATUS/HORAS) ===\n');

const template = INITIAL_TASKS_SEED[0]; // task-js-57-64
assert(template, 'Template deve existir');

// Cenário 1: Marcar apenas status 'completed' em aula de template -> NÃO deve ser userEdited
console.log('1. Apenas alterando status para "completed"...');
const isEditedStatusOnly = isTaskContentEdited(template, { status: 'completed' });
assert.strictEqual(isEditedStatusOnly, false, 'Alterar apenas status NÃO deve marcar userEdited');
console.log('✅ Cenário 1 OK: status isolado não marca userEdited.');

// Cenário 2: Adicionar apenas horas gastas (spentHours) -> NÃO deve ser userEdited
console.log('2. Apenas alterando spentHours para 1.5...');
const isEditedHoursOnly = isTaskContentEdited(template, { spentHours: 1.5 });
assert.strictEqual(isEditedHoursOnly, false, 'Alterar apenas spentHours NÃO deve marcar userEdited');
console.log('✅ Cenário 2 OK: horas isoladas não marcam userEdited.');

// Cenário 3: Marcar status E horas juntos -> NÃO deve ser userEdited
console.log('3. Alterando status e spentHours juntos...');
const isEditedStatusAndHours = isTaskContentEdited(template, { status: 'completed', spentHours: 2.0 });
assert.strictEqual(isEditedStatusAndHours, false, 'Status + Horas NÃO deve marcar userEdited');
console.log('✅ Cenário 3 OK: status + horas não marcam userEdited.');

// Cenário 4: Marcar apenas subtarefa como concluída (completed: true) sem alterar título -> NÃO deve ser userEdited
console.log('4. Apenas marcando subtask como concluída (completed: true)...');
const subtasksCompletedOnly = template.subtasks?.map((st) => ({
  title: st.title,
  completed: true,
})) || [];
const isEditedSubtaskCheckOnly = isTaskContentEdited(template, { subtasks: subtasksCompletedOnly });
assert.strictEqual(isEditedSubtaskCheckOnly, false, 'Concluir subtask sem renomear NÃO deve marcar userEdited');
console.log('✅ Cenário 4 OK: check de subtask não marca userEdited.');

// Cenário 5: Alterar título da aula -> DEVE marcar userEdited
console.log('5. Alterando título da aula...');
const isEditedTitle = isTaskContentEdited(template, { title: 'Título Customizado Pelo Aluno' });
assert.strictEqual(isEditedTitle, true, 'Alterar título DEVE marcar userEdited');
console.log('✅ Cenário 5 OK: título customizado marca userEdited.');

// Cenário 6: Alterar descrição da aula -> DEVE marcar userEdited
console.log('6. Alterando descrição da aula...');
const isEditedDesc = isTaskContentEdited(template, { description: 'Nova descrição detalhada dos estudos' });
assert.strictEqual(isEditedDesc, true, 'Alterar descrição DEVE marcar userEdited');
console.log('✅ Cenário 6 OK: descrição customizada marca userEdited.');

// Cenário 7: Alterar anotações/notas da aula -> DEVE marcar userEdited
console.log('7. Alterando anotações (notes)...');
const isEditedNotes = isTaskContentEdited(template, { notes: 'Minhas anotações sobre este tópico' });
assert.strictEqual(isEditedNotes, true, 'Alterar notas DEVE marcar userEdited');
console.log('✅ Cenário 7 OK: anotações customizadas marcam userEdited.');

// Cenário 8: Alterar título de uma subtarefa -> DEVE marcar userEdited
console.log('8. Renomeando uma subtarefa...');
const subtasksRenamed = template.subtasks?.map((st, idx) => ({
  title: idx === 0 ? 'Subtarefa Renomeada' : st.title,
  completed: st.completed,
})) || [];
const isEditedSubtaskTitle = isTaskContentEdited(template, { subtasks: subtasksRenamed });
assert.strictEqual(isEditedSubtaskTitle, true, 'Renomear título de subtarefa DEVE marcar userEdited');
console.log('✅ Cenário 8 OK: renomear subtarefa marca userEdited.');

// Cenário 9: Adicionar uma nova subtarefa -> DEVE marcar userEdited
console.log('9. Adicionando nova subtarefa...');
const subtasksAdded = [
  ...(template.subtasks || []),
  { title: 'Subtarefa extra criada por mim', completed: false },
];
const isEditedSubtaskAdded = isTaskContentEdited(template, { subtasks: subtasksAdded });
assert.strictEqual(isEditedSubtaskAdded, true, 'Adicionar subtarefa DEVE marcar userEdited');
console.log('✅ Cenário 9 OK: subtarefa extra marca userEdited.');

console.log('\n🏆 TODAS AS REGRAS UNITÁRIAS DE USEREDITED FORAM VALIDADAS COM SUCESSO!');

