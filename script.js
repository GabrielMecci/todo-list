/**
 * Todo List - Aplicação JavaScript
 * 
 * Este arquivo contém toda a lógica da aplicação Todo List, incluindo:
 * - Gerenciamento de tarefas (CRUD) com campos adicionais
 * - Sistema de datas (início e prazo final)
 * - Sistema de busca por título
 * - Filtros avançados por status, dificuldade e prioridade
 * - Modal de visualização detalhada
 * - Estatísticas em tempo real
 * - Persistência local usando localStorage
 * - Interface responsiva e interativa
 */

// Classe principal da aplicação Todo List
class TodoList {
    /**
     * Construtor da classe TodoList
     * Inicializa a aplicação e configura os event listeners
     */
    constructor() {
        this.tasks = this.loadTasksFromStorage();
        this.currentFilter = 'all';
        this.currentDifficultyFilter = 'all';
        this.currentPriorityFilter = 'all';
        this.currentSearch = '';
        this.currentTask = null;
        this.init();
    }

    /**
     * Inicializa a aplicação
     * Configura event listeners e renderiza a interface inicial
     */
    init() {
        this.setupEventListeners();
        this.setDefaultDates();
        this.renderTasks();
        this.updateStats();
        this.showEmptyStateIfNeeded();
    }

