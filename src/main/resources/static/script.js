const API_URL = '/api/tasks';
const taskInput = document.getElementById('taskInput');
const dateInput = document.getElementById('dateInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const taskList = document.getElementById('taskList');
const viewTitle = document.getElementById('current-view-title');

const editModal = document.getElementById('editModal');
const editTaskInput = document.getElementById('editTaskInput');
const editDateInput = document.getElementById('editDateInput');

let allTasks = [];
let currentFilter = 'all';
let editingTaskId = null;

// Fetch current user info for the sidebar
async function fetchUserInfo() {
    try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
            const user = await response.json();
            const display = document.getElementById('displayUsername');
            if (display) display.innerText = user.username;
        }
    } catch (error) {
        console.error('Error fetching user info:', error);
    }
}

// Fetch and display tasks
async function fetchTasks() {
    try {
        const response = await fetch(API_URL);
        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }
        allTasks = await response.json();
        applyFilter();
    } catch (error) {
        console.error('Error fetching tasks:', error);
    }
}

// Apply the current filter to the task list
function applyFilter() {
    let filteredTasks = [];

    if (currentFilter === 'deleted') {
        filteredTasks = allTasks.filter(t => t.deleted);
        viewTitle.innerText = "Trash Bin";
    } else if (currentFilter === 'all') {
        filteredTasks = allTasks.filter(t => !t.deleted && !t.completed);
        viewTitle.innerText = "All Active Tasks";
    } else if (currentFilter === 'pending') {
        filteredTasks = allTasks.filter(t => !t.deleted && !t.completed);
        viewTitle.innerText = "Pending Work";
    } else if (currentFilter === 'completed') {
        filteredTasks = allTasks.filter(t => !t.deleted && t.completed);
        viewTitle.innerText = "Completed Tasks";
    }

    renderTasks(filteredTasks);
    updateSidebarNav();
}

// Render tasks to the DOM
function renderTasks(tasks) {
    taskList.innerHTML = '';

    if (tasks.length === 0) {
        let emptyMsg = "No tasks here!";
        let icon = "fa-clipboard-list";

        if (currentFilter === 'deleted') { icon = "fa-trash-alt"; emptyMsg = "Trash is empty"; }
        if (currentFilter === 'completed') { icon = "fa-check-double"; emptyMsg = "No completed tasks yet"; }

        taskList.innerHTML = `
            <div class="empty-state">
                <i class="fas ${icon}"></i>
                <p>${emptyMsg}</p>
            </div>
        `;
        return;
    }

    tasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;

        let actionsHtml = '';

        if (currentFilter === 'deleted') {
            if (!task.completed) {
                actionsHtml += `<button class="btn btn-restore" onclick="restoreTask(${task.id})"><i class="fas fa-undo"></i> Restore</button>`;
            }
            actionsHtml += `<button class="btn btn-delete" onclick="hardDeleteTask(${task.id})"><i class="fas fa-times"></i> Permanent Delete</button>`;
        } else if (currentFilter === 'all') {
            actionsHtml = `<button class="btn btn-edit" onclick="openEditModal(${task.id})"><i class="fas fa-edit"></i> Edit</button>`;
        } else {
            actionsHtml = `
                <button class="btn ${task.completed ? 'btn-undo' : 'btn-complete'}" onclick="toggleTask(${task.id})">
                    <i class="fas ${task.completed ? 'fa-arrow-left' : 'fa-check'}"></i> ${task.completed ? 'Undo' : 'Done'}
                </button>
                <button class="btn btn-delete" onclick="deleteTask(${task.id})"><i class="fas fa-trash"></i> Delete</button>
            `;
        }

        const dateStr = task.dueDate ? `<span class="task-date"><i class="far fa-calendar-alt"></i> ${task.dueDate}</span>` : '';

        li.innerHTML = `
            <div class="task-content">
                <span class="task-title">${task.title}</span>
                ${dateStr}
            </div>
            <div class="task-actions">
                ${actionsHtml}
            </div>
        `;
        taskList.appendChild(li);
    });
}

// Add a new task
async function addTask() {
    const title = taskInput.value.trim();
    const dueDate = dateInput.value;
    if (!title) return;

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, dueDate, completed: false, deleted: false })
        });
        if (response.ok) {
            taskInput.value = '';
            dateInput.value = '';
            fetchTasks();
        }
    } catch (error) {
        console.error('Error adding task:', error);
    }
}

// Toggle task completion
async function toggleTask(id) {
    try {
        const response = await fetch(`${API_URL}/${id}/toggle`, { method: 'PATCH' });
        if (response.ok) fetchTasks();
    } catch (error) {
        console.error('Error toggling task:', error);
    }
}

// Edit Task Modal logic
function openEditModal(id) {
    const task = allTasks.find(t => t.id === id);
    if (!task) return;

    editingTaskId = id;
    editTaskInput.value = task.title;
    editDateInput.value = task.dueDate || '';
    editModal.style.display = 'flex';
}

function closeEditModal() {
    editModal.style.display = 'none';
    editingTaskId = null;
}

async function saveEdit() {
    if (!editingTaskId) return;

    const title = editTaskInput.value.trim();
    const dueDate = editDateInput.value;

    const task = allTasks.find(t => t.id === editingTaskId);

    try {
        const response = await fetch(`${API_URL}/${editingTaskId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...task, title, dueDate })
        });
        if (response.ok) {
            closeEditModal();
            fetchTasks();
        }
    } catch (error) {
        console.error('Error updating task:', error);
    }
}

// Soft delete
async function deleteTask(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        if (response.ok) fetchTasks();
    } catch (error) {
        console.error('Error deleting task:', error);
    }
}

// Hard delete
async function hardDeleteTask(id) {
    if (!confirm('Permanently delete this task?')) return;
    try {
        const response = await fetch(`${API_URL}/${id}/hard`, { method: 'DELETE' });
        if (response.ok) fetchTasks();
    } catch (error) {
        console.error('Error hard deleting task:', error);
    }
}

// Restore
async function restoreTask(id) {
    try {
        const response = await fetch(`${API_URL}/${id}/restore`, { method: 'PUT' });
        if (response.ok) fetchTasks();
    } catch (error) {
        console.error('Error restoring task:', error);
    }
}

// Sidebar Navigation
function filterTasks(filter) {
    currentFilter = filter;
    applyFilter();
}

function updateSidebarNav() {
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
    const activeBtnId = currentFilter === 'deleted' ? 'btn-trash' : `btn-${currentFilter}`;
    const activeBtn = document.getElementById(activeBtnId);
    if (activeBtn) activeBtn.classList.add('active');
}

// Event Listeners
addTaskBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
});

// Initial fetch
fetchUserInfo();
fetchTasks();
