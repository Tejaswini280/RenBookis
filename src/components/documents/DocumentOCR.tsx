import React, { useState, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Progress } from '../ui/Progress';
import { Input } from '../ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/Dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/Table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import {
  Upload,
  FileText,
  Image,
  Camera,
  CheckCircle,
  AlertTriangle,
  Eye,
  Download,
  RefreshCw,
  Edit,
  Save,
  X,
  Zap,
  Brain,
  Target,
  BarChart3,
  Receipt,
  FileImage,
  Scan
} from 'lucide-react';
import { toast } from '../../hooks/use-toast';

interface OCRDocument {
  id: string;
  filename: string;
  type: 'receipt' | 'invoice' | 'contract' | 'bank_statement' | 'tax_document';
  status: 'processing' | 'completed' | 'failed' | 'needs_review';
  confidence: number;
  extractedData: any;
  uploadedAt: Date;
  processedAt?: Date;
  fileSize: number;
  thumbnail?: string;
}

interface ExtractedField {
  fieldName: string;
  value: string;
  confidence: number;
  boundingBox?: { x: number; y: number; width: number; height: number };
  corrected?: boolean;
  originalValue?: string;
}

interface OCRTemplate {
  id: string;
  name: string;
  documentType: string;
  fields: string[];
  isActive: boolean;
  accuracy: number;
  usageCount: number;
}

