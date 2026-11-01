/**
 * СТРУКТУРА ЗАДАЧИ:
 * {
 *   id: string (уникальный UUID),
 *   title: string (1-100 символов),
 *   done: boolean,
 *   priority: 'low' | 'normal' | 'high',
 *   createdAt: string (ISO дата)
 * }
 *
 * ФУНКЦИИ:
 * - isValidTask: валидирует структуру задачи при загрузке.
 * - loadTasks / saveTasks: работа с localStorage для задач.
 * - loadFilter / saveFilter: работа с localStorage для фильтра.
 * - addTask / toggleTask / removeTask / clearDoneTasks: изменяют массив tasks и вызывают saveTasks + render.
 * - normalizeTitle / validateTitle / setFieldError: логика валидации формы.
 * - getPriorityLabel: маппинг значений приоритета для UI.
 * - render: единственный источник обновления DOM на основе массива tasks и currentFilter.
 * - showAlert: управление блоком alert.
 */

// ==========================================
// 1. ДАННЫЕ И ХРАНИЛИЩЕ
// ==========================================

let tasks = [];
let currentFilter = "all";

const VALID_PRIORITIES = ["low", "normal", "high"];
const VALID_FILTERS = ["all", "active", "done"];

function isValidTask(task) {
  if (!task || typeof task !== "object") return false;
  if (typeof task.id !== "string" || task.id.trim() === "") return false;
  if (typeof task.title !== "string") return false;

  const trimmedTitle = task.title.trim();
  if (trimmedTitle.length === 0 || trimmedTitle.length > 100) return false;

  if (typeof task.done !== "boolean") return false;
  if (!VALID_PRIORITIES.includes(task.priority)) return false;
  if (typeof task.createdAt !== "string") return false;

  return true;
}

function loadTasks() {
  try {
    const raw = localStorage.getItem("tasks");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidTask);
  } catch (error) {
    console.warn("Не удалось загрузить задачи из localStorage:", error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  } catch (error) {
    console.warn("Не удалось сохранить задачи в localStorage:", error);
  }
}

function loadFilter() {
  try {
    const raw = localStorage.getItem("currentFilter");
    if (!raw) return "all";
    if (VALID_FILTERS.includes(raw)) return raw;
    return "all";
  } catch (error) {
    console.warn("Не удалось загрузить фильтр из localStorage:", error);
    return "all";
  }
}

function saveFilter() {
  try {
    localStorage.setItem("currentFilter", currentFilter);
  } catch (error) {
    console.warn("Не удалось сохранить фильтр в localStorage:", error);
  }
}

// ==========================================
// 2. ФУНКЦИИ ИЗМЕНЕНИЯ ДАННЫХ
// ==========================================

function addTask(title, priority) {
  const newTask = {
    id: crypto.randomUUID(),
    title: title.trim(),
    done: false,
    priority: priority,
    createdAt: new Date().toISOString(),
  };

  tasks.push(newTask);
  saveTasks();
  render();
}

function toggleTask(taskId) {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return;

  task.done = !task.done;
  saveTasks();
  render();
}

function removeTask(taskId) {
  tasks = tasks.filter((t) => t.id !== taskId);
  saveTasks();
  render();
}

function clearDoneTasks() {
  const doneCount = tasks.filter((task) => task.done).length;
  if (doneCount === 0) return;

  tasks = tasks.filter((task) => !task.done);
  saveTasks();
  render();
  showAlert(`Удалено выполненных задач: ${doneCount}`);
}

// ==========================================
// 3. ВАЛИДАЦИЯ ФОРМЫ
// ==========================================

function normalizeTitle(title) {
  return title.trim().toLowerCase();
}

function validateTitle(title) {
  const trimmed = title.trim();

  if (trimmed === "") return "Введите название задачи";
  if (trimmed.length > 100) return "Название не должно превышать 100 символов";

  const normalized = normalizeTitle(title);
  const isDuplicate = tasks.some(
    (task) => !task.done && normalizeTitle(task.title) === normalized,
  );

  if (isDuplicate) return "Такая задача уже есть";

  return "";
}

function setFieldError(control, message) {
  const field = control.closest(".field");
  const hint = field.querySelector(".field__hint");
  const hasError = message !== "";

  field.classList.toggle("field--error", hasError);
  control.setAttribute("aria-invalid", String(hasError));
  if (hint) hint.textContent = message;
}

// ==========================================
// 4. ОТРИСОВКА (РЕНДЕР)
// ==========================================

