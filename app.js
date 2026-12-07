
const STORAGE_KEY = "dailyFlowV1";

const levels = [
  { name: "Seed", icon: "●", threshold: 0, description: "Every great journey starts small." },
  { name: "Sprout", icon: "🌱", threshold: 3, description: "Your first progress is showing." },
  { name: "Small Plant", icon: "🌿", threshold: 7, description: "Your consistency is growing." },
  { name: "Young Tree", icon: "🌳", threshold: 12, description: "Your efforts are becoming stronger." },
  { name: "Growing Tree", icon: "🌳", threshold: 18, description: "Keep building your daily routine." },
  { name: "Mature Tree", icon: "🌲", threshold: 25, description: "Your dedication has grown." },
  { name: "Legendary Tree", icon: "🌲", threshold: 35, description: "A garden built through consistency." }
];

const today = () => new Date().toLocaleDateString("en-CA");

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.tasks) && Array.isArray(saved.habits)) {
      return saved;
    }
  } catch (error) {
    console.error("Could not load saved data:", error);
  }

  return { tasks: [], habits: [] };
}

let data = loadData();

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

const $ = id => document.getElementById(id);

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// NAVIGATION

function showPage(page) {
  document.querySelectorAll(".page").forEach(section => {
    section.classList.toggle("active", section.id === page);
  });

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  const titles = {
    dashboard: "Dashboard",
    tasks: "My Tasks",
    habits: "My Habits",
    garden: "My Garden"
  };

  $("pageTitle").textContent = titles[page] || "Dashboard";
}

document.querySelectorAll(".nav-btn").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.go));
});

// TASKS

$("taskForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("taskInput").value.trim();
  if (!name) return;

  data.tasks.unshift({
    id: crypto.randomUUID(),
    name,
    completed: false,
    completedAt: null
  });

  $("taskInput").value = "";
  saveData();
  render();
});

function toggleTask(id) {
  const task = data.tasks.find(item => item.id === id);
  if (!task) return;

  task.completed = !task.completed;
  task.completedAt = task.completed ? today() : null;

  saveData();
  render();
}

function deleteTask(id) {
  data.tasks = data.tasks.filter(task => task.id !== id);
  saveData();
  render();
}

function taskHTML(task) {
  return `
    <div class="task-item ${task.completed ? "done" : ""}">
      <div class="item-left">
        <button class="check-btn ${task.completed ? "checked" : ""}"
          data-action="toggle-task" data-id="${escapeHTML(task.id)}"
          aria-label="Toggle task">
          ${task.completed ? "✓" : ""}
        </button>
        <span class="item-name">${escapeHTML(task.name)}</span>
      </div>
      <button class="delete-btn" data-action="delete-task"
        data-id="${escapeHTML(task.id)}" aria-label="Delete task">×</button>
    </div>
  `;
}

// HABITS

$("habitForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("habitInput").value.trim();
  if (!name) return;

  data.habits.push({
    id: crypto.randomUUID(),
    name,
    lastCompleted: null,
    streak: 0
  });

  $("habitInput").value = "";
  saveData();
  render();
});

function toggleHabit(id) {
  const habit = data.habits.find(item => item.id === id);
  if (!habit) return;

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = yesterday.toLocaleDateString("en-CA");

  if (habit.lastCompleted === today()) {
    habit.lastCompleted = null;
    habit.streak = Math.max(0, habit.streak - 1);
  } else {
    habit.streak = habit.lastCompleted === yesterdayKey
      ? habit.streak + 1
      : 1;

    habit.lastCompleted = today();
  }

  saveData();
  render();
}

function deleteHabit(id) {
  data.habits = data.habits.filter(habit => habit.id !== id);
  saveData();
  render();
}

function habitHTML(habit) {
  const completed = habit.lastCompleted === today();

  return `
    <div class="habit-item ${completed ? "done" : ""}">
      <div class="item-left">
        <button class="check-btn ${completed ? "checked" : ""}"
          data-action="toggle-habit" data-id="${escapeHTML(habit.id)}"
          aria-label="Toggle habit">
          ${completed ? "✓" : ""}
        </button>
        <div>
          <span class="item-name">${escapeHTML(habit.name)}</span>
          <small style="display:block;color:var(--muted);margin-top:4px">
            ${habit.streak} day streak
          </small>
        </div>
      </div>
      <button class="delete-btn" data-action="delete-habit"
        data-id="${escapeHTML(habit.id)}" aria-label="Delete habit">×</button>
    </div>
  `;
}

