
// =============================================
// STUDYSYNC - COMPLETE INTERACTIVE APPLICATION
// =============================================


// 1. LOCAL STORAGE AND DEFAULT DATA
// =============================================

const getSaved = (key, fallback) => {
    try {
        const saved = localStorage.getItem(key);
        return saved === null ? fallback : JSON.parse(saved);
    } catch {
        return fallback;
    }
};

const save = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
};

const todayKey = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

let subjects = getSaved("ss_subjects", [
    { id: 1, name: "Python", description: "Programming" },
    { id: 2, name: "Data Structures", description: "DSA with C" },
    { id: 3, name: "Web Development", description: "HTML, CSS & JS" }
]);

let tasks = getSaved("ss_tasks", []);

let dailySeconds = getSaved("ss_daily", {});
let totalSeconds = Number(localStorage.getItem("ss_total")) || 0;

let dailyGoal = Number(localStorage.getItem("ss_goal")) || 4;

let activeFilter = "all";
let editingTaskId = null;

let timerInterval = null;


// 2. HTML ELEMENTS
// =============================================

const $ = id => document.getElementById(id);

const taskInput = $("taskInput");
const taskSubject = $("taskSubject");
const taskList = $("taskList");
const emptyTasks = $("emptyTasks");


// 3. DATE AND GREETING
// =============================================

function updateDate() {

    const now = new Date();

    $("currentDate").textContent =
        now.toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    const hour = now.getHours();

    let greeting = "Good evening";

    if (hour < 12) greeting = "Good morning";
    else if (hour < 17) greeting = "Good afternoon";

    $("greeting").textContent = greeting + "! ✨";
}


// 4. SAVE FUNCTIONS
// =============================================

function saveSubjects() {
    save("ss_subjects", subjects);
}

function saveTasks() {
    save("ss_tasks", tasks);
}

function saveDaily() {
    save("ss_daily", dailySeconds);
}


// 5. SUBJECT MANAGEMENT
// =============================================

function renderSubjects() {

    const container = $("subjectList");

    container.innerHTML = "";

    const symbols = ["📘", "🧠", "💻", "📐", "📝", "🌱"];

    subjects.forEach((subject, index) => {

        const relatedTasks = tasks.filter(
            task => task.subjectId === subject.id
        );

        const completed = relatedTasks.filter(
            task => task.completed
        ).length;

        const percentage = relatedTasks.length
            ? Math.round((completed / relatedTasks.length) * 100)
            : 0;

        const card = document.createElement("div");
        card.className = "subject-card";

        const top = document.createElement("div");
        top.className = "subject-top";

        const symbol = document.createElement("span");
        symbol.className = "subject-symbol";
        symbol.textContent = symbols[index % symbols.length];

        const remove = document.createElement("button");
        remove.className = "small-action delete";
        remove.textContent = "Delete";

        remove.addEventListener("click", () => {

            if (!confirm(`Delete ${subject.name}? Its associated tasks will become general tasks.`)) {
                return;
            }

            tasks.forEach(task => {
                if (task.subjectId === subject.id) {
                    task.subjectId = null;
                }
            });

            subjects = subjects.filter(
                item => item.id !== subject.id
            );

            saveSubjects();
            saveTasks();

            renderAll();

        });

        top.append(symbol, remove);

        const name = document.createElement("h3");
        name.textContent = subject.name;

        const description = document.createElement("p");
        description.textContent = subject.description;

        const info = document.createElement("div");
        info.className = "subject-progress-info";

        const label = document.createElement("span");
        label.textContent = "Task completion";

        const percent = document.createElement("strong");
        percent.textContent = percentage + "%";

        info.append(label, percent);

        const progress = document.createElement("progress");
        progress.max = 100;
        progress.value = percentage;

        const actions = document.createElement("div");
        actions.className = "subject-actions";

        const taskCount = document.createElement("span");
        taskCount.textContent = `${completed}/${relatedTasks.length} tasks`;
        taskCount.style.fontSize = "11px";
        taskCount.style.color = "var(--muted)";

        actions.append(taskCount);

        card.append(top, name, description, info, progress, actions);

        container.appendChild(card);

    });

    $("subjectCount").textContent = subjects.length;

    updateSubjectOptions();
}


function updateSubjectOptions() {

    const previous = taskSubject.value;

    taskSubject.innerHTML = "";

    const general = document.createElement("option");
    general.value = "";
    general.textContent = "General";

    taskSubject.appendChild(general);

    subjects.forEach(subject => {

        const option = document.createElement("option");

        option.value = subject.id;
        option.textContent = subject.name;

        taskSubject.appendChild(option);

    });

    if (subjects.some(s => String(s.id) === previous)) {
        taskSubject.value = previous;
    }
}


// OPEN SUBJECT MODAL

$("addSubjectBtn").addEventListener("click", () => {
    $("subjectModal").classList.add("show");
    $("subjectName").focus();
});

$("closeSubjectModal").addEventListener("click", () => {
    $("subjectModal").classList.remove("show");
});


// SAVE NEW SUBJECT

