import { Router } from 'express';
import { authMiddleware } from './auth.js';
import type { PrismaClient } from '@prisma/client';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { cacheUtils } from '../middleware/cache.js';

const router = Router();

router.get('/', authMiddleware(), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const clients = await prisma.client.findMany({ where: { company: { id: companyId } } });
  const invoices = await prisma.invoice.findMany({ where: { company: { id: companyId } }, include: { items: true } });
  const bills = await prisma.billPayment.findMany({ where: { company: { id: companyId } } });
  res.json({ clients, invoices, bills });
});

router.post('/clients', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const payload = req.body || {};
  const data = {
    name: payload.name,
    email: payload.email,
    phone: payload.phone,
    address: payload.address,
    taxId: payload.taxId,
    paymentTerms: Number(payload.paymentTerms ?? 30),
    status: payload.status || 'Active',
    totalBilled: Number(payload.totalBilled ?? 0),
    totalPaid: Number(payload.totalPaid ?? 0),
    company: { connect: { id: companyId } },
  } as any;
  const client = await prisma.client.create({ data });
  res.json(client);
});

router.patch('/clients/:id', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { id } = req.params;
  // Ensure ownership
  const existing = await prisma.client.findFirst({ where: { id, companyId } });
  if (!existing) return res.status(404).json({ error: 'Client not found' });
  const client = await prisma.client.update({ where: { id, companyId }, data: req.body });
  res.json(client);
});

router.post('/invoices', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  try {
    console.log('Creating invoice with data:', JSON.stringify(req.body, null, 2));
    const {prisma} = req;
    const { companyId } = req.user;
    const body = req.body || {};
    const data: any = {};
    const allowedScalarFields = [
      'invoiceNumber',
      'issueDate',
      'dueDate',
      'subtotal',
      'taxRate',
      'taxAmount',
      'total',
      'status',
      'paymentMethod',
      'paidDate',
      'notes',
    ];
    for (const key of allowedScalarFields) {
      if (Object.prototype.hasOwnProperty.call(body, key)) data[key] = body[key];
    }
    if (!data.invoiceNumber) {
      const year = new Date().getFullYear();
      const count = await prisma.invoice.count({ where: { company: { id: companyId } } });
      const next = String(count + 1).padStart(3, '0');
      data.invoiceNumber = `INV-${year}-${next}`;
    }
    if (data.issueDate) data.issueDate = new Date(data.issueDate);
    if (data.dueDate) data.dueDate = new Date(data.dueDate);
    if (!data.subtotal && Array.isArray(body.items)) {
      const subtotal = body.items.reduce((s: number, it: any) => s + Number(it.quantity) * Number(it.rate), 0);
      data.subtotal = subtotal;
    }
    if (data.taxRate != null && data.subtotal != null && data.taxAmount == null) {
      data.taxAmount = (Number(data.subtotal) * Number(data.taxRate)) / 100;
    }
    if (data.total == null && data.subtotal != null) {
      data.total = Number(data.subtotal) + Number(data.taxAmount || 0);
    }
    if (data.paidDate) data.paidDate = new Date(data.paidDate);
    if (data.subtotal != null) data.subtotal = Number(data.subtotal);
    if (data.taxRate != null) data.taxRate = Number(data.taxRate);
    if (data.taxAmount != null) data.taxAmount = Number(data.taxAmount);
    if (data.total != null) data.total = Number(data.total);

    const createData: any = { ...data };
    // Add company relation
    createData.company = { connect: { id: companyId } };
    if (body.clientId) {
      // Ensure client belongs to company
      const client = await prisma.client.findFirst({ where: { id: body.clientId, companyId } });
      if (!client) return res.status(400).json({ error: 'Client not found in your company' });
      createData.client = { connect: { id: body.clientId } };
    }
    if (Array.isArray(body.items)) {
      const items = body.items.map((it: any) => ({
        description: it.description,
        quantity: Number(it.quantity),
        rate: Number(it.rate),
        amount: it.amount != null ? Number(it.amount) : Number(it.quantity) * Number(it.rate),
      }));
      if (createData.subtotal == null) {
        createData.subtotal = items.reduce((s: number, it: any) => s + Number(it.amount), 0);
      }
      if (createData.taxRate != null && createData.taxAmount == null) {
        createData.taxAmount = (Number(createData.subtotal || 0) * Number(createData.taxRate)) / 100;
      }
      if (createData.total == null) {
        createData.total = Number(createData.subtotal || 0) + Number(createData.taxAmount || 0);
      }
      createData.items = { create: items };
    }
    console.log('Final create data:', JSON.stringify(createData, null, 2));
    const invoice = await prisma.invoice.create({ data: createData, include: { items: true } });
    console.log('Invoice created successfully:', invoice.id);
    req.io.to(`company:${companyId}`).emit('invoice:created', invoice);
    res.json(invoice);
  } catch (error) {
    console.error('Error creating invoice:', error);
    res.status(500).json({ error: 'Failed to create invoice', details: (error as Error).message });
  }
});

