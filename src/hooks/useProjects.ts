import { useState, useEffect } from 'react';
import type { Project, ProjectAssignment } from '../types';
import { api } from '../lib/api';
import { useAuth } from './useAuth';
import { subscribeProjects } from '../lib/realtime';

export const useProjects = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    // Only load data if user is authenticated
    if (!user) {
      setProjects([]);
      setIsLoading(false);
      return;
    }

    const load = async () => {
      try {
        const data = await api.get('/projects');
        setProjects(data);
      } catch (e) {
        setProjects([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
    
    const unsub = subscribeProjects(
      (project) => setProjects(prev => [project, ...prev]),
      (project) => setProjects(prev => prev.map(p => p.id === project.id ? project : p)),
      (deleted) => setProjects(prev => prev.filter(p => p.id !== deleted.id))
    );
    return () => unsub();
  }, [user]);

  const addProject = async (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'assignments' | '_count'>) => {
    try {
      const created = await api.post('/projects', project);
      setProjects(prev => [created, ...prev]);
      return created;
    } catch (e: any) {
      console.error('Failed to add project', e);
      throw new Error('Failed to add project. Please try again.');
    }
  };

  const updateProject = async (id: string, updates: Partial<Project>) => {
    setProjects(prev => prev.map(project => 
      project.id === id ? { ...project, ...updates } : project
    ));
    try { 
      await api.patch(`/projects/${id}`, updates); 
    } catch (e) {
      // Revert optimistic update on error
      setProjects(prev => prev.map(project => 
        project.id === id ? { ...project, ...updates } : project
      ));
      throw e;
    }
  };

  const deleteProject = async (id: string) => {
    setProjects(prev => prev.filter(project => project.id !== id));
    try { 
      await api.delete(`/projects/${id}`); 
    } catch (e) {
      // Revert optimistic update on error
      setProjects(prev => [...prev]);
      throw e;
    }
  };

  const getProjectAssignments = async (projectId: string): Promise<ProjectAssignment[]> => {
    try {
      const data = await api.get(`/projects/${projectId}/assignments`);
      return data;
    } catch (e) {
      console.error('Failed to fetch project assignments', e);
      return [];
    }
  };

  const addProjectAssignment = async (projectId: string, assignment: Omit<ProjectAssignment, 'id' | 'createdAt' | 'employee'>) => {
    try {
      const created = await api.post(`/projects/${projectId}/assignments`, assignment);
      // Update the project's assignments in the list
      setProjects(prev => prev.map(project => 
        project.id === projectId 
          ? { ...project, assignments: [...project.assignments, created] }
          : project
      ));
      return created;
    } catch (e: any) {
      console.error('Failed to add project assignment', e);
      throw new Error('Failed to add project assignment. Please try again.');
    }
  };

  const removeProjectAssignment = async (projectId: string, assignmentId: string) => {
    setProjects(prev => prev.map(project => 
      project.id === projectId 
        ? { ...project, assignments: project.assignments.filter(a => a.id !== assignmentId) }
        : project
    ));
    try { 
      await api.delete(`/projects/${projectId}/assignments/${assignmentId}`); 
    } catch (e) {
      // Revert optimistic update on error
      setProjects(prev => prev.map(project => 
        project.id === projectId 
          ? { ...project, assignments: [...project.assignments] }
          : project
      ));
      throw e;
    }
  };

  return {
    projects,
    isLoading,
    addProject,
    updateProject,
    deleteProject,
    getProjectAssignments,
    addProjectAssignment,
    removeProjectAssignment
  };
};
