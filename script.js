'use strict';
const STORAGE_KEY = 'todo.tasks.v1';
const $ = id => document.getElementById(id);

const state = { tasks: load(), filter: 'all', editingId: null };

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch { return []; }
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks)); } catch { /* хранилище недоступно */ }
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- Действия ---------- */
function addTask(text) {
  text = text.trim();
  if (!text) return;
  state.tasks.unshift({ id: uid(), text, done: false });
  commit();
}
function toggleTask(id) {
  const t = state.tasks.find(t => t.id === id);
  if (t) { t.done = !t.done; commit(); }
}
function deleteTask(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  commit();
}
function updateTask(id, text) {
  text = text.trim();
  state.editingId = null;
  if (!text) return deleteTask(id);   // пустой текст = удалить задачу
  const t = state.tasks.find(t => t.id === id);
  if (t) t.text = text;
  commit();
}
function clearDone() {
  state.tasks = state.tasks.filter(t => !t.done);
  commit();
}
function commit() { save(); render(); }

/* ---------- Отрисовка ---------- */
const EMPTY = {
  all: 'Список пуст. Добавьте первую задачу.',
  active: 'Нет активных задач.',
  done: 'Пока ничего не выполнено.'
};

function render() {
  const { tasks, filter, editingId } = state;
  const visible = tasks.filter(t => filter === 'all' || (filter === 'done' ? t.done : !t.done));
  const list = $('list');
  list.textContent = '';

  visible.forEach(t => {
    const li = document.createElement('li');
    li.className = 'item' + (t.done ? ' done' : '');

    const check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'check';
    check.checked = t.done;
    check.setAttribute('aria-label', 'Выполнено');
    check.onchange = () => toggleTask(t.id);
    li.appendChild(check);

    if (editingId === t.id) {
      const input = document.createElement('input');
      input.className = 'edit';
      input.value = t.text;
      input.maxLength = 200;
      input.setAttribute('aria-label', 'Редактировать задачу');
      let finished = false;
      const finish = apply => {
        if (finished) return;
        finished = true;
        apply ? updateTask(t.id, input.value) : (state.editingId = null, render());
      };
      input.onkeydown = e => {
        if (e.key === 'Enter') finish(true);
        if (e.key === 'Escape') finish(false);
      };
      input.onblur = () => finish(true);
      li.appendChild(input);
      list.appendChild(li);
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      return;
    }

    const span = document.createElement('span');
    span.className = 'text';
    span.textContent = t.text;
    span.ondblclick = () => startEdit(t.id);
    li.appendChild(span);

    const actions = document.createElement('div');
    actions.className = 'actions';
    const edit = document.createElement('button');
    edit.textContent = 'Изменить';
    edit.onclick = () => startEdit(t.id);
    const del = document.createElement('button');
    del.className = 'del';
    del.textContent = 'Удалить';
    del.onclick = () => deleteTask(t.id);
    actions.append(edit, del);
    li.appendChild(actions);
    list.appendChild(li);
  });

  const empty = $('empty');
  empty.hidden = visible.length > 0;
  empty.textContent = EMPTY[filter];

  const left = tasks.filter(t => !t.done).length;
  $('summary').textContent = tasks.length
    ? `Осталось: ${left} из ${tasks.length}`
    : 'Всё под контролем';
  $('clearDone').disabled = !tasks.some(t => t.done);

  document.querySelectorAll('#filters button').forEach(b =>
    b.classList.toggle('on', b.dataset.filter === filter));
}

function startEdit(id) { state.editingId = id; render(); }

/* ---------- События ---------- */
$('addForm').addEventListener('submit', e => {
  e.preventDefault();
  addTask($('newTask').value);
  $('newTask').value = '';
  $('newTask').focus();
});
$('filters').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  state.filter = b.dataset.filter;
  render();
});
$('clearDone').addEventListener('click', clearDone);

// синхронизация между вкладками
window.addEventListener('storage', e => {
  if (e.key === STORAGE_KEY) { state.tasks = load(); render(); }
});

render();