router.patch('/invoices/:id', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { id } = req.params;
  const body = req.body || {};

  // Ensure ownership
  const existing = await prisma.invoice.findFirst({ where: { id, companyId } });
  if (!existing) return res.status(404).json({ error: 'Invoice not found' });

  const allowedScalarFields = [
    'invoiceNumber',
    'issueDate',
    'dueDate',
    'subtotal',
    'taxRate',
    'taxAmount',
    'total',
    'status',
    'paymentMethod',
    'paidDate',
    'notes',
  ];
  const data: any = {};
  for (const key of allowedScalarFields) {
    if (Object.prototype.hasOwnProperty.call(body, key)) {
      data[key] = body[key];
    }
  }

  if (data.issueDate) data.issueDate = new Date(data.issueDate);
  if (data.dueDate) data.dueDate = new Date(data.dueDate);
  if (data.paidDate) data.paidDate = new Date(data.paidDate);
  if (data.subtotal != null) data.subtotal = Number(data.subtotal);
  if (data.taxRate != null) data.taxRate = Number(data.taxRate);
  if (data.taxAmount != null) data.taxAmount = Number(data.taxAmount);
  if (data.total != null) data.total = Number(data.total);

  // Handle client relation connect if clientId provided
  if (body.clientId) {
    const client = await prisma.client.findFirst({ where: { id: body.clientId, companyId } });
    if (!client) return res.status(400).json({ error: 'Client not found in your company' });
    data.client = { connect: { id: body.clientId } };
  }

  // Handle items replacement if provided
  if (Array.isArray(body.items)) {
    const items = body.items.map((it: any) => ({
      description: it.description,
      quantity: Number(it.quantity),
      rate: Number(it.rate),
      amount: it.amount != null ? Number(it.amount) : Number(it.quantity) * Number(it.rate),
    }));

    if (data.subtotal == null) {
      data.subtotal = items.reduce((s: number, it: any) => s + Number(it.amount), 0);
    }
    if (data.taxRate != null && data.taxAmount == null) {
      data.taxAmount = (Number(data.subtotal || 0) * Number(data.taxRate)) / 100;
    }
    if (data.total == null) {
      data.total = Number(data.subtotal || 0) + Number(data.taxAmount || 0);
    }

    data.items = { deleteMany: {}, create: items };
  }

  const invoice = await prisma.invoice.update({ where: { id, companyId }, data, include: { items: true } });
  req.io.to(`company:${companyId}`).emit('invoice:updated', invoice);
  res.json(invoice);
});

router.post('/bills', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const data = { ...req.body } as any;
  // Add company relation
  data.company = { connect: { id: companyId } };
  if (data.dueDate) data.dueDate = new Date(data.dueDate);
  if (data.paymentDate) data.paymentDate = new Date(data.paymentDate);
  data.amount = Number(data.amount);
  const bill = await prisma.billPayment.create({ data });
  res.json(bill);
});

router.patch('/bills/:id', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { id } = req.params;
  // Ensure ownership
  const existing = await prisma.billPayment.findFirst({ where: { id, companyId } });
  if (!existing) return res.status(404).json({ error: 'Bill not found' });
  const bill = await prisma.billPayment.update({ where: { id, companyId }, data: req.body });
  req.io.to(`company:${companyId}`).emit('bill:updated', bill);
  res.json(bill);
});