$("saveSubject").addEventListener("click", () => {

    const name = $("subjectName").value.trim();
    const description = $("subjectDescription").value.trim();

    if (!name) {
        alert("Please enter a subject name!");
        return;
    }

    if (subjects.some(s => s.name.toLowerCase() === name.toLowerCase())) {
        alert("This subject already exists!");
        return;
    }

    subjects.push({
        id: Date.now(),
        name: name,
        description: description || "My learning subject"
    });

    saveSubjects();

    $("subjectName").value = "";
    $("subjectDescription").value = "";

    $("subjectModal").classList.remove("show");

    renderAll();

});


// 6. TASK MANAGEMENT
// =============================================

function addTask() {

    const text = taskInput.value.trim();

    if (!text) {
        alert("Please write a task first!");
        taskInput.focus();
        return;
    }

    const subjectId = taskSubject.value
        ? Number(taskSubject.value)
        : null;

    tasks.push({
        id: Date.now() + Math.random(),
        text: text,
        subjectId: subjectId,
        completed: false
    });

    taskInput.value = "";

    saveTasks();

    activeFilter = "all";
    updateFilterButtons();

    renderAll();

    taskInput.focus();
}

$("addTaskBtn").addEventListener("click", addTask);

taskInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        addTask();
    }

});


// DISPLAY TASKS

function renderTasks() {

    taskList.innerHTML = "";

    let filtered = tasks;

    if (activeFilter === "pending") {
        filtered = tasks.filter(t => !t.completed);
    }

    if (activeFilter === "completed") {
        filtered = tasks.filter(t => t.completed);
    }

    $("taskCounter").textContent =
        `${tasks.filter(t => t.completed).length}/${tasks.length} completed`;

    emptyTasks.style.display =
        filtered.length === 0 ? "block" : "none";

    filtered.forEach(task => {

        const item = document.createElement("div");
        item.className = "task-item";

        if (task.completed) {
            item.classList.add("completed");
        }

        const info = document.createElement("div");
        info.className = "task-info";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "task-check";
        checkbox.checked = task.completed;

        checkbox.addEventListener("change", () => {

            task.completed = checkbox.checked;

            saveTasks();
            renderAll();

        });

        const details = document.createElement("div");
        details.className = "task-details";

        const title = document.createElement("h4");
        title.textContent = task.text;

        const description = document.createElement("p");

        const subject = subjects.find(
            s => s.id === task.subjectId
        );

        description.textContent = subject
            ? subject.name
            : "General task";

        details.append(title, description);

        info.append(checkbox, details);


        // EDIT BUTTON

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const edit = document.createElement("button");
        edit.textContent = "✎";
        edit.title = "Edit task";

        edit.addEventListener("click", () => {
            openEditModal(task.id);
        });


        // DELETE BUTTON

        const remove = document.createElement("button");
        remove.className = "delete-btn";
        remove.textContent = "✕";
        remove.title = "Delete task";

        remove.addEventListener("click", () => {

            tasks = tasks.filter(t => t.id !== task.id);

            saveTasks();
            renderAll();

        });

        actions.append(edit, remove);

        item.append(info, actions);

        taskList.appendChild(item);

    });

}


// FILTER TASKS

document.querySelectorAll(".filter-btn").forEach(button => {

    button.addEventListener("click", () => {

        activeFilter = button.dataset.filter;

        updateFilterButtons();
        renderTasks();

    });

});

function updateFilterButtons() {

    document.querySelectorAll(".filter-btn").forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.filter === activeFilter
        );

    });

}


// EDIT TASK MODAL

function openEditModal(id) {

    const task = tasks.find(t => t.id === id);

    if (!task) return;

    editingTaskId = id;

    $("editTaskInput").value = task.text;

    $("editModal").classList.add("show");

    $("editTaskInput").focus();

}

$("closeEditModal").addEventListener("click", () => {
    $("editModal").classList.remove("show");
});

$("saveEditTask").addEventListener("click", () => {

    const newText = $("editTaskInput").value.trim();

    if (!newText) {
        alert("Task cannot be empty!");
        return;
    }

    const task = tasks.find(t => t.id === editingTaskId);

    if (task) {
        task.text = newText;
    }

    saveTasks();

    $("editModal").classList.remove("show");

    renderAll();

});


// 7. PROGRESS DASHBOARD
// =============================================

