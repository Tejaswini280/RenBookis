import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  FileText,
  Download,
  Mail,
  Eye,
  Calendar,
  DollarSign,
  User,
  Building2
} from 'lucide-react';
import { api } from '../../lib/api';
import { format } from 'date-fns';

interface InvoicePreviewProps {
  invoiceId: string;
  onClose?: () => void;
}

interface InvoicePreviewData {
  invoice: {
    id: string;
    invoiceNumber: string;
    issueDate: string;
    dueDate: string;
    subtotal: number;
    taxRate: number;
    taxAmount: number;
    total: number;
    status: string;
    notes?: string;
    items: Array<{
      description: string;
      quantity: number;
      rate: number;
    }>;
  };
  company: {
    name: string;
    address?: string;
    taxId?: string;
  };
  client: {
    name: string;
    email: string;
    address?: string;
    phone?: string;
  };
  calculated: {
    subtotal: number;
    taxAmount: number;
    total: number;
  };
}

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({ invoiceId, onClose }) => {
  const [previewData, setPreviewData] = useState<InvoicePreviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);

  useEffect(() => {
    fetchPreviewData();
  }, [invoiceId]);

  const fetchPreviewData = async () => {
    try {
      const response = await api.get(`/billing/invoices/${invoiceId}/preview`);
      setPreviewData(response);
    } catch (error) {
      console.error('Failed to fetch invoice preview:', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async () => {
    setGeneratingPDF(true);
    try {
      const response = await api.get(`/billing/invoices/${invoiceId}/pdf`);

      // Create blob link to download
      const url = window.URL.createObjectURL(new Blob([response]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice-${previewData?.invoice.invoiceNumber || invoiceId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download PDF:', error);
    } finally {
      setGeneratingPDF(false);
    }
  };

  const sendEmail = async () => {
    if (!previewData) return;

    setSendingEmail(true);
    try {
      await api.post(`/billing/invoices/${invoiceId}/send`, {
        email: previewData.client.email,
        subject: `Invoice ${previewData.invoice.invoiceNumber} from ${previewData.company.name}`,
        message: `Please find attached invoice ${previewData.invoice.invoiceNumber}.`
      });

      // Show success message
      alert('Invoice sent successfully!');
    } catch (error) {
      console.error('Failed to send email:', error);
      alert('Failed to send invoice');
    } finally {
      setSendingEmail(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </CardContent>
      </Card>
    );
  }

  if (!previewData) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-64">
          <div className="text-gray-500">Failed to load invoice preview</div>
        </CardContent>
      </Card>
    );
  }

  const { invoice, company, client, calculated } = previewData;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileText className="h-6 w-6 text-blue-600" />
          <div>
            <h2 className="text-xl font-semibold">Invoice Preview</h2>
            <p className="text-sm text-gray-600">#{invoice.invoiceNumber}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={downloadPDF}
            disabled={generatingPDF}
          >
            <Download className="h-4 w-4 mr-2" />
            {generatingPDF ? 'Generating...' : 'Download PDF'}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={sendEmail}
            disabled={sendingEmail}
          >
            <Mail className="h-4 w-4 mr-2" />
            {sendingEmail ? 'Sending...' : 'Send Email'}
          </Button>

          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
      </div>

      {/* Invoice Preview */}
      <Card>
        <CardContent className="p-8">
          {/* Invoice Header */}
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">INVOICE</h1>
              <div className="space-y-1 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>Invoice #: {invoice.invoiceNumber}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>Issue Date: {format(new Date(invoice.issueDate), 'MMM d, yyyy')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>Due Date: {format(new Date(invoice.dueDate), 'MMM d, yyyy')}</span>
                </div>
              </div>
            </div>

            <Badge variant={invoice.status === 'Paid' ? 'primary' : 'secondary'}>
              {invoice.status}
            </Badge>
          </div>

          {/* Company and Client Info */}
          <div className="grid grid-cols-2 gap-8 mb-8">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                From
              </h3>
              <div className="text-sm text-gray-600">
                <div className="font-medium text-gray-900">{company.name}</div>
                {company.address && <div>{company.address}</div>}
                {company.taxId && <div>Tax ID: {company.taxId}</div>}
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <User className="h-4 w-4" />
                Bill To
              </h3>
              <div className="text-sm text-gray-600">
                <div className="font-medium text-gray-900">{client.name}</div>
                <div>{client.email}</div>
                {client.address && <div>{client.address}</div>}
                {client.phone && <div>{client.phone}</div>}
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="mb-8">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-300">
                  <th className="text-left py-2 font-semibold text-gray-900">Description</th>
                  <th className="text-right py-2 font-semibold text-gray-900">Qty</th>
                  <th className="text-right py-2 font-semibold text-gray-900">Rate</th>
                  <th className="text-right py-2 font-semibold text-gray-900">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={index} className="border-b border-gray-200">
                    <td className="py-3 text-gray-900">{item.description}</td>
                    <td className="py-3 text-right text-gray-600">{item.quantity}</td>
                    <td className="py-3 text-right text-gray-600">${item.rate.toFixed(2)}</td>
                    <td className="py-3 text-right text-gray-600">
                      ${(item.quantity * item.rate).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end mb-8">
            <div className="w-64">
              <div className="space-y-2">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal:</span>
                  <span>${calculated.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Tax ({invoice.taxRate}%):</span>
                  <span>${calculated.taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-semibold text-gray-900 border-t border-gray-300 pt-2">
                  <span>Total:</span>
                  <span>${calculated.total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          {invoice.notes && (
            <div className="border-t border-gray-300 pt-4">
              <h4 className="font-semibold text-gray-900 mb-2">Notes</h4>
              <p className="text-sm text-gray-600">{invoice.notes}</p>
            </div>
          )}

          {/* Footer */}
          <div className="border-t border-gray-300 pt-4 mt-8 text-center text-sm text-gray-500">
            Thank you for your business!
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