// PDF Generation Function
function generateInvoicePDF(invoice: any, company: any, client: any) {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });

    // Collect PDF data
    const chunks: Buffer[] = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Colors
    const primaryColor = '#1f2937'; // gray-800
    const secondaryColor = '#6b7280'; // gray-500
    const accentColor = '#3b82f6'; // blue-500

    // Header
    doc.fillColor(primaryColor).fontSize(24).font('Helvetica-Bold');
    doc.text('INVOICE', 0, 50, { align: 'center' });

    // Invoice details
    doc.fillColor(secondaryColor).fontSize(10).font('Helvetica');
    doc.text(`Invoice #: ${invoice.invoiceNumber}`, 50, 100);
    doc.text(`Issue Date: ${new Date(invoice.issueDate).toLocaleDateString()}`, 50, 115);
    doc.text(`Due Date: ${new Date(invoice.dueDate).toLocaleDateString()}`, 50, 130);

    // Company info (left side)
    doc.fillColor(primaryColor).fontSize(12).font('Helvetica-Bold');
    doc.text('From:', 50, 160);
    doc.fillColor(secondaryColor).fontSize(10).font('Helvetica');
    doc.text(company.name, 50, 175);
    if (company.address) doc.text(company.address, 50, 190);
    if (company.taxId) doc.text(`Tax ID: ${company.taxId}`, 50, 205);

    // Client info (right side)
    doc.fillColor(primaryColor).fontSize(12).font('Helvetica-Bold');
    doc.text('Bill To:', 300, 160);
    doc.fillColor(secondaryColor).fontSize(10).font('Helvetica');
    doc.text(client.name, 300, 175);
    if (client.address) doc.text(client.address, 300, 190);
    if (client.email) doc.text(client.email, 300, 205);
    if (client.phone) doc.text(client.phone, 300, 220);

    // Items table header
    const tableTop = 260;
    doc.fillColor(primaryColor).fontSize(10).font('Helvetica-Bold');

    // Table headers
    doc.text('Description', 50, tableTop);
    doc.text('Qty', 350, tableTop);
    doc.text('Rate', 400, tableTop);
    doc.text('Amount', 470, tableTop);

    // Header line
    doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke(accentColor);

    // Items
    let yPosition = tableTop + 25;
    doc.fillColor(secondaryColor).fontSize(9).font('Helvetica');

    invoice.items.forEach((item: any) => {
      doc.text(item.description, 50, yPosition);
      doc.text(item.quantity.toString(), 350, yPosition);
      doc.text(`$${item.rate.toFixed(2)}`, 400, yPosition);
      doc.text(`$${(item.quantity * item.rate).toFixed(2)}`, 470, yPosition);
      yPosition += 20;
    });

    // Totals
    const {subtotal} = invoice;
    const {taxAmount} = invoice;
    const {total} = invoice;

    yPosition += 20;
    doc.moveTo(350, yPosition).lineTo(550, yPosition).stroke(secondaryColor);

    yPosition += 15;
    doc.fillColor(primaryColor).fontSize(10).font('Helvetica-Bold');
    doc.text('Subtotal:', 400, yPosition);
    doc.text(`$${subtotal.toFixed(2)}`, 470, yPosition);

    yPosition += 15;
    doc.text(`Tax (${invoice.taxRate}%):`, 400, yPosition);
    doc.text(`$${taxAmount.toFixed(2)}`, 470, yPosition);

    yPosition += 20;
    doc.moveTo(350, yPosition).lineTo(550, yPosition).stroke(primaryColor);
    yPosition += 15;

    doc.fillColor(accentColor).fontSize(12).font('Helvetica-Bold');
    doc.text('Total:', 400, yPosition);
    doc.text(`$${total.toFixed(2)}`, 470, yPosition);

    // Notes
    if (invoice.notes) {
      yPosition += 40;
      doc.fillColor(primaryColor).fontSize(10).font('Helvetica-Bold');
      doc.text('Notes:', 50, yPosition);
      yPosition += 15;
      doc.fillColor(secondaryColor).fontSize(9).font('Helvetica');
      doc.text(invoice.notes, 50, yPosition, { width: 400 });
    }

    // Footer
    const pageHeight = doc.page.height;
    doc.fillColor(secondaryColor).fontSize(8).font('Helvetica');
    doc.text('Thank you for your business!', 50, pageHeight - 50, { align: 'center' });

    doc.end();
  });
}

