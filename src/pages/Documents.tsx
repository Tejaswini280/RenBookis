import React, { useEffect, useMemo, useState } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Download, Eye, FileText, Link2, Search, Trash2, Upload } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../hooks/useAuth';
import { Modal } from '../components/ui/Modal';

type DocEntityType = 'expense' | 'invoice' | 'employee' | 'client' | 'unlinked';

interface DocumentRecord {
  id: string;
  name: string;
  url: string;
  type: string; // mime
  uploadedAt: string;
  ownerId?: string;
  entityType?: DocEntityType;
  entityId?: string;
  version?: number;
  deletedAt?: string | null;
}

export const Documents: React.FC = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<DocumentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [entityFilter, setEntityFilter] = useState<DocEntityType | 'all'>('all');
  const [preview, setPreview] = useState<DocumentRecord | null>(null);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        // Minimal: if backend list not present, use empty; future: implement /files/list
        const list = await (async () => {
          try { return await api.get('/files/list'); } catch { return []; }
        })();
        const normalized: DocumentRecord[] = (list || []).map((d: any) => ({
          id: d.id || d.key || String(Date.now()),
          name: d.name || d.originalName || 'document',
          url: d.url,
          type: d.contentType || 'application/octet-stream',
          uploadedAt: d.uploadedAt || new Date().toISOString(),
          ownerId: d.ownerId,
          entityType: d.entityType,
          entityId: d.entityId,
          version: d.version || 1,
          deletedAt: d.deletedAt || null,
        }));
        setItems(normalized);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    return items.filter(it => {
      const matchesQuery = !query || it.name.toLowerCase().includes(query.toLowerCase());
      const matchesType = typeFilter === 'all' || (it.type || '').includes(typeFilter);
      const matchesEntity = entityFilter === 'all' || (it.entityType || 'unlinked') === entityFilter;
      return matchesQuery && matchesType && matchesEntity && !it.deletedAt;
    });
  }, [items, query, typeFilter, entityFilter]);

  const onUpload = async (file: File | null) => {
    if (!file) return;
    const allowed = [
      'application/pdf',
      'image/png',
      'image/jpeg',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/msword',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.ms-powerpoint',
    ];
    if (!allowed.includes(file.type)) {
      alert('Only PDF, PNG, JPG, DOCX, XLSX, PPTX allowed');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      alert('File too large (max 20MB)');
      return;
    }
    try {
      const uploaded = await api.upload('/files/upload', file);
      const rec: DocumentRecord = {
        id: uploaded.id || String(Date.now()),
        name: file.name,
        url: uploaded.url,
        type: file.type,
        uploadedAt: new Date().toISOString(),
        ownerId: user?.id,
      };
      setItems(prev => [rec, ...prev]);
      // Persist metadata in DB
      try {
        await api.post('/files/link', { name: rec.name, url: rec.url, contentType: rec.type });
      } catch {}
    } catch (e: any) {
      console.error('Upload failed', e);
      alert('Upload failed. Check server logs and S3 env.');
    }
  };

  // kept for potential future use (soft delete UI). Currently using permanent delete.

  const unlink = async (id: string) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, entityId: undefined, entityType: 'unlinked' } : it));
    const doc = items.find(x => x.id === id);
    try { await api.post('/files/link', { id, url: doc?.url, name: doc?.name, contentType: doc?.type, entityType: null, entityId: null }); } catch {}
  };

  const linkTo = async (id: string, entityType: DocEntityType, entityId: string) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, entityType, entityId } : it));
    const doc = items.find(x => x.id === id);
    try { await api.post('/files/link', { id, url: doc?.url, name: doc?.name, contentType: doc?.type, entityType, entityId }); } catch {}
  };

  const deletePermanent = async (doc: DocumentRecord) => {
    try {
      const id = encodeURIComponent(doc.id);
      await api.delete(`/files/${id}` as any);
      setItems(prev => prev.filter(it => it.id !== doc.id));
    } catch (e) {
      console.error('Delete failed', e);
      alert('Delete failed');
    }
  };

  const shareDocument = async (doc: DocumentRecord) => {
    try {
      const body: any = { id: doc.id, url: doc.url };
      const out = await api.post('/files/share', body);
      const link = out.url || doc.url;
      try { await navigator.clipboard.writeText(link); alert('Share link copied to clipboard'); }
      catch { window.prompt('Copy link:', link); }
    } catch (e) {
      console.error('Share link failed', e);
      alert('Failed to create share link');
    }
  };

  const canPreviewInline = (doc: DocumentRecord) => {
    const t = (doc.type || '').toLowerCase();
    if (t.includes('pdf') || t.startsWith('image/')) return true;
    // Allow Office docs via online viewer
    if (doc.name?.toLowerCase().endsWith('.doc') || doc.name?.toLowerCase().endsWith('.docx') ||
        doc.name?.toLowerCase().endsWith('.xls') || doc.name?.toLowerCase().endsWith('.xlsx') ||
        doc.name?.toLowerCase().endsWith('.ppt') || doc.name?.toLowerCase().endsWith('.pptx')) return true;
    return false;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Documents</h1>
          <p className="text-gray-600 dark:text-gray-300">Manage uploads and link them to expenses, invoices, employees, or clients</p>
        </div>
        <Button 
          onClick={() => document.getElementById('upload-docs')?.click()}
          leftIcon={<Upload className="h-4 w-4" />}
        >
          Upload
          <input 
            id="upload-docs"
            type="file" 
            accept="application/pdf,image/png,image/jpeg,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/msword,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-powerpoint" 
            className="hidden" 
            onChange={(e) => onUpload(e.target.files?.[0] || null)} 
          />
        </Button>
      </div>

      <Card>
        {/* Labels row - only visible on desktop */}
        <div className="hidden sm:flex items-center gap-4 mb-2">
          <div className="flex-1 min-w-0">
            <div className="h-5"></div> {/* Spacer to match label height */}
          </div>
          <div className="w-40">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">Type</label>
          </div>
          <div className="w-40">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">Entity</label>
          </div>
        </div>
        
        {/* Inputs row */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex-1 min-w-0 w-full">
            <Input 
              placeholder="Search documents..." 
              icon={<Search className="h-4 w-4" />} 
              value={query} 
              onChange={(e: any) => setQuery(e.target.value)} 
            />
          </div>
          <div className="w-full sm:w-40">
            <Select 
              value={typeFilter} 
              onValueChange={(e: any) => setTypeFilter(e.target.value)} 
              options={[
                { value: 'all', label: 'All types' },
                { value: 'pdf', label: 'PDF' },
                { value: 'image/png', label: 'PNG' },
                { value: 'image/jpeg', label: 'JPG' },
              ]} 
            />
          </div>
          <div className="w-full sm:w-40">
            <Select 
              value={entityFilter} 
              onValueChange={(e: any) => setEntityFilter(e.target.value as any)} 
              options={[
                { value: 'all', label: 'All' },
                { value: 'expense', label: 'Expense' },
                { value: 'invoice', label: 'Invoice' },
                { value: 'employee', label: 'Employee' },
                { value: 'client', label: 'Client' },
                { value: 'unlinked', label: 'Unlinked' },
              ]} 
            />
          </div>
        </div>
      </Card>

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
            <thead className="bg-gray-50 dark:bg-slate-800">
              <tr>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Name</th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider hidden sm:table-cell">Type</th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider hidden md:table-cell">Uploaded</th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider hidden lg:table-cell">Linked To</th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
              {isLoading ? (
                <tr><td className="px-3 sm:px-6 py-10 text-center text-gray-500 dark:text-gray-400" colSpan={6}>Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td className="px-3 sm:px-6 py-10 text-center text-gray-500 dark:text-gray-400" colSpan={6}>No documents found</td></tr>
              ) : filtered.map(doc => (
                <tr key={doc.id} className="hover:bg-gray-50 dark:hover:bg-slate-800">
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                      <div>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{doc.name}</span>
                        <div className="sm:hidden text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {doc.type.includes('pdf') ? 'PDF' : (doc.type.includes('png') ? 'PNG' : (doc.type.includes('jpeg') ? 'JPG' : doc.type))} • {new Date(doc.uploadedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">{doc.type.includes('pdf') ? 'PDF' : (doc.type.includes('png') ? 'PNG' : (doc.type.includes('jpeg') ? 'JPG' : doc.type))}</td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 hidden md:table-cell">{new Date(doc.uploadedAt).toLocaleString()}</td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 hidden lg:table-cell">{doc.entityType ? `${doc.entityType}#${doc.entityId}` : '—'}</td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex flex-wrap items-center gap-2">
                      <button onClick={() => setPreview(doc)} className="text-blue-600 hover:text-blue-900 inline-flex items-center dark:text-blue-400 dark:hover:text-blue-300">
                        <Eye className="h-4 w-4 mr-1" /> <span className="hidden sm:inline">View</span>
                      </button>
                      <a href={doc.url} download className="text-gray-700 hover:text-gray-900 inline-flex items-center dark:text-gray-300 dark:hover:text-gray-200">
                        <Download className="h-4 w-4 mr-1" /> <span className="hidden sm:inline">Download</span>
                      </a>
                      <button onClick={() => shareDocument(doc)} className="text-gray-700 hover:text-gray-900 inline-flex items-center dark:text-gray-300 dark:hover:text-gray-200">
                        <Link2 className="h-4 w-4 mr-1" /> <span className="hidden sm:inline">Share</span>
                      </button>
                      {doc.entityType ? (
                        <button onClick={() => unlink(doc.id)} className="text-gray-700 hover:text-gray-900 inline-flex items-center dark:text-gray-300 dark:hover:text-gray-200">
                          <Link2 className="h-4 w-4 mr-1 rotate-45" /> <span className="hidden sm:inline">Unlink</span>
                        </button>
                      ) : (
                        <div className="hidden lg:inline-flex items-center space-x-2">
                          <span className="text-gray-500 dark:text-gray-400">Link to:</span>
                          <button onClick={() => linkTo(doc.id, 'expense', 'latest')} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">Expense</button>
                          <button onClick={() => linkTo(doc.id, 'invoice', 'latest')} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">Invoice</button>
                          <button onClick={() => linkTo(doc.id, 'employee', 'latest')} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">Employee</button>
                          <button onClick={() => linkTo(doc.id, 'client', 'latest')} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">Client</button>
                        </div>
                      )}
                      <button onClick={() => { if (window.confirm('Delete this document permanently?')) deletePermanent(doc); }} className="text-red-600 hover:text-red-900 inline-flex items-center dark:text-red-400 dark:hover:text-red-300">
                        <Trash2 className="h-4 w-4 mr-1" /> <span className="hidden sm:inline">Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal isOpen={!!preview} onClose={() => setPreview(null)} title={preview ? preview.name : undefined} size="xl">
        {preview && (
          canPreviewInline(preview) ? (
            <div className="h-[70vh]">
              {preview.type.startsWith('image/') ? (
                <img src={preview.url} alt={preview.name} className="max-h-full max-w-full mx-auto" />
              ) : preview.type.includes('pdf') ? (
                <iframe src={preview.url} title={preview.name} className="w-full h-full rounded" />
              ) : (
                <iframe src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(preview.url)}`} title={preview.name} className="w-full h-full rounded" />
              )}
            </div>
          ) : (
            <div className="p-4 text-sm text-gray-700">
              Inline preview not supported for this file type. Please use Download to view.
            </div>
          )
        )}
      </Modal>
    </div>
  );
};