// BUTTON ACTIONS

document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const { action, id } = button.dataset;

  switch (action) {
    case "toggle-task": toggleTask(id); break;
    case "delete-task": deleteTask(id); break;
    case "toggle-habit": toggleHabit(id); break;
    case "delete-habit": deleteHabit(id); break;
  }
});

// GARDEN

function getGrowthPoints() {
  const completedTasks = data.tasks.filter(task => task.completed).length;
  const completedHabits = data.habits.filter(
    habit => habit.lastCompleted === today()
  ).length;

  return completedTasks + completedHabits;
}

function renderGarden() {
  const points = getGrowthPoints();

  let levelIndex = 0;

  levels.forEach((level, index) => {
    if (points >= level.threshold) levelIndex = index;
  });

  const current = levels[levelIndex];
  const next = levels[levelIndex + 1];

  const progress = next
    ? Math.min(100, Math.round(
        ((points - current.threshold) /
        (next.threshold - current.threshold)) * 100
      ))
    : 100;

  $("gardenStat").textContent = `${levelIndex + 1} / 7`;
  $("gardenName").textContent = current.name;

  $("treeName").textContent = current.name;
  $("treeDescription").textContent = current.description;

  $("treeVisual").innerHTML = `
    <div class="ground"></div>
    <div class="${levelIndex === 0 ? "seed" : "tree"}">
      ${current.icon}
    </div>
  `;

  $("growthPercent").textContent = `${progress}%`;
  $("growthBar").style.width = `${progress}%`;

  $("growthInfo").textContent = next
    ? `${Math.max(0, next.threshold - points)} more actions to reach ${next.name}.`
    : "You have reached the final garden level!";

  $("levelsGrid").innerHTML = levels.map((level, index) => `
    <div class="level-card ${index <= levelIndex ? "unlocked" : ""}">
      <strong>${level.icon} ${escapeHTML(level.name)}</strong>
      ${index <= levelIndex ? "Unlocked" : "Locked"}
    </div>
  `).join("");
}

// DASHBOARD & RENDERING

function render() {
  const completedTasks = data.tasks.filter(task => task.completed);
  const pendingTasks = data.tasks.filter(task => !task.completed);
  const completedHabits = data.habits.filter(
    habit => habit.lastCompleted === today()
  );

  $("completedStat").textContent = completedTasks.length;
  $("pendingStat").textContent = pendingTasks.length;
  $("habitStat").textContent = `${completedHabits.length}/${data.habits.length}`;
  $("taskCount").textContent = `${data.tasks.length} tasks`;
  $("habitCount").textContent = `${data.habits.length} habits`;

  const todayTasks = data.tasks.filter(
    task => task.completedAt === today()
  ).length;

  const totalToday = data.habits.length + data.tasks.filter(
    task => !task.completed || task.completedAt === today()
  ).length;

  const todayCompleted = todayTasks + completedHabits.length;
  const percent = totalToday
    ? Math.round(todayCompleted / totalToday * 100)
    : 0;

  $("progressPercent").textContent = `${percent}%`;
  $("progressBar").style.width = `${percent}%`;

  $("progressText").textContent = totalToday
    ? `${todayCompleted} of ${totalToday} tracked actions completed today.`
    : "Add tasks and habits to start tracking your day.";

  $("recentTasks").innerHTML = data.tasks.length
    ? data.tasks.slice(0, 5).map(taskHTML).join("")
    : `<div class="empty-state">No tasks yet. Add your first task!</div>`;

  $("allTasks").innerHTML = data.tasks.length
    ? data.tasks.map(taskHTML).join("")
    : `<div class="empty-state">Your task list is empty.</div>`;

  $("recentHabits").innerHTML = data.habits.length
    ? data.habits.slice(0, 5).map(habitHTML).join("")
    : `<div class="empty-state">Add a habit to begin your routine.</div>`;

  $("allHabits").innerHTML = data.habits.length
    ? data.habits.map(habitHTML).join("")
    : `<div class="empty-state">No habits added yet.</div>`;

  renderGarden();
}

// DATE

$("todayDate").textContent = new Date().toLocaleDateString("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric"
});

// START APP

render();