    /**
     * Configura todos os event listeners da aplicação
     * Inclui listeners para adicionar tarefas, busca, filtros, modal e ações das tarefas
     */
    setupEventListeners() {
        // Event listener para adicionar nova tarefa
        const addTaskBtn = document.getElementById('addTask');
        const taskInput = document.getElementById('taskInput');

        addTaskBtn.addEventListener('click', () => this.addTask());
        taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addTask();
            }
        });

        // Event listener para expandir/colapsar campos de detalhes
        const toggleDetailsBtn = document.getElementById('toggleDetails');
        toggleDetailsBtn.addEventListener('click', () => this.toggleTaskDetails());

        // Event listeners para busca
        const searchInput = document.getElementById('searchInput');
        const clearSearchBtn = document.getElementById('clearSearch');
        
        searchInput.addEventListener('input', (e) => this.handleSearch(e.target.value));
        clearSearchBtn.addEventListener('click', () => this.clearSearch());

        // Event listeners para filtros de status
        const filterBtns = document.querySelectorAll('.filter-btn');
        filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setActiveFilter(e.target.dataset.filter);
            });
        });

        // Event listeners para filtros de dificuldade
        const difficultyFilterBtns = document.querySelectorAll('.difficulty-filter-btn');
        difficultyFilterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setActiveDifficultyFilter(e.target.dataset.difficulty);
            });
        });

        // Event listeners para filtros de prioridade
        const priorityFilterBtns = document.querySelectorAll('.priority-filter-btn');
        priorityFilterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setActivePriorityFilter(e.target.dataset.priority);
            });
        });

        // Event listener para limpar todos os filtros
        const clearAllFiltersBtn = document.getElementById('clearAllFilters');
        clearAllFiltersBtn.addEventListener('click', () => this.clearAllFilters());

        // Event listeners para o modal
        const modal = document.getElementById('taskModal');
        const closeModal = document.getElementById('closeModal');
        
        closeModal.addEventListener('click', () => this.closeModal());
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal();
            }
        });

        // Event listeners para ações do modal
        document.getElementById('editTaskBtn').addEventListener('click', () => this.editTaskFromModal());
        document.getElementById('toggleTaskBtn').addEventListener('click', () => this.toggleTaskFromModal());
        document.getElementById('deleteTaskBtn').addEventListener('click', () => this.deleteTaskFromModal());

        // Fechar modal com tecla ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.style.display === 'block') {
                this.closeModal();
            }
        });

        // Validação de datas
        const startDateInput = document.getElementById('taskStartDate');
        const dueDateInput = document.getElementById('taskDueDate');
        
        startDateInput.addEventListener('change', () => this.validateDates());
        dueDateInput.addEventListener('change', () => this.validateDates());
    }

    /**
     * Define datas padrão para os campos de data
     * Data de início como hoje e prazo final como daqui a 7 dias
     */
    setDefaultDates() {
        const today = new Date();
        const nextWeek = new Date(today);
        nextWeek.setDate(today.getDate() + 7);
        
        const startDateInput = document.getElementById('taskStartDate');
        const dueDateInput = document.getElementById('taskDueDate');
        
        startDateInput.value = this.formatDateForInput(today);
        dueDateInput.value = this.formatDateForInput(nextWeek);
    }

    /**
     * Valida se as datas estão corretas
     * A data de início deve ser menor ou igual à data de prazo
     */
    validateDates() {
        const startDateInput = document.getElementById('taskStartDate');
        const dueDateInput = document.getElementById('taskDueDate');
        
        const startDate = new Date(startDateInput.value);
        const dueDate = new Date(dueDateInput.value);
        
        if (startDate > dueDate) {
            dueDateInput.value = startDateInput.value;
            this.showNotification('A data de prazo deve ser igual ou posterior à data de início!', 'error');
        }
    }

    /**
     * Formata uma data para o formato de input HTML (YYYY-MM-DD)
     * @param {Date} date - Data a ser formatada
     * @returns {string} Data formatada
     */
    formatDateForInput(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    /**
     * Alterna a exibição dos campos de detalhes da tarefa
     * Expande ou colapsa a seção de descrição e dificuldade
     */
    toggleTaskDetails() {
        const taskDetails = document.getElementById('taskDetails');
        const toggleBtn = document.getElementById('toggleDetails');
        const isVisible = taskDetails.style.display !== 'none';

        if (isVisible) {
            taskDetails.style.display = 'none';
            toggleBtn.innerHTML = '<i class="fas fa-plus-circle"></i> Adicionar Detalhes';
            toggleBtn.classList.remove('btn-danger');
            toggleBtn.classList.add('btn-secondary');
        } else {
            taskDetails.style.display = 'block';
            toggleBtn.innerHTML = '<i class="fas fa-minus-circle"></i> Ocultar Detalhes';
            toggleBtn.classList.remove('btn-secondary');
            toggleBtn.classList.add('btn-danger');
        }
    }

    /**
     * Adiciona uma nova tarefa à lista
     * Valida o input e cria a tarefa com timestamp e campos adicionais
     */
    addTask() {
        const taskInput = document.getElementById('taskInput');
        const taskDescription = document.getElementById('taskDescription');
        const taskStartDate = document.getElementById('taskStartDate');
        const taskDueDate = document.getElementById('taskDueDate');
        const taskDifficulty = document.getElementById('taskDifficulty');
        const taskPriority = document.getElementById('taskPriority');
        
        const taskText = taskInput.value.trim();
        const description = taskDescription.value.trim();
        const startDate = taskStartDate.value;
        const dueDate = taskDueDate.value;
        const difficulty = taskDifficulty.value;
        const priority = taskPriority.value;

        if (!taskText) {
            this.showNotification('Por favor, digite uma tarefa válida!', 'error');
            return;
        }

        if (!startDate || !dueDate) {
            this.showNotification('Por favor, preencha as datas de início e prazo!', 'error');
            return;
        }

        if (taskText.length > 100) {
            this.showNotification('A tarefa deve ter no máximo 100 caracteres!', 'error');
            return;
        }

        const newTask = {
            id: Date.now(),
            text: taskText,
            description: description,
            startDate: startDate,
            dueDate: dueDate,
            difficulty: difficulty,
            priority: priority,
            completed: false,
            createdAt: new Date().toISOString(),
            completedAt: null
        };

        this.tasks.unshift(newTask);
        this.saveTasksToStorage();
        this.renderTasks();
        this.updateStats();
        this.showEmptyStateIfNeeded();

        // Limpa os campos e foca no input principal
        taskInput.value = '';
        taskDescription.value = '';
        this.setDefaultDates();
        taskDifficulty.value = 'medium';
        taskPriority.value = 'medium';
        taskInput.focus();

        // Colapsa os campos de detalhes
        this.toggleTaskDetails();

        this.showNotification('Tarefa adicionada com sucesso!', 'success');
    }

    /**
     * Remove uma tarefa da lista
     * @param {number} taskId - ID da tarefa a ser removida
     */
    removeTask(taskId) {
        const taskIndex = this.tasks.findIndex(task => task.id === taskId);
        if (taskIndex !== -1) {
            this.tasks.splice(taskIndex, 1);
            this.saveTasksToStorage();
            this.renderTasks();
            this.updateStats();
            this.showEmptyStateIfNeeded();
            this.showNotification('Tarefa removida com sucesso!', 'success');
        }
    }

    /**
     * Alterna o status de conclusão de uma tarefa
     * @param {number} taskId - ID da tarefa a ser alternada
     */
    toggleTaskCompletion(taskId) {
        const task = this.tasks.find(task => task.id === taskId);
        if (task) {
            task.completed = !task.completed;
            task.completedAt = task.completed ? new Date().toISOString() : null;
            this.saveTasksToStorage();
            this.renderTasks();
            this.updateStats();
            this.showNotification(
                task.completed ? 'Tarefa marcada como concluída!' : 'Tarefa marcada como pendente!',
                'success'
            );
        }
    }

    /**
     * Edita o texto de uma tarefa
     * @param {number} taskId - ID da tarefa a ser editada
     * @param {string} newText - Novo texto da tarefa
     */
    editTask(taskId, newText) {
        const task = this.tasks.find(task => task.id === taskId);
        if (task && newText.trim()) {
            task.text = newText.trim();
            this.saveTasksToStorage();
            this.renderTasks();
            this.showNotification('Tarefa editada com sucesso!', 'success');
        }
    }

    /**
     * Abre o modal com detalhes da tarefa
     * @param {Object} task - Tarefa a ser exibida no modal
     */
    openTaskModal(task) {
        this.currentTask = task;
        const modal = document.getElementById('taskModal');
        
        // Preenche os dados do modal
        document.getElementById('modalTaskText').textContent = task.text;
        document.getElementById('modalTaskDescription').textContent = task.description || '';
        document.getElementById('modalTaskStartDate').textContent = this.formatDate(task.startDate);
        document.getElementById('modalTaskDueDate').textContent = this.formatDate(task.dueDate);
        document.getElementById('modalTaskDifficulty').textContent = this.getDifficultyText(task.difficulty);
        document.getElementById('modalTaskDifficulty').className = `difficulty-badge ${task.difficulty}`;
        document.getElementById('modalTaskPriority').textContent = this.getPriorityText(task.priority);
        document.getElementById('modalTaskPriority').className = `priority-badge ${task.priority}`;
        document.getElementById('modalTaskCreatedAt').textContent = this.formatDate(task.createdAt);
        
        // Status da tarefa
        const statusElement = document.getElementById('modalTaskStatus');
        const dateElement = document.getElementById('modalTaskDate');
        
        if (task.completed) {
            statusElement.textContent = 'Concluída';
            statusElement.className = 'task-status completed';
            dateElement.textContent = `Concluída em: ${this.formatDate(task.completedAt)}`;
            
            // Mostra campo de data de conclusão
            const completedAtElement = document.getElementById('modalTaskCompletedAt');
            completedAtElement.style.display = 'block';
            completedAtElement.querySelector('span').textContent = this.formatDate(task.completedAt);
            
            // Atualiza botão de toggle
            document.getElementById('toggleTaskBtn').innerHTML = '<i class="fas fa-undo"></i> Marcar como Pendente';
            document.getElementById('toggleTaskBtn').className = 'btn btn-warning';
        } else {
            // Verifica se a tarefa está atrasada
            const isOverdue = this.isTaskOverdue(task);
            if (isOverdue) {
                statusElement.textContent = 'Atrasada';
                statusElement.className = 'task-status overdue';
            } else {
                statusElement.textContent = 'Pendente';
                statusElement.className = 'task-status pending';
            }
            
            dateElement.textContent = `Prazo: ${this.formatDate(task.dueDate)}`;
            
            // Esconde campo de data de conclusão
            document.getElementById('modalTaskCompletedAt').style.display = 'none';
            
            // Atualiza botão de toggle
            document.getElementById('toggleTaskBtn').innerHTML = '<i class="fas fa-check"></i> Marcar como Concluída';
            document.getElementById('toggleTaskBtn').className = 'btn btn-success';
        }
        
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden'; // Previne scroll da página
    }

    /**
     * Verifica se uma tarefa está atrasada
     * @param {Object} task - Tarefa a ser verificada
     * @returns {boolean} True se a tarefa estiver atrasada
     */
    isTaskOverdue(task) {
        if (task.completed) return false;
        
        const today = new Date();
        const dueDate = new Date(task.dueDate);
        dueDate.setHours(23, 59, 59); // Considera o dia inteiro
        
        return today > dueDate;
    }

    /**
     * Verifica se uma tarefa está próxima do prazo (urgente)
     * @param {Object} task - Tarefa a ser verificada
     * @returns {boolean} True se a tarefa estiver urgente
     */
    isTaskUrgent(task) {
        if (task.completed) return false;
        
        const today = new Date();
        const dueDate = new Date(task.dueDate);
        const diffTime = dueDate - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        return diffDays <= 3 && diffDays >= 0;
    }

    /**
     * Fecha o modal de detalhes da tarefa
     */
    closeModal() {
        const modal = document.getElementById('taskModal');
        modal.style.display = 'none';
        document.body.style.overflow = 'auto'; // Restaura scroll da página
        this.currentTask = null;
    }

    /**
     * Edita a tarefa a partir do modal
     */
    editTaskFromModal() {
        if (!this.currentTask) return;
        
        const newText = prompt('Editar tarefa:', this.currentTask.text);
        if (newText !== null && newText.trim() !== this.currentTask.text) {
            this.editTask(this.currentTask.id, newText);
            this.closeModal();
        }
    }

    /**
     * Alterna o status da tarefa a partir do modal
     */
    toggleTaskFromModal() {
        if (!this.currentTask) return;
        
        this.toggleTaskCompletion(this.currentTask.id);
        this.closeModal();
    }

    /**
     * Remove a tarefa a partir do modal
     */
    deleteTaskFromModal() {
        if (!this.currentTask) return;
        
        if (confirm('Tem certeza que deseja remover esta tarefa?')) {
            this.removeTask(this.currentTask.id);
            this.closeModal();
        }
    }

    /**
     * Define o filtro ativo de status e atualiza a interface
     * @param {string} filter - Filtro a ser aplicado ('all', 'pending', 'completed', 'overdue')
     */
    setActiveFilter(filter) {
        this.currentFilter = filter;
        
        // Atualiza botões de filtro de status
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.filter === filter) {
                btn.classList.add('active');
            }
        });

        this.renderTasks();
    }

    /**
     * Define o filtro ativo de dificuldade e atualiza a interface
     * @param {string} difficulty - Filtro de dificuldade a ser aplicado ('all', 'easy', 'medium', 'hard')
     */
    setActiveDifficultyFilter(difficulty) {
        this.currentDifficultyFilter = difficulty;
        
        // Atualiza botões de filtro de dificuldade
        document.querySelectorAll('.difficulty-filter-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.difficulty === difficulty) {
                btn.classList.add('active');
            }
        });

        this.renderTasks();
    }

    /**
     * Define o filtro ativo de prioridade e atualiza a interface
     * @param {string} priority - Filtro de prioridade a ser aplicado ('all', 'low', 'medium', 'high')
     */
    setActivePriorityFilter(priority) {
        this.currentPriorityFilter = priority;
        
        // Atualiza botões de filtro de prioridade
        document.querySelectorAll('.priority-filter-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.priority === priority) {
                btn.classList.add('active');
            }
        });

        this.renderTasks();
    }

    /**
     * Limpa todos os filtros e a busca
     */
    clearAllFilters() {
        // Reseta as variáveis de filtro
        this.currentFilter = 'all';
        this.currentDifficultyFilter = 'all';
        this.currentPriorityFilter = 'all';
        this.currentSearch = '';

        // Remove a classe 'active' de todos os botões de filtro
        document.querySelectorAll('.filter-btn, .difficulty-filter-btn, .priority-filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });

        // Ativa especificamente os botões "Todas" de cada categoria
        const allStatusBtn = document.querySelector('.filter-btn[data-filter="all"]');
        const allDifficultyBtn = document.querySelector('.difficulty-filter-btn[data-difficulty="all"]');
        const allPriorityBtn = document.querySelector('.priority-filter-btn[data-priority="all"]');

        if (allStatusBtn) allStatusBtn.classList.add('active');
        if (allDifficultyBtn) allDifficultyBtn.classList.add('active');
        if (allPriorityBtn) allPriorityBtn.classList.add('active');

        // Limpa o campo de busca
        const searchInput = document.getElementById('searchInput');
        const clearSearchBtn = document.getElementById('clearSearch');
        const searchInfo = document.getElementById('searchInfo');

        if (searchInput) searchInput.value = '';
        if (clearSearchBtn) clearSearchBtn.style.display = 'none';
        if (searchInfo) searchInfo.style.display = 'none';

        // Re-renderiza as tarefas e atualiza estatísticas
        this.renderTasks();
        this.updateStats();
        this.showEmptyStateIfNeeded();
        
        this.showNotification('Todos os filtros foram limpos!', 'success');
    }

    /**
     * Manipula a busca por título
     * @param {string} searchTerm - Termo de busca
     */
    handleSearch(searchTerm) {
        this.currentSearch = searchTerm.toLowerCase().trim();
        
        // Mostra/esconde botão de limpar busca
        const clearSearchBtn = document.getElementById('clearSearch');
        const searchInfo = document.getElementById('searchInfo');
        
        if (this.currentSearch) {
            clearSearchBtn.style.display = 'block';
            searchInfo.style.display = 'block';
        } else {
            clearSearchBtn.style.display = 'none';
            searchInfo.style.display = 'none';
        }

        this.renderTasks();
        this.updateSearchInfo();
    }

    /**
     * Limpa a busca
     */
    clearSearch() {
        this.currentSearch = '';
        document.getElementById('searchInput').value = '';
        document.getElementById('clearSearch').style.display = 'none';
        document.getElementById('searchInfo').style.display = 'none';
        this.renderTasks();
    }

    /**
     * Atualiza as informações de busca
     */
    updateSearchInfo() {
        const filteredTasks = this.getFilteredTasks();
        const searchResultsCount = document.getElementById('searchResultsCount');
        searchResultsCount.textContent = filteredTasks.length;
    }

    /**
     * Filtra as tarefas baseado nos filtros ativos e busca
     * @returns {Array} Array de tarefas filtradas
     */
    getFilteredTasks() {
        let filteredTasks = this.tasks;

        // Filtro por status
        switch (this.currentFilter) {
            case 'pending':
                filteredTasks = filteredTasks.filter(task => !task.completed);
                break;
            case 'completed':
                filteredTasks = filteredTasks.filter(task => task.completed);
                break;
            case 'overdue':
                filteredTasks = filteredTasks.filter(task => !task.completed && this.isTaskOverdue(task));
                break;
        }

        // Filtro por dificuldade
        if (this.currentDifficultyFilter !== 'all') {
            filteredTasks = filteredTasks.filter(task => task.difficulty === this.currentDifficultyFilter);
        }

        // Filtro por prioridade
        if (this.currentPriorityFilter !== 'all') {
            filteredTasks = filteredTasks.filter(task => task.priority === this.currentPriorityFilter);
        }

        // Filtro por busca (título)
        if (this.currentSearch) {
            filteredTasks = filteredTasks.filter(task => 
                task.text.toLowerCase().includes(this.currentSearch) ||
                (task.description && task.description.toLowerCase().includes(this.currentSearch))
            );
        }

        return filteredTasks;
    }

    /**
     * Renderiza todas as tarefas na interface
     * Cria elementos DOM dinamicamente para cada tarefa
     */
    renderTasks() {
        const tasksList = document.getElementById('tasksList');
        const filteredTasks = this.getFilteredTasks();

        tasksList.innerHTML = '';

        if (filteredTasks.length === 0) {
            this.showNoResultsState();
        } else {
            filteredTasks.forEach(task => {
                const taskElement = this.createTaskElement(task);
                tasksList.appendChild(taskElement);
            });
        }

        this.updateSearchInfo();
    }

    /**
     * Mostra o estado de nenhum resultado encontrado
     */
    showNoResultsState() {
        const emptyState = document.getElementById('emptyState');
        const noResultsState = document.getElementById('noResultsState');
        const tasksList = document.getElementById('tasksList');
        
        if (this.tasks.length === 0) {
            emptyState.style.display = 'block';
            noResultsState.style.display = 'none';
            tasksList.style.display = 'none';
        } else {
            emptyState.style.display = 'none';
            noResultsState.style.display = 'block';
            tasksList.style.display = 'none';
        }
    }

    /**
     * Verifica se deve exibir o estado vazio
     * Mostra mensagem quando não há tarefas
     */
    showEmptyStateIfNeeded() {
        const emptyState = document.getElementById('emptyState');
        const noResultsState = document.getElementById('noResultsState');
        const tasksList = document.getElementById('tasksList');
        
        if (this.tasks.length === 0) {
            emptyState.style.display = 'block';
            noResultsState.style.display = 'none';
            tasksList.style.display = 'none';
        } else {
            emptyState.style.display = 'none';
            noResultsState.style.display = 'none';
            tasksList.style.display = 'block';
        }
    }

    /**
     * Cria um elemento DOM para uma tarefa específica
     * @param {Object} task - Objeto da tarefa
     * @returns {HTMLElement} Elemento DOM da tarefa
     */
    createTaskElement(task) {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.dataset.taskId = task.id;

        // Adiciona classes para tarefas atrasadas e urgentes
        if (!task.completed) {
            if (this.isTaskOverdue(task)) {
                li.classList.add('overdue');
            } else if (this.isTaskUrgent(task)) {
                li.classList.add('urgent');
            }
        }

        const checkbox = document.createElement('div');
        checkbox.className = `task-checkbox ${task.completed ? 'checked' : ''}`;
        checkbox.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleTaskCompletion(task.id);
        });
        
        if (task.completed) {
            checkbox.innerHTML = '<i class="fas fa-check"></i>';
        }

        const taskContent = document.createElement('div');
        taskContent.className = 'task-content';

        const taskText = document.createElement('div');
        taskText.className = 'task-text';
        taskText.textContent = task.text;

        const taskDate = document.createElement('div');
        taskDate.className = 'task-date';
        taskDate.textContent = this.formatDate(task.createdAt);

        // Adiciona informações do período
        const taskPeriod = document.createElement('div');
        taskPeriod.className = 'task-period';
        
        const startDateSpan = document.createElement('span');
        startDateSpan.className = 'period-item';
        startDateSpan.innerHTML = `<strong>Início:</strong> ${this.formatDate(task.startDate)}`;
        
        const dueDateSpan = document.createElement('span');
        dueDateSpan.className = 'period-item';
        dueDateSpan.innerHTML = `<strong>Prazo:</strong> ${this.formatDate(task.dueDate)}`;
        
        taskPeriod.appendChild(startDateSpan);
        taskPeriod.appendChild(dueDateSpan);

        // Adiciona badges de dificuldade e prioridade
        const taskBadges = document.createElement('div');
        taskBadges.className = 'task-badges';
        
        const difficultyBadge = document.createElement('span');
        difficultyBadge.className = `difficulty-badge ${task.difficulty}`;
        difficultyBadge.textContent = this.getDifficultyText(task.difficulty);
        
        const priorityBadge = document.createElement('span');
        priorityBadge.className = `priority-badge ${task.priority}`;
        priorityBadge.textContent = this.getPriorityText(task.priority);
        
        taskBadges.appendChild(difficultyBadge);
        taskBadges.appendChild(priorityBadge);

        taskContent.appendChild(taskText);
        taskContent.appendChild(taskDate);
        taskContent.appendChild(taskPeriod);
        taskContent.appendChild(taskBadges);

        const taskActions = document.createElement('div');
        taskActions.className = 'task-actions';

        // Botão de visualizar detalhes
        const viewBtn = document.createElement('button');
        viewBtn.className = 'btn btn-secondary';
        viewBtn.innerHTML = '<i class="fas fa-eye"></i>';
        viewBtn.title = 'Ver detalhes';
        viewBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.openTaskModal(task);
        });

        // Botão de editar
        const editBtn = document.createElement('button');
        editBtn.className = 'btn btn-secondary';
        editBtn.innerHTML = '<i class="fas fa-edit"></i>';
        editBtn.title = 'Editar tarefa';
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.showEditDialog(task);
        });

        // Botão de remover
        const removeBtn = document.createElement('button');
        removeBtn.className = 'btn btn-danger';
        removeBtn.innerHTML = '<i class="fas fa-trash"></i>';
        removeBtn.title = 'Remover tarefa';
        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.removeTask(task.id);
        });

        taskActions.appendChild(viewBtn);
        taskActions.appendChild(editBtn);
        taskActions.appendChild(removeBtn);

        li.appendChild(checkbox);
        li.appendChild(taskContent);
        li.appendChild(taskActions);

        // Adiciona evento de clique para abrir o modal
        li.addEventListener('click', () => this.openTaskModal(task));

        return li;
    }

    /**
     * Exibe um diálogo para editar uma tarefa
     * @param {Object} task - Tarefa a ser editada
     */
    showEditDialog(task) {
        const newText = prompt('Editar tarefa:', task.text);
        if (newText !== null && newText.trim() !== task.text) {
            this.editTask(task.id, newText);
        }
    }

    /**
     * Atualiza as estatísticas na interface
     * Calcula total, pendentes, concluídas e atrasadas
     */
    updateStats() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(task => task.completed).length;
        const pendingTasks = totalTasks - completedTasks;
        const overdueTasks = this.tasks.filter(task => !task.completed && this.isTaskOverdue(task)).length;

        // Atualiza estatísticas principais
        document.getElementById('totalTasks').textContent = totalTasks;
        document.getElementById('completedTasks').textContent = completedTasks;
        document.getElementById('pendingTasks').textContent = pendingTasks;
        document.getElementById('overdueTasks').textContent = overdueTasks;

        // Atualiza estatísticas do header
        const headerTotalTasks = document.getElementById('headerTotalTasks');
        const headerCompletedTasks = document.getElementById('headerCompletedTasks');
        
        if (headerTotalTasks) headerTotalTasks.textContent = totalTasks;
        if (headerCompletedTasks) headerCompletedTasks.textContent = completedTasks;

        // Atualiza contador de tarefas na seção de tarefas
        const tasksCount = document.getElementById('tasksCount');
        if (tasksCount) {
            const filteredTasks = this.getFilteredTasks();
            tasksCount.textContent = filteredTasks.length;
        }
    }

    /**
     * Retorna o texto da dificuldade em português
     * @param {string} difficulty - Valor da dificuldade
     * @returns {string} Texto da dificuldade
     */
    getDifficultyText(difficulty) {
        const difficultyMap = {
            'easy': 'Fácil',
            'medium': 'Médio',
            'hard': 'Difícil'
        };
        return difficultyMap[difficulty] || 'Médio';
    }

    /**
     * Retorna o texto da prioridade em português
     * @param {string} priority - Valor da prioridade
     * @returns {string} Texto da prioridade
     */
    getPriorityText(priority) {
        const priorityMap = {
            'low': 'Baixa',
            'medium': 'Média',
            'high': 'Alta'
        };
        return priorityMap[priority] || 'Média';
    }

    /**
     * Formata uma data para exibição amigável
     * @param {string} dateString - String ISO da data
     * @returns {string} Data formatada
     */
    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
            return 'Hoje';
        } else if (diffDays === 2) {
            return 'Ontem';
        } else if (diffDays <= 7) {
            return `${diffDays - 1} dias atrás`;
        } else {
            return date.toLocaleDateString('pt-BR');
        }
    }

    /**
     * Exibe uma notificação para o usuário
     * @param {string} message - Mensagem a ser exibida
     * @param {string} type - Tipo da notificação ('success', 'error', 'info')
     */
    showNotification(message, type = 'info') {
        // Remove notificações existentes
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notification => notification.remove());

        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;

        // Estilos da notificação
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '15px 20px',
            borderRadius: '8px',
            color: 'white',
            fontWeight: '600',
            zIndex: '1000',
            animation: 'slideInRight 0.3s ease',
            maxWidth: '300px',
            wordWrap: 'break-word'
        });

        // Cores baseadas no tipo
        const colors = {
            success: '#28a745',
            error: '#dc3545',
            info: '#17a2b8'
        };

        notification.style.backgroundColor = colors[type] || colors.info;

        document.body.appendChild(notification);

        // Remove a notificação após 3 segundos
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    /**
     * Salva as tarefas no localStorage
     * Persiste os dados localmente no navegador
     */
    saveTasksToStorage() {
        try {
            localStorage.setItem('todoListTasks', JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Erro ao salvar tarefas:', error);
            this.showNotification('Erro ao salvar tarefas!', 'error');
        }
    }

    /**
     * Carrega as tarefas do localStorage
     * @returns {Array} Array de tarefas carregadas ou array vazio se não houver dados
     */
    loadTasksFromStorage() {
        try {
            const storedTasks = localStorage.getItem('todoListTasks');
            if (storedTasks) {
                const tasks = JSON.parse(storedTasks);
                // Adiciona campos padrão para tarefas antigas
                return tasks.map(task => ({
                    description: task.description || '',
                    startDate: task.startDate || this.formatDateForInput(new Date()),
                    dueDate: task.dueDate || this.formatDateForInput(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
                    difficulty: task.difficulty || 'medium',
                    priority: task.priority || 'medium',
                    ...task
                }));
            }
            return [];
        } catch (error) {
            console.error('Erro ao carregar tarefas:', error);
            return [];
        }
    }

    /**
     * Limpa todas as tarefas da lista
     * Útil para resetar a aplicação
     */
    clearAllTasks() {
        if (confirm('Tem certeza que deseja remover todas as tarefas? Esta ação não pode ser desfeita.')) {
            this.tasks = [];
            this.saveTasksToStorage();
            this.renderTasks();
            this.updateStats();
            this.showEmptyStateIfNeeded();
            this.showNotification('Todas as tarefas foram removidas!', 'success');
        }
    }
}

// Adiciona estilos CSS para as notificações
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(notificationStyles);

// Inicializa a aplicação quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
    new TodoList();
});

// Adiciona funcionalidade de limpar todas as tarefas (opcional)
// Pode ser chamada via console: todoList.clearAllTasks()
window.todoList = null;
document.addEventListener('DOMContentLoaded', () => {
    window.todoList = new TodoList();
});