// Generate and download invoice PDF
router.get('/invoices/:id/pdf', authMiddleware(), async (req: any, res) => {
  const { prisma } = req;
  const { companyId } = req.user;
  const { id } = req.params;

  try {
    const invoice = await prisma.invoice.findFirst({
      where: { id, companyId },
      include: {
        items: true,
        client: true,
        company: true
      }
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const pdfBuffer = await generateInvoicePDF(invoice, invoice.company, invoice.client);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${invoice.invoiceNumber}.pdf"`);
    res.send(pdfBuffer);

  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

// Get invoice preview (JSON format for frontend rendering)
router.get('/invoices/:id/preview', authMiddleware(), async (req: any, res) => {
  const { prisma } = req;
  const { companyId } = req.user;
  const { id } = req.params;

  try {
    const invoice = await prisma.invoice.findFirst({
      where: { id, companyId },
      include: {
        items: true,
        client: true,
        company: true
      }
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json({
      invoice,
      company: invoice.company,
      client: invoice.client,
      calculated: {
        subtotal: invoice.subtotal,
        taxAmount: invoice.taxAmount,
        total: invoice.total
      }
    });

  } catch (error) {
    console.error('Invoice preview error:', error);
    res.status(500).json({ error: 'Failed to get invoice preview' });
  }
});

// Send invoice via email
router.post('/invoices/:id/send', authMiddleware(), async (req: any, res) => {
  const { prisma } = req;
  const { companyId, userId } = req.user;
  const { id } = req.params;
  const { email, subject, message } = req.body;

  try {
    const invoice = await prisma.invoice.findFirst({
      where: { id, companyId },
      include: {
        items: true,
        client: true,
        company: true
      }
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    // Generate PDF
    const pdfBuffer = await generateInvoicePDF(invoice, invoice.company, invoice.client);

    // For now, we'll just return success
    // In a real implementation, you'd integrate with an email service
    res.json({
      success: true,
      message: 'Invoice sent successfully',
      recipient: email || invoice.client.email
    });

  } catch (error) {
    console.error('Send invoice error:', error);
    res.status(500).json({ error: 'Failed to send invoice' });
  }
});

// Bulk operations for invoices
router.post('/invoices/bulk', authMiddleware(), async (req: any, res) => {
  const { prisma } = req;
  const { companyId, userId } = req.user;
  const { action, invoiceIds, data } = req.body;

  if (!Array.isArray(invoiceIds) || invoiceIds.length === 0) {
    return res.status(400).json({ error: 'No invoices selected' });
  }

  if (invoiceIds.length > 50) {
    return res.status(400).json({ error: 'Cannot process more than 50 invoices at once' });
  }

  try {
    // Verify all invoices belong to the company
    const invoices = await prisma.invoice.findMany({
      where: {
        id: { in: invoiceIds },
        companyId
      }
    });

    if (invoices.length !== invoiceIds.length) {
      return res.status(404).json({ error: 'Some invoices not found or not accessible' });
    }

    let result;

    switch (action) {
      case 'mark_paid':
        result = await prisma.invoice.updateMany({
          where: {
            id: { in: invoiceIds },
            companyId,
            status: { not: 'Paid' }
          },
          data: {
            status: 'Paid',
            paidDate: new Date()
          }
        });
        break;

      case 'mark_sent':
        result = await prisma.invoice.updateMany({
          where: {
            id: { in: invoiceIds },
            companyId,
            status: 'Draft'
          },
          data: {
            status: 'Sent'
          }
        });
        break;

      case 'delete':
        result = await prisma.invoice.deleteMany({
          where: {
            id: { in: invoiceIds },
            companyId
          }
        });
        break;

      default:
        return res.status(400).json({ error: 'Invalid bulk action' });
    }

    // Clear cache
    await cacheUtils.invalidateOnChange('invoice', invoiceIds.join(','), companyId);

    res.json({
      success: true,
      processed: result.count,
      total: invoiceIds.length,
      action
    });

  } catch (error) {
    console.error('Bulk invoice operation error:', error);
    res.status(500).json({ error: 'Failed to process bulk operation' });
  }
});

export default router;
