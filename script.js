document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const form = document.getElementById('todo-form');
    const input = document.getElementById('todo-input');
    const list = document.getElementById('todo-list');
    const emptyState = document.getElementById('empty-state');
    const emptyStateTitle = emptyState.querySelector('p');
    const emptyStateSubtitle = emptyState.querySelector('span');
    const dateDisplay = document.getElementById('date-display');
    const taskCounter = document.getElementById('task-counter');
    const clearCompletedBtn = document.getElementById('clear-completed');
    const filterBtns = document.querySelectorAll('.filter-btn');

    // State
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let currentFilter = 'all';

    // Initialize Base Data
    setDate();
    renderTasks();

    // Event Listeners
    form.addEventListener('submit', addTask);
    clearCompletedBtn.addEventListener('click', clearCompleted);

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTasks();
        });
    });

    function setDate() {
        const options = { weekday: 'long', month: 'short', day: 'numeric' };
        dateDisplay.textContent = new Date().toLocaleDateString('en-US', options);
    }

    function saveTasks(skipRender = false) {
        localStorage.setItem('tasks', JSON.stringify(tasks));
        updateStats();
        
        if (!skipRender) {
            renderTasks();
        }
    }

    function updateStats() {
        const completedCount = tasks.filter(t => t.completed).length;
        taskCounter.textContent = `${completedCount}/${tasks.length}`;
        
        if (completedCount > 0) {
            clearCompletedBtn.classList.remove('hidden');
        } else {
            clearCompletedBtn.classList.add('hidden');
        }
    }

    function toggleEmptyState(visibleCount) {
        if (visibleCount === 0) {
            emptyState.classList.add('active');
            if (currentFilter === 'completed') {
                emptyStateTitle.textContent = 'No completed tasks';
                emptyStateSubtitle.textContent = 'Get to work!';
            } else if (currentFilter === 'active') {
                emptyStateTitle.textContent = 'All caught up!';
                emptyStateSubtitle.textContent = 'No active tasks';
            } else {
                emptyStateTitle.textContent = 'All caught up!';
                emptyStateSubtitle.textContent = 'Add a task to get started';
            }
        } else {
            emptyState.classList.remove('active');
        }
    }

    function addTask(e) {
        e.preventDefault();
        const text = input.value.trim();
        
        if (text === '') return;

        const newTask = {
            id: Date.now().toString(),
            text: text,
            completed: false
        };

        tasks.unshift(newTask); // Add to beginning
        input.value = '';
        saveTasks(true); // Save without full re-render
        
        // Render the new task dynamically if it matches current filter
        if (currentFilter === 'all' || currentFilter === 'active') {
            const li = createTaskElement(newTask);
            list.prepend(li);
            toggleEmptyState(list.children.length);
        }
    }

    function createTaskElement(task) {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.dataset.id = task.id;

        const checkboxWrapper = document.createElement('label');
        checkboxWrapper.className = 'checkbox-wrapper';
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = task.completed;
        checkbox.addEventListener('change', () => toggleTask(task.id, li));

        const checkmark = document.createElement('div');
        checkmark.className = 'checkmark';
        checkmark.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
        `;

        checkboxWrapper.appendChild(checkbox);
        checkboxWrapper.appendChild(checkmark);

        const textSpan = document.createElement('span');
        textSpan.className = 'task-text';
        textSpan.textContent = task.text;
        textSpan.addEventListener('click', () => {
            checkbox.checked = !checkbox.checked;
            toggleTask(task.id, li);
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn';
        deleteBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 6h18"></path>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
        `;
        deleteBtn.addEventListener('click', () => deleteTask(task.id, li));

        li.appendChild(checkboxWrapper);
        li.appendChild(textSpan);
        li.appendChild(deleteBtn);

        return li;
    }

    function toggleTask(id, element) {
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            if (task.completed) {
                element.classList.add('completed');
            } else {
                element.classList.remove('completed');
            }
            
            saveTasks(true); // Save but skip full re-render
            
            // If the element no longer belongs in the filtered view, animate it out
            if ((currentFilter === 'active' && task.completed) || 
                (currentFilter === 'completed' && !task.completed)) {
                element.classList.add('deleting');
                setTimeout(() => {
                    element.remove();
                    toggleEmptyState(list.children.length);
                }, 300);
            }
        }
    }

    function deleteTask(id, element) {
        element.classList.add('deleting');
        
        // Wait for animation to finish
        setTimeout(() => {
            tasks = tasks.filter(t => t.id !== id);
            saveTasks(true);
            element.remove();
            toggleEmptyState(list.children.length);
        }, 300); // 300ms matches CSS animation duration
    }

    function clearCompleted() {
        const elements = list.querySelectorAll('.task-item.completed');
        elements.forEach(el => el.classList.add('deleting'));

        setTimeout(() => {
            tasks = tasks.filter(t => !t.completed);
            saveTasks(true);
            renderTasks();
        }, 300);
    }

    function renderTasks() {
        list.innerHTML = '';
        
        let filteredTasks = tasks;
        if (currentFilter === 'active') {
            filteredTasks = tasks.filter(t => !t.completed);
        } else if (currentFilter === 'completed') {
            filteredTasks = tasks.filter(t => t.completed);
        }

        filteredTasks.forEach(task => {
            list.appendChild(createTaskElement(task));
        });
        
        updateStats();
        toggleEmptyState(filteredTasks.length);
    }
});
