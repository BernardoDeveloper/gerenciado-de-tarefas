// Local storage keys
const PROJECTS_STORAGE_KEY = 'manage-projects-data';
const PROJECT_COUNTER_KEY = 'manage-projects-counter';

// Project interface (matching the one from App.tsx)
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

class LocalStorageService {
  // Check localStorage availability
  async connect(): Promise<boolean> {
    try {
      if (typeof Storage !== 'undefined') {
        console.log('✅ LocalStorage available');
        return true;
      } else {
        console.log('❌ LocalStorage not supported');
        return false;
      }
    } catch (error) {
      console.error('❌ Error checking localStorage:', error);
      return false;
    }
  }

  // Store a single project in localStorage
  async storeProject(project: Project): Promise<boolean> {
    try {
      const projects = await this.getProjects();
      const existingIndex = projects.findIndex(p => p.id === project.id);
      
      if (existingIndex >= 0) {
        projects[existingIndex] = project;
      } else {
        projects.push(project);
      }
      
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
      console.log(`📝 Project "${project.name}" stored in localStorage`);
      return true;
    } catch (error) {
      console.error('Error storing project:', error);
      return false;
    }
  }

  // Store multiple projects in localStorage
  async storeProjects(projects: Project[]): Promise<boolean> {
    try {
      if (projects.length === 0) {
        return true;
      }

      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
      console.log(`📝 ${projects.length} projects stored in localStorage`);
      return true;
    } catch (error) {
      console.error('Error storing projects:', error);
      return false;
    }
  }

  // Get all projects from localStorage
  async getProjects(): Promise<Project[]> {
    try {
      const storedProjects = localStorage.getItem(PROJECTS_STORAGE_KEY);
      
      if (!storedProjects) {
        console.log('📭 No projects found in localStorage');
        return [];
      }

      const projects = JSON.parse(storedProjects);
      
      if (!Array.isArray(projects)) {
        console.log('📭 Invalid projects data in localStorage');
        return [];
      }

      console.log(`📂 Retrieved ${projects.length} projects from localStorage`);
      return projects;
    } catch (error) {
      console.error('Error retrieving projects:', error);
      return [];
    }
  }

  // Get a specific project by ID from localStorage
  async getProject(projectId: number): Promise<Project | null> {
    try {
      const projects = await this.getProjects();
      const project = projects.find(p => p.id === projectId);
      
      if (project) {
        console.log(`📂 Retrieved project "${project.name}" from localStorage`);
        return project;
      } else {
        console.log(`📭 Project with ID ${projectId} not found`);
        return null;
      }
    } catch (error) {
      console.error('Error retrieving project:', error);
      return null;
    }
  }

  // Delete a project from localStorage
  async deleteProject(projectId: number): Promise<boolean> {
    try {
      const projects = await this.getProjects();
      const filteredProjects = projects.filter(p => p.id !== projectId);
      
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(filteredProjects));
      console.log(`🗑️ Project ${projectId} deleted from localStorage`);
      return true;
    } catch (error) {
      console.error('Error deleting project:', error);
      return false;
    }
  }

  // Get next project ID (auto-increment)
  async getNextProjectId(): Promise<number> {
    try {
      const currentCounter = localStorage.getItem(PROJECT_COUNTER_KEY);
      const nextId = currentCounter ? parseInt(currentCounter) + 1 : 1;
      localStorage.setItem(PROJECT_COUNTER_KEY, nextId.toString());
      return nextId;
    } catch (error) {
      console.error('Error getting next project ID:', error);
      return Date.now(); // Fallback to timestamp
    }
  }

  // Clear all projects from localStorage (for testing/reset)
  async clearAllProjects(): Promise<boolean> {
    try {
      localStorage.removeItem(PROJECTS_STORAGE_KEY);
      localStorage.removeItem(PROJECT_COUNTER_KEY);
      console.log('🧹 All projects cleared from localStorage');
      return true;
    } catch (error) {
      console.error('Error clearing projects:', error);
      return false;
    }
  }

  // Check localStorage connection status (always true if supported)
  async isConnected(): Promise<boolean> {
    return typeof Storage !== 'undefined';
  }

  // Get localStorage statistics
  async getStats(): Promise<{ totalProjects: number; isConnected: boolean }> {
    try {
      const projects = await this.getProjects();
      return {
        totalProjects: projects.length,
        isConnected: true
      };
    } catch (error) {
      console.error('Error getting stats:', error);
      return {
        totalProjects: 0,
        isConnected: false
      };
    }
  }
}

// Export a singleton instance
export const localStorageService = new LocalStorageService();
export default localStorageService;
