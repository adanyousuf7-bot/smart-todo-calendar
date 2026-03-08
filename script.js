// Global variables
let currentDate = new Date();
let selectedDate = new Date();
let tasks = {};
let currentFilter = 'all';

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    loadTasksFromStorage();
    renderCalendar();
    setupEventListeners();
    updateSelectedDateDisplay();
});

// Load tasks from localStorage
function loadTasksFromStorage() {
    const savedTasks = localStorage.getItem('smartTodoTasks');
    if (savedTasks) {
        tasks = JSON.parse(savedTasks);
    } else {
        // Sample data for demonstration
        const today = new Date().toISOString().split('T')[0];
        tasks = {
            [today]: [
                {
                    id: Date.now() - 100000,
                    title: 'Complete project',
                    description: 'Finish the Smart To-Do Calendar project',
                    priority: 'High',
                    time: '14:00',
                    status: 'pending'
                },
                {
                    id: Date.now() - 200000,
                    title: 'Team meeting',
                    description: 'Discuss project progress',
                    priority: 'Medium',
                    time: '10:30',
                    status: 'completed'
                }
            ]
        };
    }
    saveTasksToStorage();
}

// Save tasks to localStorage
function saveTasksToStorage() {
    localStorage.setItem('smartTodoTasks', JSON.stringify(tasks));
}

// Render calendar
function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    // Update month/year display
    document.getElementById('monthYearDisplay').textContent = 
        new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    
    let calendarHTML = '';
    
    // Add empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
        calendarHTML += '<div class="calendar-day empty"></div>';
    }
    
    // Add cells for each day of the month
    for (let date = 1; date <= lastDate; date++) {
        const dateStr = formatDate(year, month, date);
        const isSelected = isSameDate(selectedDate, new Date(year, month, date));
        const dayTasks = tasks[dateStr] || [];
        
        // Count tasks by status
        const pendingCount = dayTasks.filter(t => t.status === 'pending').length;
        const completedCount = dayTasks.filter(t => t.status === 'completed').length;
        
        calendarHTML += `
            <div class="calendar-day ${isSelected ? 'selected' : ''}" data-date="${dateStr}">
                <span class="day-number">${date}</span>
                ${(pendingCount > 0 || completedCount > 0) ? `
                    <div class="task-indicator">
                        ${pendingCount > 0 ? `<span class="task-dot pending" title="${pendingCount} pending"></span>` : ''}
                        ${completedCount > 0 ? `<span class="task-dot completed" title="${completedCount} completed"></span>` : ''}
                    </div>
                ` : ''}
            </div>
        `;
    }
    
    document.getElementById('calendarGrid').innerHTML = calendarHTML;
    
    // Add click events to calendar days
    document.querySelectorAll('.calendar-day[data-date]').forEach(day => {
        day.addEventListener('click', function() {
            selectDate(new Date(this.dataset.date));
        });
    });
}

// Format date as YYYY-MM-DD
function formatDate(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Check if two dates are the same day
function isSameDate(date1, date2) {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
}

// Select a date
function selectDate(date) {
    selectedDate = date;
    renderCalendar();
    updateSelectedDateDisplay();
    renderTasks();
}

// Update selected date display
function updateSelectedDateDisplay() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('selectedDateDisplay').textContent = 
        selectedDate.toLocaleDateString('en-US', options);
}

