import { useState, useEffect } from 'react';
import type { TimeEntry } from '../types';
import { api } from '../lib/api';
import { subscribeTimeTracking } from '../lib/realtime';
// v2: mileage placeholder (extend in future)

export const useTimeTracking = () => {
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.get('/time');
        setTimeEntries(data);
      } catch (e) {
        setTimeEntries([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
    
    const unsub = subscribeTimeTracking(
      (entry) => setTimeEntries(prev => [entry, ...prev]),
      (entry) => setTimeEntries(prev => prev.map(e => e.id === entry.id ? entry : e)),
      (deleted) => setTimeEntries(prev => prev.filter(e => e.id !== deleted.id))
    );
    return () => unsub();
  }, []);

  const addTimeEntry = async (entry: Omit<TimeEntry, 'id' | 'createdAt' | 'updatedAt' | 'employee' | 'project' | 'approved' | 'approvedBy'>) => {
    try {
      const created = await api.post('/time', entry);
      setTimeEntries(prev => [created, ...prev]);
      return created;
    } catch (e: any) {
      console.error('Failed to add time entry', e);
      throw new Error('Failed to add time entry. Please try again.');
    }
  };

  const updateTimeEntry = async (id: string, updates: Partial<TimeEntry>) => {
    setTimeEntries(prev => prev.map(entry => 
      entry.id === id ? { ...entry, ...updates } : entry
    ));
    try { 
      await api.patch(`/time/${id}`, updates); 
    } catch (e) {
      // Revert optimistic update on error
      setTimeEntries(prev => prev.map(entry => 
        entry.id === id ? { ...entry, ...updates } : entry
      ));
      throw e;
    }
  };

  const deleteTimeEntry = async (id: string) => {
    setTimeEntries(prev => prev.filter(entry => entry.id !== id));
    try { 
      await api.delete(`/time/${id}`); 
    } catch (e) {
      // Revert optimistic update on error
      setTimeEntries(prev => [...prev]);
      throw e;
    }
  };

  const approveTimeEntry = async (id: string, approved: boolean) => {
    setTimeEntries(prev => prev.map(entry => 
      entry.id === id ? { ...entry, approved, approvedBy: approved ? 'current-user' : undefined } : entry
    ));
    try { 
      await api.patch(`/time/${id}/approve`, { approved }); 
    } catch (e) {
      // Revert optimistic update on error
      setTimeEntries(prev => prev.map(entry => 
        entry.id === id ? { ...entry, approved: !approved, approvedBy: approved ? undefined : 'current-user' } : entry
      ));
      throw e;
    }
  };

  const getTimeSummary = async (employeeId: string, startDate?: string, endDate?: string) => {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      
      const data = await api.get(`/time/summary/${employeeId}?${params.toString()}`);
      return data;
    } catch (e) {
      console.error('Failed to fetch time summary', e);
      return { totalHours: 0, billableHours: 0, entryCount: 0 };
    }
  };

  const getTimeEntriesByProject = async (projectId: string) => {
    try {
      const data = await api.get(`/time?projectId=${projectId}`);
      return data;
    } catch (e) {
      console.error('Failed to fetch project time entries', e);
      return [];
    }
  };

  const getTimeEntriesByEmployee = async (employeeId: string, startDate?: string, endDate?: string) => {
    try {
      const params = new URLSearchParams();
      params.append('employeeId', employeeId);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      
      const data = await api.get(`/time?${params.toString()}`);
      return data;
    } catch (e) {
      console.error('Failed to fetch employee time entries', e);
      return [];
    }
  };

  return {
    timeEntries,
    isLoading,
    addTimeEntry,
    updateTimeEntry,
    deleteTimeEntry,
    approveTimeEntry,
    getTimeSummary,
    getTimeEntriesByProject,
    getTimeEntriesByEmployee
  };
};
