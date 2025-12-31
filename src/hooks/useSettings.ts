import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export interface CompanySettingsState {
  companyName: string;
  taxId: string;
  address: string;
  industry: string;
  foundedYear: number | null;
  currency: string;
  fiscalYearStart: string;
  timezone: string;
  requireApproval: boolean;
  autoApproveUnder: boolean;
  autoApproveThreshold?: number | null;
  requireReceipts: boolean;
  permissions?: string[];
  rbac?: {
    actions?: Record<string, string[]>;
    pages?: Record<string, string[]>;
    departments?: string[];
    teams?: string[];
  };
  notifications?: {
    expenseApprovals?: boolean;
    budgetAlerts?: boolean;
    weeklyReports?: boolean;
  };
  security?: {
    mfaRequired?: boolean;
    sessionTimeoutMinutes?: number;
    leaveLimits?: { sick?: number; casual?: number; unpaid?: number };
  };
}

const STORAGE_KEY = 'renbooks_company_settings_v1';

const defaultSettings: CompanySettingsState = {
  companyName: 'Acme Corporation',
  taxId: '12-3456789',
  address: '123 Business Street, Suite 100, San Francisco, CA 94105',
  industry: 'technology',
  foundedYear: 2020,
  currency: 'USD',
  fiscalYearStart: 'January',
  timezone: 'America/Los_Angeles',
  requireApproval: true,
  autoApproveUnder: false,
  autoApproveThreshold: null,
  requireReceipts: true,
  rbac: { actions: {}, pages: {}, departments: [], teams: [] },
  notifications: {
    expenseApprovals: true,
    budgetAlerts: true,
    weeklyReports: false,
  },
  security: {
    mfaRequired: false,
    sessionTimeoutMinutes: 60,
    leaveLimits: { sick: 5, casual: 5, unpaid: 9999 },
  },
};

export const useSettings = () => {
  const [settings, setSettings] = useState<CompanySettingsState>(defaultSettings);
  const [isReady, setIsReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const server = await api.get('/companies/me');
        const next: CompanySettingsState = {
          companyName: server.name || defaultSettings.companyName,
          taxId: server.taxId || '',
          address: server.address || '',
          industry: server.industry || defaultSettings.industry,
          foundedYear: server.foundedYear ?? defaultSettings.foundedYear,
          currency: server.currency || defaultSettings.currency,
          fiscalYearStart: server.fiscalYearStart || defaultSettings.fiscalYearStart,
          timezone: server.timezone || defaultSettings.timezone,
          requireApproval: server.requireApproval ?? defaultSettings.requireApproval,
          autoApproveUnder: server.autoApproveUnder ?? defaultSettings.autoApproveUnder,
          autoApproveThreshold: server.autoApproveThreshold != null ? Number(server.autoApproveThreshold) : null,
          requireReceipts: server.requireReceipts ?? defaultSettings.requireReceipts,
          rbac: {
            actions: server.rbac?.actions || {},
            pages: server.rbac?.pages || {},
            departments: server.rbac?.departments || [],
            teams: server.rbac?.teams || [],
          },
          notifications: server.notifications || {},
          security: server.security || {},
        };
        setSettings(next);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
      } catch {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) setSettings({ ...defaultSettings, ...JSON.parse(raw) });
        } catch {}
      } finally {
        setIsReady(true);
      }
    };
    load();
  }, []);

  const saveLocal = (updates: Partial<CompanySettingsState>) => {
    setSettings(prev => {
      const next = { ...prev, ...updates } as CompanySettingsState;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const saveRemote = async (updates?: Partial<CompanySettingsState>) => {
    setIsSaving(true);
    try {
      const payload = updates ? { ...settings, ...updates } : settings;
      const body = {
        name: payload.companyName,
        taxId: payload.taxId,
        address: payload.address,
        industry: payload.industry,
        foundedYear: payload.foundedYear,
        currency: payload.currency,
        fiscalYearStart: payload.fiscalYearStart,
        timezone: payload.timezone,
        requireApproval: payload.requireApproval,
        autoApproveUnder: payload.autoApproveUnder,
        autoApproveThreshold: payload.autoApproveThreshold,
        requireReceipts: payload.requireReceipts,
        rbac: payload.rbac,
        notifications: payload.notifications,
        security: payload.security,
      };
      
      // Remove undefined values to prevent overwriting with null
      Object.keys(body).forEach((k) => {
        if (body[k as keyof typeof body] === undefined) {
          delete body[k as keyof typeof body];
        }
      });
      
      const updated = await api.patch('/companies/me', body);
      const next: CompanySettingsState = {
        companyName: updated.name,
        taxId: updated.taxId || '',
        address: updated.address || '',
        industry: updated.industry || '',
        foundedYear: updated.foundedYear ?? null,
        currency: updated.currency || 'USD',
        fiscalYearStart: updated.fiscalYearStart || 'January',
        timezone: updated.timezone || 'America/Los_Angeles',
        requireApproval: !!updated.requireApproval,
        autoApproveUnder: !!updated.autoApproveUnder,
        autoApproveThreshold: updated.autoApproveThreshold != null ? Number(updated.autoApproveThreshold) : null,
        requireReceipts: !!updated.requireReceipts,
        rbac: updated.rbac || {},
        notifications: updated.notifications || {},
        security: updated.security || {},
      };
      setSettings(next);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
      return true;
    } catch (error) {
      console.error('Failed to save settings:', error);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const save = (updates: Partial<CompanySettingsState>) => {
    saveLocal(updates);
  };

  return { settings, save, isReady, isSaving, saveRemote };
};