// Render tasks for selected date
function renderTasks() {
    const dateStr = formatDate(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
    const dayTasks = tasks[dateStr] || [];
    
    let filteredTasks = dayTasks;
    if (currentFilter === 'pending') {
        filteredTasks = dayTasks.filter(task => task.status === 'pending');
    } else if (currentFilter === 'completed') {
        filteredTasks = dayTasks.filter(task => task.status === 'completed');
    }
    
    const tasksList = document.getElementById('tasksList');
    
    if (filteredTasks.length === 0) {
        tasksList.innerHTML = '<p class="no-tasks">No tasks for selected date</p>';
        return;
    }
    
    let tasksHTML = '';
    filteredTasks.sort((a, b) => {
        // Sort by status (pending first) then by time
        if (a.status !== b.status) {
            return a.status === 'pending' ? -1 : 1;
        }
        return (a.time || '00:00').localeCompare(b.time || '00:00');
    });
    
    filteredTasks.forEach(task => {
        tasksHTML += `
            <div class="task-item ${task.status} ${task.priority}" data-task-id="${task.id}">
                <div class="task-header">
                    <span class="task-title">${escapeHTML(task.title)}</span>
                    ${task.time ? `<span class="task-time"><i class="far fa-clock"></i> ${task.time}</span>` : ''}
                </div>
                ${task.description ? `<div class="task-description">${escapeHTML(task.description)}</div>` : ''}
                <div class="task-footer">
                    <span class="task-priority priority-${task.priority}">${task.priority}</span>
                    <div class="task-actions">
                        <button class="status-toggle" onclick="toggleTaskStatus('${dateStr}', ${task.id})">
                            ${task.status === 'pending' ? '✓ Complete' : '↩ Pending'}
                        </button>
                        <button class="edit-btn" onclick="editTask('${dateStr}', ${task.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="delete-btn" onclick="deleteTask('${dateStr}', ${task.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    
    tasksList.innerHTML = tasksHTML;
}

// Escape HTML to prevent XSS
function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// Add new task
function addTask() {
    const dateStr = formatDate(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
    
    const title = document.getElementById('taskTitle').value.trim();
    if (!title) {
        alert('Please enter a task title');
        return;
    }
    
    const newTask = {
        id: Date.now(),
        title: title,
        description: document.getElementById('taskDesc').value.trim(),
        priority: document.getElementById('taskPriority').value,
        time: document.getElementById('taskTime').value,
        status: 'pending'
    };
    
    if (!tasks[dateStr]) {
        tasks[dateStr] = [];
    }
    
    tasks[dateStr].push(newTask);
    saveTasksToStorage();
    
    // Clear form
    document.getElementById('taskTitle').value = '';
    document.getElementById('taskDesc').value = '';
    document.getElementById('taskPriority').value = 'Medium';
    document.getElementById('taskTime').value = '';
    
    renderCalendar();
    renderTasks();
}

// Delete task
function deleteTask(dateStr, taskId) {
    if (confirm('Are you sure you want to delete this task?')) {
        tasks[dateStr] = tasks[dateStr].filter(task => task.id !== taskId);
        if (tasks[dateStr].length === 0) {
            delete tasks[dateStr];
        }
        saveTasksToStorage();
        renderCalendar();
        renderTasks();
    }
}

// Toggle task status
function toggleTaskStatus(dateStr, taskId) {
    const task = tasks[dateStr].find(t => t.id === taskId);
    if (task) {
        task.status = task.status === 'pending' ? 'completed' : 'pending';
        saveTasksToStorage();
        renderCalendar();
        renderTasks();
    }
}

// Edit task
function editTask(dateStr, taskId) {
    const task = tasks[dateStr].find(t => t.id === taskId);
    if (!task) return;
    
    // Fill modal with task data
    document.getElementById('editTaskId').value = task.id;
    document.getElementById('editTitle').value = task.title;
    document.getElementById('editDesc').value = task.description || '';
    document.getElementById('editPriority').value = task.priority;
    document.getElementById('editTime').value = task.time || '';
    document.getElementById('editStatus').value = task.status;
    
    // Store current date string for update
    document.getElementById('editModal').dataset.dateStr = dateStr;
    
    // Show modal
    document.getElementById('editModal').style.display = 'block';
}

// Update task
function updateTask() {
    const modal = document.getElementById('editModal');
    const dateStr = modal.dataset.dateStr;
    const taskId = parseInt(document.getElementById('editTaskId').value);
    
    const task = tasks[dateStr]?.find(t => t.id === taskId);
    if (task) {
        task.title = document.getElementById('editTitle').value.trim();
        task.description = document.getElementById('editDesc').value.trim();
        task.priority = document.getElementById('editPriority').value;
        task.time = document.getElementById('editTime').value;
        task.status = document.getElementById('editStatus').value;
        
        saveTasksToStorage();
        renderCalendar();
        renderTasks();
        
        // Close modal
        closeModal();
    }
}

// Close modal
function closeModal() {
    document.getElementById('editModal').style.display = 'none';
}

// Setup event listeners
function setupEventListeners() {
    // Previous month button
    document.getElementById('prevMonthBtn').addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });
    
    // Next month button
    document.getElementById('nextMonthBtn').addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });
    
    // Add task button
    document.getElementById('addTaskBtn').addEventListener('click', addTask);
    
    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentFilter = this.dataset.filter;
            renderTasks();
        });
    });
    
    // Close modal button
    document.querySelector('.close-btn').addEventListener('click', closeModal);
    
    // Click outside modal to close
    window.addEventListener('click', (e) => {
        if (e.target === document.getElementById('editModal')) {
            closeModal();
        }
    });
    
    // Update task button
    document.getElementById('updateTaskBtn').addEventListener('click', updateTask);
    
    // Enter key in task title
    document.getElementById('taskTitle').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addTask();
        }
    });
}