function updateDashboard() {

    const completed = tasks.filter(
        t => t.completed
    ).length;

    $("totalCompleted").textContent = completed;

    const todaySeconds = dailySeconds[todayKey()] || 0;

    const totalMinutes = Math.floor(totalSeconds / 60);

    $("totalStudyTime").textContent =
        totalMinutes >= 60
            ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`
            : `${totalMinutes}m`;

    const percentage = Math.min(
        100,
        Math.round((todaySeconds / (dailyGoal * 3600)) * 100)
    );

    $("goalDisplay").textContent = percentage + "%";

    $("goalStatus").textContent =
        `${formatTime(todaySeconds)} of ${dailyGoal}h`;

    $("goalBar").style.width = percentage + "%";

    $("goalProgressText").textContent =
        `${formatTime(todaySeconds)} of ${dailyGoal} hours completed`;

}


// 8. TIMER
// =============================================

let timerSeconds = 0;

function formatTime(seconds) {

    const hours = Math.floor(seconds / 3600);

    const minutes = Math.floor((seconds % 3600) / 60);

    const secs = seconds % 60;

    if (hours > 0) {
        return `${hours}h ${minutes}m`;
    }

    return `${minutes}m ${secs}s`;
}


function updateTimer() {

    const h = Math.floor(timerSeconds / 3600);
    const m = Math.floor((timerSeconds % 3600) / 60);
    const s = timerSeconds % 60;

    $("timerDisplay").textContent =
        [h, m, s]
        .map(n => String(n).padStart(2, "0"))
        .join(":");

}


function startTimer() {

    if (timerInterval !== null) return;

    $("timerStatus").textContent = "You're in focus mode ✨";

    timerInterval = setInterval(() => {

        timerSeconds++;
        totalSeconds++;

        const key = todayKey();

        dailySeconds[key] = (dailySeconds[key] || 0) + 1;

        saveDaily();

        localStorage.setItem("ss_total", totalSeconds);

        updateTimer();
        updateDashboard();
        renderChart();

    }, 1000);

}

$("startTimer").addEventListener("click", startTimer);


$("pauseTimer").addEventListener("click", () => {

    clearInterval(timerInterval);

    timerInterval = null;

    $("timerStatus").textContent = "Session paused. Take a breath.";

});


$("resetTimer").addEventListener("click", () => {

    clearInterval(timerInterval);

    timerInterval = null;

    timerSeconds = 0;

    updateTimer();

    $("timerStatus").textContent = "Ready when you are!";

});


// 9. DAILY GOAL
// =============================================

$("goalInput").value = dailyGoal;

$("saveGoal").addEventListener("click", () => {

    const value = Number($("goalInput").value);

    if (!Number.isInteger(value) || value < 1 || value > 24) {
        alert("Please enter a goal between 1 and 24 hours.");
        return;
    }

    dailyGoal = value;

    localStorage.setItem("ss_goal", dailyGoal);

    updateDashboard();

    alert("Your daily goal has been updated! 💜");

});


// 10. WEEKLY ANALYTICS
// =============================================

function renderChart() {

    const chart = $("weeklyChart");

    chart.innerHTML = "";

    const today = new Date();

    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const week = [];

    for (let i = 6; i >= 0; i--) {

        const date = new Date(today);

        date.setDate(today.getDate() - i);

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        const key = `${year}-${month}-${day}`;

        const seconds = dailySeconds[key] || 0;

        week.push({
            day: days[date.getDay()],
            hours: seconds / 3600
        });

    }

    const maxHours = Math.max(
        dailyGoal,
        ...week.map(item => item.hours),
        1
    );

    week.forEach(item => {

        const column = document.createElement("div");
        column.className = "chart-column";

        const value = document.createElement("span");
        value.className = "chart-value";
        value.textContent = item.hours.toFixed(1) + "h";

        const bar = document.createElement("div");
        bar.className = "chart-bar";

        bar.style.height =
            Math.max(2, (item.hours / maxHours) * 100) + "%";

        bar.title = `${item.hours.toFixed(2)} study hours`;

        const day = document.createElement("span");
        day.className = "chart-day";
        day.textContent = item.day;

        column.append(value, bar, day);

        chart.appendChild(column);

    });

}


// 11. MOTIVATIONAL QUOTES
// =============================================

const quotes = [
    "You are allowed to grow at your own pace.",
    "Small steps every day create beautiful journeys.",
    "Consistency is more important than perfection.",
    "Your future self will thank you for today's effort.",
    "Don't rush the process. Trust your progress.",
    "A little learning every day goes a long way.",
    "You can start again, as many times as you need."
];

$("newQuoteBtn").addEventListener("click", () => {

    const random = Math.floor(Math.random() * quotes.length);

    $("quoteText").textContent = `"${quotes[random]}"`;

});


// 12. DARK MODE
// =============================================

const themeToggle = $("themeToggle");

function applyTheme() {

    const dark = localStorage.getItem("ss_theme") === "dark";

    document.body.classList.toggle("dark", dark);

    themeToggle.textContent = dark ? "☀️" : "🌙";

}

themeToggle.addEventListener("click", () => {

    const isDark = document.body.classList.toggle("dark");

    localStorage.setItem(
        "ss_theme",
        isDark ? "dark" : "light"
    );

    applyTheme();

});


// 13. MOBILE SIDEBAR
// =============================================

$("menuToggle").addEventListener("click", () => {

    $("sidebar").classList.toggle("open");

});

document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", () => {

        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");

        $("sidebar").classList.remove("open");

    });

});


// 14. CLOSE MODALS BY CLICKING OUTSIDE
// =============================================

document.querySelectorAll(".modal").forEach(modal => {

    modal.addEventListener("click", event => {

        if (event.target === modal) {
            modal.classList.remove("show");
        }

    });

});


// 15. RENDER EVERYTHING
// =============================================

function renderAll() {

    renderSubjects();

    renderTasks();

    updateDashboard();

    renderChart();

}

updateDate();

applyTheme();

updateTimer();

renderAll();