// Поиск элементов по классам или data-атрибутам (id используются только там, где разрешено)
const taskForm = document.querySelector('[data-form="task-add"]');
const titleInput = document.querySelector("#task-title"); // Разрешено: связь с label
const prioritySelect = document.querySelector("#task-priority"); // Разрешено: связь с label
const taskList = document.querySelector("[data-task-list]");
const taskTemplate = document.querySelector("#task-template"); // Разрешено: template
const emptyState = document.querySelector("[data-empty]");
const taskCounter = document.querySelector("[data-counter]");
const clearDoneBtn = document.querySelector('[data-action="clear-done"]');
const filtersContainer = document.querySelector(".filters");
const alertBox = document.querySelector("[data-alert]");
const alertText = document.querySelector("[data-alert-text]");

function getPriorityLabel(priority) {
  const labels = { low: "Низкий", normal: "Обычный", high: "Высокий" };
  return labels[priority] || priority;
}

function showAlert(message) {
  alertText.textContent = message;
  alertBox.hidden = false;
  setTimeout(() => {
    alertBox.hidden = true;
  }, 3000);
}

function render() {
  let visibleTasks;
  if (currentFilter === "active") {
    visibleTasks = tasks.filter((task) => !task.done);
  } else if (currentFilter === "done") {
    visibleTasks = tasks.filter((task) => task.done);
  } else {
    visibleTasks = tasks;
  }

  const totalTasks = tasks.length;
  const remainingTasks = tasks.filter((task) => !task.done).length;
  const doneTasks = totalTasks - remainingTasks;

  taskCounter.textContent = `Осталось: ${remainingTasks} из ${totalTasks}`;

  if (clearDoneBtn) {
    clearDoneBtn.disabled = doneTasks === 0;
  }

  if (visibleTasks.length === 0) {
    emptyState.hidden = false;
    taskList.hidden = true;

    const emptyText = emptyState.querySelector("p");
    if (totalTasks === 0) {
      emptyText.textContent = "Список задач пуст. Добавьте первую задачу!";
    } else if (currentFilter === "active") {
      emptyText.textContent = "Нет активных задач. Отличная работа!";
    } else if (currentFilter === "done") {
      emptyText.textContent = "Нет выполненных задач.";
    }
    return;
  } else {
    emptyState.hidden = true;
    taskList.hidden = false;
  }

  taskList.replaceChildren();

  for (const task of visibleTasks) {
    const clone = taskTemplate.content.firstElementChild.cloneNode(true);
    clone.dataset.id = task.id;

    if (task.done) clone.classList.add("task--done");
    if (task.priority === "high") clone.classList.add("task--high");

    const checkInput = clone.querySelector(".task__check");
    checkInput.checked = task.done;
    checkInput.setAttribute("aria-checked", String(task.done));

    clone.querySelector(".task__title").textContent = task.title;

    const badge = clone.querySelector(".badge");
    badge.textContent = getPriorityLabel(task.priority);
    badge.className = `badge badge--${task.priority}`;

    taskList.appendChild(clone);
  }
}

// ==========================================
// 5. ОБРАБОТЧИКИ СОБЫТИЙ
// ==========================================

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const submitBtn = taskForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  const title = titleInput.value;
  const priority = prioritySelect.value;
  const errorMessage = validateTitle(title);

  setFieldError(titleInput, errorMessage);

  if (errorMessage) {
    titleInput.focus();
    submitBtn.disabled = false;
    return;
  }

  addTask(title, priority);

  titleInput.value = "";
  setFieldError(titleInput, "");
  titleInput.focus();
  submitBtn.disabled = false;
});

titleInput.addEventListener("input", () => {
  if (titleInput.closest(".field").classList.contains("field--error")) {
    const errorMessage = validateTitle(titleInput.value);
    setFieldError(titleInput, errorMessage);
  }
});

taskList.addEventListener("change", (event) => {
  const checkbox = event.target.closest(".task__check");
  if (!checkbox) return;
  const taskId = checkbox.closest(".task").dataset.id;
  toggleTask(taskId);
});

taskList.addEventListener("click", (event) => {
  const removeBtn = event.target.closest(".task__remove");
  if (!removeBtn) return;
  const taskId = removeBtn.closest(".task").dataset.id;
  removeTask(taskId);
});

filtersContainer.addEventListener("click", (event) => {
  const button = event.target.closest(".filters__button");
  if (!button) return;

  currentFilter = button.dataset.filter;

  filtersContainer.querySelectorAll(".filters__button").forEach((btn) => {
    const isActive = btn === button;
    btn.classList.toggle("filters__button--active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });

  saveFilter();
  render();
});

clearDoneBtn.addEventListener("click", () => {
  clearDoneTasks();
});

// ==========================================
// 6. ИНИЦИАЛИЗАЦИЯ ПРИ ЗАГРУЗКЕ
// ==========================================

tasks = loadTasks();
currentFilter = loadFilter();

if (currentFilter !== "all") {
  filtersContainer.querySelectorAll(".filters__button").forEach((btn) => {
    const isActive = btn.dataset.filter === currentFilter;
    btn.classList.toggle("filters__button--active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
}

render();
