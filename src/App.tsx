import { useState, useEffect } from 'react';
import { Plus, X, Calendar, List, CheckSquare, FileText, User } from 'lucide-react';
import localStorageService from './services/storageService';

interface Task {
  id: number;
  name: string;
  description?: string;
  responsible?: string;
  dueDate?: string;
}

interface Project {
  id: number;
  name: string;
  todoTasks: Task[];
  doingTasks: Task[];
}

// Utility functions
const isTaskOverdue = (dueDate?: string): boolean => {
  if (!dueDate) return false;
  return new Date(dueDate) < new Date();
};

const isTaskDueSoon = (dueDate?: string): boolean => {
  if (!dueDate) return false;
  const today = new Date();
  const due = new Date(dueDate);
  const diffTime = due.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays <= 3 && diffDays > 0;
};

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('pt-BR');
};

const App = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [newProjectName, setNewProjectName] = useState<string>('');
  const [showNewProjectForm, setShowNewProjectForm] = useState<boolean>(false);
  const [showTaskModal, setShowTaskModal] = useState<boolean>(false);
  const [taskModalType, setTaskModalType] = useState<'todo' | 'doing'>('todo');
  const [taskForm, setTaskForm] = useState({
    name: '',
    description: '',
    responsible: '',
    dueDate: ''
  });
  const [showTaskDetailsModal, setShowTaskDetailsModal] = useState<boolean>(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [selectedTaskType, setSelectedTaskType] = useState<'todo' | 'doing'>('todo');
  const [draggedTask, setDraggedTask] = useState<{ task: Task; sourceType: 'todo' | 'doing' } | null>(null);

  // Initialize app and load projects from localStorage
  useEffect(() => {
    const initializeApp = async () => {
      try {
        const storedProjects = await localStorageService.getProjects();
        if (storedProjects.length > 0) {
          setProjects(storedProjects);
          console.log(`🔄 Loaded ${storedProjects.length} projects from localStorage`);
        }
      } catch (error) {
        console.error('Error loading projects:', error);
      }
    };
    
    initializeApp();
  }, []);
  
  // Save projects to localStorage whenever projects state changes
  useEffect(() => {
    const saveProjects = async () => {
      if (projects.length > 0) {
        await localStorageService.storeProjects(projects);
      }
    };
    
    saveProjects();
  }, [projects]);

  // Função para adicionar novo projeto
  const addProject = async () => {
    if (newProjectName.trim()) {
      const newProject: Project = {
        id: Date.now(),
        name: newProjectName.trim(),
        todoTasks: [],
        doingTasks: []
      };
      
      const updatedProjects = [...projects, newProject];
      setProjects(updatedProjects);
      setActiveProject(newProject);
      setNewProjectName('');
      setShowNewProjectForm(false);
    }
  };

  // Função para abrir modal de tarefa
  const openTaskModal = (listType: 'todo' | 'doing') => {
    setTaskModalType(listType);
    setShowTaskModal(true);
  };

  // Função para fechar modal e limpar form
  const closeTaskModal = () => {
    setShowTaskModal(false);
    setTaskForm({
      name: '',
      description: '',
      responsible: '',
      dueDate: ''
    });
  };

  // Função para abrir modal de detalhes da tarefa
  const openTaskDetailsModal = (task: Task, taskType: 'todo' | 'doing') => {
    setSelectedTask(task);
    setSelectedTaskType(taskType);
    setShowTaskDetailsModal(true);
  };

  // Função para fechar modal de detalhes
  const closeTaskDetailsModal = () => {
    setShowTaskDetailsModal(false);
    setSelectedTask(null);
  };

  // Funções de drag and drop
  const handleDragStart = (e: React.DragEvent, task: Task, sourceType: 'todo' | 'doing') => {
    setDraggedTask({ task, sourceType });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetType: 'todo' | 'doing') => {
    e.preventDefault();
    
    if (!draggedTask || !activeProject || draggedTask.sourceType === targetType) {
      setDraggedTask(null);
      return;
    }

    const { task, sourceType } = draggedTask;
    
    const updatedProjects = projects.map(project => {
      if (project.id === activeProject.id) {
        const updatedProject = { ...project };
        
        // Remove da lista de origem
        if (sourceType === 'todo') {
          updatedProject.todoTasks = project.todoTasks.filter(t => t.id !== task.id);
        } else {
          updatedProject.doingTasks = project.doingTasks.filter(t => t.id !== task.id);
        }
        
        // Adiciona na lista de destino
        if (targetType === 'todo') {
          updatedProject.todoTasks = [...updatedProject.todoTasks, task];
        } else {
          updatedProject.doingTasks = [...updatedProject.doingTasks, task];
        }
        
        setActiveProject(updatedProject);
        return updatedProject;
      }
      return project;
    });
    
    setProjects(updatedProjects);
    setDraggedTask(null);
  };

  // Função para adicionar tarefa
  const addTask = () => {
    if (taskForm.name.trim() && activeProject) {
      const updatedProjects = projects.map(project => {
        if (project.id === activeProject.id) {
          const updatedProject = { ...project };
          const newTask: Task = {
            id: Date.now(),
            name: taskForm.name.trim(),
            description: taskForm.description.trim() || undefined,
            responsible: taskForm.responsible.trim() || undefined,
            dueDate: taskForm.dueDate || undefined
          };
          if (taskModalType === 'todo') {
            updatedProject.todoTasks = [...project.todoTasks, newTask];
          } else {
            updatedProject.doingTasks = [...project.doingTasks, newTask];
          }
          setActiveProject(updatedProject);
          return updatedProject;
        }
        return project;
      });
      setProjects(updatedProjects);
      closeTaskModal();
    }
  };

  // Função para remover tarefa
  const removeTask = (listType: 'todo' | 'doing', taskId: number) => {
    if (!activeProject) return;
    
    const updatedProjects = projects.map(project => {
      if (project.id === activeProject.id) {
        const updatedProject = { ...project };
        if (listType === 'todo') {
          updatedProject.todoTasks = project.todoTasks.filter(task => task.id !== taskId);
        } else {
          updatedProject.doingTasks = project.doingTasks.filter(task => task.id !== taskId);
        }
        setActiveProject(updatedProject);
        return updatedProject;
      }
      return project;
    });
    setProjects(updatedProjects);
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Barra Lateral */}
      <div className="w-80 bg-white shadow-lg border-r border-gray-200">
        {/* Header da Sidebar */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Calendar className="text-blue-600" />
              Projetos
            </h1>
          </div>
        </div>

        {/* Botão Adicionar Projeto */}
        <div className="p-4 border-b border-gray-100">
          {!showNewProjectForm ? (
            <button
              onClick={() => setShowNewProjectForm(true)}
              className="w-full flex items-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus size={20} />
              Novo Projeto
            </button>
          ) : (
            <div className="space-y-2">
              <input
                type="text"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="Nome do projeto"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                onKeyPress={(e) => e.key === 'Enter' && addProject()}
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={addProject}
                  className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Adicionar
                </button>
                <button
                  onClick={() => {
                    setShowNewProjectForm(false);
                    setNewProjectName('');
                  }}
                  className="flex-1 px-3 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Lista de Projetos */}
        <div className="flex-1 overflow-y-auto p-4">
          {projects.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <List size={48} className="mx-auto mb-4 text-gray-300" />
              <p>Nenhum projeto ainda.</p>
              <p className="text-sm">Crie seu primeiro projeto!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {projects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => setActiveProject(project)}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${activeProject?.id === project.id
                    ? 'bg-blue-100 text-blue-800 border border-blue-300'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                >
                  <div className="font-medium">{project.name}</div>
                  <div className="text-sm opacity-75 mt-1">
                    {project.todoTasks.length + project.doingTasks.length} tarefa(s)
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Área Central */}
      <div className="flex-1 flex flex-col">
        {!activeProject ? (
          // Estado vazio
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <CheckSquare size={80} className="mx-auto mb-6 text-gray-300" />
              <h2 className="text-2xl font-semibold text-gray-600 mb-2">
                Bem-vindo ao Gerenciador de Projetos
              </h2>
              <p className="text-gray-500 mb-6">
                Selecione um projeto da barra lateral ou crie um novo para começar.
              </p>
            </div>
          </div>
        ) : (
          // Projeto ativo
          <>
            {/* Header do Projeto */}
            <div className="bg-white border-b border-gray-200 px-8 py-6">
              <h2 className="text-3xl font-bold text-gray-800">{activeProject.name}</h2>
              <p className="text-gray-600 mt-2">
                Gerencie suas tarefas organizando-as entre "Todo" e "Doing"
              </p>
            </div>

            {/* Listas de Tarefas */}
            <div className="flex-1 p-8">
              <div className="grid grid-cols-2 gap-8 h-full">
                {/* Lista Todo */}
                <div 
                  className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col"
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, 'todo')}
                >
                  <div className="p-6 border-b border-gray-100">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                        <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                        Todo
                      </h3>
                      <button
                        onClick={() => openTaskModal('todo')}
                        className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Plus size={20} />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 p-6 overflow-y-auto min-h-[200px]">
                    {activeProject.todoTasks.length === 0 ? (
                      <div className="text-center py-8 text-gray-400 h-full flex flex-col justify-center">
                        <p>Nenhuma tarefa ainda</p>
                        <p className="text-sm">Clique no + para adicionar</p>
                        <p className="text-xs mt-2 opacity-75">Ou arraste uma tarefa da lista "Doing"</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {activeProject.todoTasks.map((task) => (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, task, 'todo')}
                            className="bg-red-50 border border-red-200 rounded-lg p-3 group hover:shadow-sm transition-all cursor-move hover:cursor-pointer"
                            onClick={() => {
                              // Se não está sendo arrastado, abre o modal
                              if (!draggedTask) {
                                openTaskDetailsModal(task, 'todo');
                              }
                            }}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <span className="text-gray-800 font-medium">{task.name}</span>
                                {task.description && (
                                  <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                                    {task.description}
                                  </p>
                                )}
                                <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                                  {task.responsible && (
                                    <div className="flex items-center gap-1">
                                      <User size={12} />
                                      <span>{task.responsible}</span>
                                    </div>
                                  )}
                                  {task.dueDate && (
                                    <div className={`flex items-center gap-1 ${
                                      isTaskOverdue(task.dueDate)
                                        ? 'text-red-600 font-medium'
                                        : isTaskDueSoon(task.dueDate)
                                        ? 'text-orange-600 font-medium'
                                        : 'text-gray-500'
                                    }`}>
                                      <Calendar size={12} />
                                      <span>{formatDate(task.dueDate)}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeTask('todo', task.id);
                                }}
                                className="opacity-0 group-hover:opacity-100 p-1 text-red-600 hover:bg-red-200 rounded transition-all ml-2"
                              >
                                <X size={16} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Lista Doing */}
                <div 
                  className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col"
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, 'doing')}
                >
                  <div className="p-6 border-b border-gray-100">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                        <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                        Doing
                      </h3>
                      <button
                        onClick={() => openTaskModal('doing')}
                        className="p-2 text-gray-600 hover:text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors"
                      >
                        <Plus size={20} />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 p-6 overflow-y-auto min-h-[200px]">
                    {activeProject.doingTasks.length === 0 ? (
                      <div className="text-center py-8 text-gray-400 h-full flex flex-col justify-center">
                        <p>Nenhuma tarefa ainda</p>
                        <p className="text-sm">Clique no + para adicionar</p>
                        <p className="text-xs mt-2 opacity-75">Ou arraste uma tarefa da lista "Todo"</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {activeProject.doingTasks.map((task) => (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, task, 'doing')}
                            className={`border rounded-lg p-4 group hover:shadow-sm transition-all cursor-move hover:cursor-pointer ${isTaskOverdue(task.dueDate)
                              ? 'bg-red-100 border-red-300'
                              : isTaskDueSoon(task.dueDate)
                                ? 'bg-orange-50 border-orange-200'
                                : 'bg-yellow-50 border-yellow-200'
                              }`}
                            onClick={() => {
                              // Se não está sendo arrastado, abre o modal
                              if (!draggedTask) {
                                openTaskDetailsModal(task, 'doing');
                              }
                            }}
                          >
                            <div className="flex items-start justify-between mb-2">
                              <h4 className="font-semibold text-gray-800 flex-1">{task.name}</h4>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeTask('doing', task.id);
                                }}
                                className="opacity-0 group-hover:opacity-100 p-1 text-yellow-600 hover:bg-yellow-200 rounded transition-all"
                              >
                                <X size={16} />
                              </button>
                            </div>

                            {task.description && (
                              <div className="mb-2">
                                <p className="text-sm text-gray-600 flex items-start gap-1 line-clamp-2">
                                  <FileText size={14} className="mt-0.5 flex-shrink-0" />
                                  {task.description}
                                </p>
                              </div>
                            )}

                            <div className="flex items-center justify-between text-xs text-gray-500">
                              {task.responsible && (
                                <div className="flex items-center gap-1">
                                  <User size={12} />
                                  <span>{task.responsible}</span>
                                </div>
                              )}

                              {task.dueDate && (
                                <div className={`flex items-center gap-1 ${isTaskOverdue(task.dueDate)
                                  ? 'text-red-600 font-medium'
                                  : isTaskDueSoon(task.dueDate)
                                    ? 'text-orange-600 font-medium'
                                    : 'text-gray-500'
                                  }`}>
                                  <Calendar size={12} />
                                  <span>{formatDate(task.dueDate)}</span>
                                  {isTaskOverdue(task.dueDate) && (
                                    <span className="text-red-600 font-bold">!</span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal para adicionar tarefa */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4">
            {/* Header do Modal */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-800">
                  Adicionar tarefa - {taskModalType === 'todo' ? 'Todo' : 'Doing'}
                </h3>
                <button
                  onClick={closeTaskModal}
                  className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Formulário */}
            <div className="p-6 space-y-4">
              {/* Nome da tarefa */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nome da tarefa *
                </label>
                <input
                  type="text"
                  value={taskForm.name}
                  onChange={(e) => setTaskForm({ ...taskForm, name: e.target.value })}
                  placeholder="Digite o nome da tarefa"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              {/* Descrição */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Descrição
                </label>
                <textarea
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  placeholder="Descreva os detalhes da tarefa..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>

              {/* Responsável */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Responsável
                </label>
                <input
                  type="text"
                  value={taskForm.responsible}
                  onChange={(e) => setTaskForm({ ...taskForm, responsible: e.target.value })}
                  placeholder="Nome da pessoa responsável"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Data de conclusão */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Data para conclusão
                </label>
                <input
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Botão de adicionar */}
            <div className="p-6 border-t border-gray-200">
              <button
                onClick={addTask}
                disabled={!taskForm.name.trim()}
                className="w-full px-4 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                <Plus size={20} />
                Adicionar Tarefa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para visualizar detalhes da tarefa */}
      {showTaskDetailsModal && selectedTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4">
            {/* Header do Modal */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-800">
                  Detalhes da Tarefa - {selectedTaskType === 'todo' ? 'Todo' : 'Doing'}
                </h3>
                <button
                  onClick={closeTaskDetailsModal}
                  className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Conteúdo */}
            <div className="p-6 space-y-6">
              {/* Nome da tarefa */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nome da tarefa
                </label>
                <div className="px-4 py-3 bg-gray-50 rounded-lg border">
                  <p className="text-gray-900 font-medium">{selectedTask.name}</p>
                </div>
              </div>

              {/* Descrição */}
              {selectedTask.description && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Descrição
                  </label>
                  <div className="px-4 py-3 bg-gray-50 rounded-lg border">
                    <p className="text-gray-700 whitespace-pre-wrap">{selectedTask.description}</p>
                  </div>
                </div>
              )}

              {/* Responsável */}
              {selectedTask.responsible && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Responsável
                  </label>
                  <div className="px-4 py-3 bg-gray-50 rounded-lg border flex items-center gap-2">
                    <User size={16} className="text-gray-500" />
                    <p className="text-gray-700">{selectedTask.responsible}</p>
                  </div>
                </div>
              )}

              {/* Data de conclusão */}
              {selectedTask.dueDate && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Data para conclusão
                  </label>
                  <div className={`px-4 py-3 rounded-lg border flex items-center gap-2 ${
                    isTaskOverdue(selectedTask.dueDate)
                      ? 'bg-red-50 border-red-200'
                      : isTaskDueSoon(selectedTask.dueDate)
                      ? 'bg-orange-50 border-orange-200'
                      : 'bg-gray-50'
                  }`}>
                    <Calendar size={16} className={`${
                      isTaskOverdue(selectedTask.dueDate)
                        ? 'text-red-500'
                        : isTaskDueSoon(selectedTask.dueDate)
                        ? 'text-orange-500'
                        : 'text-gray-500'
                    }`} />
                    <p className={`${
                      isTaskOverdue(selectedTask.dueDate)
                        ? 'text-red-700 font-medium'
                        : isTaskDueSoon(selectedTask.dueDate)
                        ? 'text-orange-700 font-medium'
                        : 'text-gray-700'
                    }`}>
                      {formatDate(selectedTask.dueDate)}
                      {isTaskOverdue(selectedTask.dueDate) && (
                        <span className="ml-2 text-red-600 font-bold">• Atrasada!</span>
                      )}
                      {isTaskDueSoon(selectedTask.dueDate) && !isTaskOverdue(selectedTask.dueDate) && (
                        <span className="ml-2 text-orange-600 font-medium">• Vence em breve</span>
                      )}
                    </p>
                  </div>
                </div>
              )}

              {/* Status da tarefa */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <div className="px-4 py-3 bg-gray-50 rounded-lg border flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${
                    selectedTaskType === 'todo' ? 'bg-red-500' : 'bg-yellow-500'
                  }`}></div>
                  <p className="text-gray-700 font-medium">
                    {selectedTaskType === 'todo' ? 'Para Fazer (Todo)' : 'Fazendo (Doing)'}
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-gray-200">
              <button
                onClick={closeTaskDetailsModal}
                className="w-full px-4 py-2 bg-gray-600 text-white font-medium rounded-lg hover:bg-gray-700 transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