export const DocumentOCR: React.FC = () => {
  const [documents, setDocuments] = useState<OCRDocument[]>([]);
  const [selectedDocument, setSelectedDocument] = useState<OCRDocument | null>(null);
  const [showDocumentViewer, setShowDocumentViewer] = useState(false);
  const [showFieldEditor, setShowFieldEditor] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<File[]>([]);
  const [processingProgress, setProcessingProgress] = useState<Record<string, number>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mock OCR templates
  const ocrTemplates: OCRTemplate[] = [
    {
      id: 'receipt-template',
      name: 'Standard Receipt',
      documentType: 'receipt',
      fields: ['merchant', 'date', 'total', 'tax', 'items'],
      isActive: true,
      accuracy: 94.2,
      usageCount: 1250
    },
    {
      id: 'invoice-template',
      name: 'Business Invoice',
      documentType: 'invoice',
      fields: ['invoice_number', 'date', 'due_date', 'total', 'vendor', 'line_items'],
      isActive: true,
      accuracy: 91.8,
      usageCount: 890
    },
    {
      id: 'bank-statement',
      name: 'Bank Statement',
      documentType: 'bank_statement',
      fields: ['account_number', 'period', 'beginning_balance', 'ending_balance', 'transactions'],
      isActive: true,
      accuracy: 96.5,
      usageCount: 456
    }
  ];

  // Mock processed documents
  const mockDocuments: OCRDocument[] = [
    {
      id: '1',
      filename: 'office_supplies_receipt.jpg',
      type: 'receipt',
      status: 'completed',
      confidence: 92.4,
      extractedData: {
        merchant: 'Office Depot',
        date: '2024-01-15',
        total: 245.67,
        tax: 19.65,
        items: [
          { description: 'Printer Paper', quantity: 5, price: 12.99 },
          { description: 'Pens', quantity: 20, price: 1.50 }
        ]
      },
      uploadedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      processedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
      fileSize: 2457600
    },
    {
      id: '2',
      filename: 'consulting_invoice.pdf',
      type: 'invoice',
      status: 'needs_review',
      confidence: 78.3,
      extractedData: {
        invoice_number: 'INV-2024-001',
        date: '2024-01-20',
        due_date: '2024-02-20',
        total: 5500.00,
        vendor: 'Tech Solutions Inc',
        line_items: [
          { description: 'Software Development', hours: 80, rate: 65.00 },
          { description: 'Project Management', hours: 20, rate: 75.00 }
        ]
      },
      uploadedAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
      processedAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
      fileSize: 1875000
    }
  ];

  const handleFileUpload = useCallback(async (files: FileList) => {
    const newFiles = Array.from(files);
    setUploadingFiles(prev => [...prev, ...newFiles]);

    for (const file of newFiles) {
      const documentId = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Create document entry
      const newDocument: OCRDocument = {
        id: documentId,
        filename: file.name,
        type: determineDocumentType(file.name),
        status: 'processing',
        confidence: 0,
        extractedData: {},
        uploadedAt: new Date(),
        fileSize: file.size
      };

      setDocuments(prev => [newDocument, ...prev]);
      setProcessingProgress(prev => ({ ...prev, [documentId]: 0 }));

      // Simulate OCR processing
      await simulateOCRProcessing(documentId, file);
    }

    setUploadingFiles([]);
  }, []);

  const determineDocumentType = (filename: string): OCRDocument['type'] => {
    const lowerName = filename.toLowerCase();
    if (lowerName.includes('receipt')) return 'receipt';
    if (lowerName.includes('invoice')) return 'invoice';
    if (lowerName.includes('contract')) return 'contract';
    if (lowerName.includes('statement') || lowerName.includes('bank')) return 'bank_statement';
    if (lowerName.includes('tax') || lowerName.includes('form')) return 'tax_document';
    return 'receipt'; // default
  };

  const simulateOCRProcessing = async (documentId: string, file: File) => {
    // Simulate OCR processing steps
    const steps = ['Uploading', 'Preprocessing', 'Text Recognition', 'Data Extraction', 'Validation'];

    for (let i = 0; i < steps.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      const progress = ((i + 1) / steps.length) * 100;
      setProcessingProgress(prev => ({ ...prev, [documentId]: progress }));
    }

    // Generate mock extracted data based on file type
    const mockData = generateMockExtractedData(file.name, documentId);

    setDocuments(prev => prev.map(doc =>
      doc.id === documentId
        ? {
            ...doc,
            status: mockData.confidence > 80 ? 'completed' : 'needs_review',
            confidence: mockData.confidence,
            extractedData: mockData.data,
            processedAt: new Date()
          }
        : doc
    ));

    setProcessingProgress(prev => {
      const newProgress = { ...prev };
      delete newProgress[documentId];
      return newProgress;
    });

    toast('Document processed successfully', 'success');
  };

  const generateMockExtractedData = (filename: string, documentId: string) => {
    const baseConfidence = 85 + Math.random() * 15; // 85-100%

    if (filename.includes('receipt')) {
      return {
        confidence: baseConfidence,
        data: {
          merchant: 'Sample Merchant',
          date: new Date().toISOString().split('T')[0],
          total: Math.round((Math.random() * 500 + 50) * 100) / 100,
          tax: Math.round((Math.random() * 50 + 5) * 100) / 100,
          items: [
            { description: 'Item 1', quantity: 1, price: 25.99 },
            { description: 'Item 2', quantity: 2, price: 15.50 }
          ]
        }
      };
    }

    if (filename.includes('invoice')) {
      return {
        confidence: baseConfidence - 10, // Slightly lower confidence for invoices
        data: {
          invoice_number: `INV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
          date: new Date().toISOString().split('T')[0],
          due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          total: Math.round((Math.random() * 10000 + 1000) * 100) / 100,
          vendor: 'Sample Vendor Inc.',
          line_items: [
            { description: 'Service 1', quantity: 10, rate: 85.00, amount: 850.00 },
            { description: 'Service 2', quantity: 5, rate: 120.00, amount: 600.00 }
          ]
        }
      };
    }

    return {
      confidence: baseConfidence,
      data: { message: 'Generic document processed' }
    };
  };

  const handleFieldCorrection = (documentId: string, fieldName: string, newValue: string) => {
    setDocuments(prev => prev.map(doc =>
      doc.id === documentId
        ? {
            ...doc,
            extractedData: {
              ...doc.extractedData,
              [fieldName]: newValue
            }
          }
        : doc
    ));
    toast('Field updated successfully', 'success');
  };

  const getStatusColor = (status: OCRDocument['status']) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'processing':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'needs_review':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'failed':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const stats = {
    totalDocuments: documents.length + mockDocuments.length,
    processedToday: documents.filter(d => d.processedAt && d.processedAt.toDateString() === new Date().toDateString()).length,
    averageConfidence: Math.round(
      [...documents, ...mockDocuments]
        .filter(d => d.confidence > 0)
        .reduce((sum, d) => sum + d.confidence, 0) /
      [...documents, ...mockDocuments].filter(d => d.confidence > 0).length
    ),
    needsReview: [...documents, ...mockDocuments].filter(d => d.status === 'needs_review').length
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Scan className="h-6 w-6 text-blue-500" />
            AI Document OCR
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Intelligent document scanning and data extraction
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4 mr-2" />
            Upload Documents
          </Button>
          <Button variant="secondary">
            <Camera className="h-4 w-4 mr-2" />
            Scan Document
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf"
            className="hidden"
            onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
          />
        </div>
      </div>

      {/* OCR Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Documents</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {stats.totalDocuments}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Processed this month
                </p>
              </div>
              <FileText className="h-8 w-8 text-blue-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Average Accuracy</p>
                <p className="text-2xl font-bold text-green-600">
                  {stats.averageConfidence}%
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  OCR confidence score
                </p>
              </div>
              <Target className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Processed Today</p>
                <p className="text-2xl font-bold text-purple-600">
                  {stats.processedToday}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Documents scanned
                </p>
              </div>
              <Zap className="h-8 w-8 text-purple-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Needs Review</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {stats.needsReview}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Requires manual verification
                </p>
              </div>
              <AlertTriangle className="h-8 w-8 text-yellow-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value="documents" onValueChange={(value) => setSelectedTab(value as 'documents' | 'templates' | 'analytics' | 'settings')} className="space-y-6">
        <TabsList>
          <TabsTrigger value="documents">Processed Documents</TabsTrigger>
          <TabsTrigger value="templates">OCR Templates</TabsTrigger>
          <TabsTrigger value="analytics">OCR Analytics</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="documents" className="space-y-6">
          {/* Upload Progress */}
          {uploadingFiles.length > 0 && (
            <Card>
              <CardContent className="p-4">
                <h4 className="font-medium mb-3">Uploading Files</h4>
                <div className="space-y-3">
                  {uploadingFiles.map((file, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <FileImage className="h-5 w-5 text-blue-500" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{file.name}</p>
                        <p className="text-xs text-gray-500">
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                      <div className="w-24">
                        <Progress value={Math.random() * 100} className="h-2" />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Documents Table */}
          <Card>
            <CardHeader>
              <CardTitle>Document Processing Queue</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead>Uploaded</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...documents, ...mockDocuments].map((doc) => (
                    <TableRow key={doc.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {doc.type === 'receipt' && <Receipt className="h-4 w-4 text-green-500" />}
                          {doc.type === 'invoice' && <FileText className="h-4 w-4 text-blue-500" />}
                          <div>
                            <p className="font-medium">{doc.filename}</p>
                            <p className="text-xs text-gray-500">
                              {(doc.fileSize / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {doc.type.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusColor(doc.status) as any}>
                          {doc.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{doc.confidence.toFixed(1)}%</span>
                          <div className="w-16">
                            <Progress value={doc.confidence} className="h-2" />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {doc.uploadedAt.toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setSelectedDocument(doc);
                              setShowDocumentViewer(true);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {doc.status === 'needs_review' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setSelectedDocument(doc);
                                setShowFieldEditor(true);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                          <Button variant="secondary" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="templates" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>OCR Templates</CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Pre-configured templates for different document types
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {ocrTemplates.map((template) => (
                  <div key={template.id} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium">{template.name}</h4>
                      <Badge variant={template.isActive ? 'success' : 'secondary'}>
                        {template.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>

                    <div className="space-y-2 text-sm">
                      <p className="text-gray-600 dark:text-gray-400 capitalize">
                        Type: {template.documentType.replace('_', ' ')}
                      </p>
                      <p className="text-gray-600 dark:text-gray-400">
                        Fields: {template.fields.length}
                      </p>
                      <p className="text-gray-600 dark:text-gray-400">
                        Accuracy: {template.accuracy.toFixed(1)}%
                      </p>
                      <p className="text-gray-600 dark:text-gray-400">
                        Used: {template.usageCount} times
                      </p>
                    </div>

                    <div className="flex items-center gap-2 mt-4">
                      <Button variant="secondary" size="sm" className="flex-1">
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                        <Button variant="secondary" size="sm">
                        <BarChart3 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>OCR Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Overall Accuracy</span>
                    <span className="text-lg font-bold text-green-600">92.4%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Processing Speed</span>
                    <span className="text-lg font-bold text-blue-600">2.3 sec/doc</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Success Rate</span>
                    <span className="text-lg font-bold text-purple-600">98.7%</span>
                  </div>

                  <div className="pt-4">
                    <h4 className="font-medium mb-3">Accuracy by Document Type</h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span>Receipts</span>
                        <span className="font-medium">94.2%</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span>Invoices</span>
                        <span className="font-medium">91.8%</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span>Bank Statements</span>
                        <span className="font-medium">96.5%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Processing Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded">
                    <p className="text-sm font-medium text-green-900 dark:text-green-100">Improving Accuracy</p>
                    <p className="text-xs text-green-700 dark:text-green-300">
                      +2.1% accuracy improvement this month
                    </p>
                  </div>

                  <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                    <p className="text-sm font-medium text-blue-900 dark:text-blue-100">Faster Processing</p>
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      23% reduction in processing time
                    </p>
                  </div>

                  <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded">
                    <p className="text-sm font-medium text-purple-900 dark:text-purple-100">Template Learning</p>
                    <p className="text-xs text-purple-700 dark:text-purple-300">
                      AI models adapting to your document patterns
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>OCR Configuration</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <h4 className="font-medium mb-3">Auto-Processing Rules</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">Auto-approve high confidence</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Automatically approve extractions with 95% confidence or higher
                        </p>
                      </div>
                      <Badge variant="success">Enabled</Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">Smart field validation</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Cross-reference extracted data with existing records
                        </p>
                      </div>
                      <Badge variant="success">Enabled</Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">Duplicate detection</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Prevent processing of duplicate documents
                        </p>
                      </div>
                      <Badge variant="success">Enabled</Badge>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button variant="secondary">
                    <Save className="h-4 w-4 mr-2" />
                    Save Settings
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Document Viewer Dialog */}
      <Dialog open={showDocumentViewer} onOpenChange={setShowDocumentViewer}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Document Viewer - {selectedDocument?.filename}</DialogTitle>
          </DialogHeader>
          {selectedDocument && (
            <div className="space-y-4">
              <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4 min-h-96 flex items-center justify-center">
                <div className="text-center">
                  <FileImage className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">
                    Document preview not available in demo
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-3">Extracted Data</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(selectedDocument.extractedData).map(([key, value]) => (
                    <div key={key} className="p-3 border rounded">
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400 capitalize">
                        {key.replace('_', ' ')}
                      </p>
                      <p className="font-medium">
                        {Array.isArray(value as any [])
                          ? `${(value as any[]).length} items`
                          : typeof value === 'number'
                            ? `$${(value as number).toLocaleString()}`
                            : typeof value === 'string'
                            ? value
                            : 'N/A'
                        }
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t">
                <div className="flex items-center gap-2">
                  <Badge variant={getStatusColor(selectedDocument.status) as any}>
                    {selectedDocument.status.replace('_', ' ')}
                  </Badge>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Confidence: {selectedDocument.confidence.toFixed(1)}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="secondary">
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                  {selectedDocument.status === 'needs_review' && (
                    <Button onClick={() => {
                      setShowDocumentViewer(false);
                      setShowFieldEditor(true);
                    }}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Fields
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Field Editor Dialog */}
      <Dialog open={showFieldEditor} onOpenChange={setShowFieldEditor}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Extracted Fields</DialogTitle>
          </DialogHeader>
          {selectedDocument && (
            <div className="space-y-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Review and correct the extracted data from {selectedDocument.filename}
              </div>

              {Object.entries(selectedDocument.extractedData).map(([key, value]) => (
                <div key={key} className="space-y-2">
                  <label className="text-sm font-medium capitalize">
                    {key.replace('_', ' ')}
                  </label>
                  <Input
                    defaultValue={String(value)}
                    onChange={(e) => handleFieldCorrection(selectedDocument.id, key, e.target.value)}
                  />
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="secondary" onClick={() => setShowFieldEditor(false)}>
                  Cancel
                </Button>
                <Button onClick={() => {
                  setShowFieldEditor(false);
                  toast('Changes saved successfully', 'success');
                }}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
