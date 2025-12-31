import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';

// Export utilities
export interface ExportOptions {
  format: 'csv' | 'xlsx' | 'json';
  filename?: string;
  includeHeaders?: boolean;
  dateFormat?: string;
}

export function exportToCSV(data: any[], filename: string = 'export.csv') {
  if (data.length === 0) {
    throw new Error('No data to export');
  }

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        if (value === null || value === undefined) return '';
        const stringValue = String(value);
        // Escape quotes and wrap in quotes if contains comma, quote, or newline
        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
          return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
      }).join(',')
    )
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  saveAs(blob, filename);
}

export function exportToXLSX(data: any[], filename: string = 'export.xlsx') {
  if (data.length === 0) {
    throw new Error('No data to export');
  }

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
  
  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  saveAs(blob, filename);
}

export function exportToJSON(data: any[], filename: string = 'export.json') {
  if (data.length === 0) {
    throw new Error('No data to export');
  }

  const jsonContent = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json' });
  saveAs(blob, filename);
}

export function exportData(data: any[], options: ExportOptions) {
  const filename = options.filename || `export-${new Date().toISOString().split('T')[0]}`;
  
  switch (options.format) {
    case 'csv':
      exportToCSV(data, `${filename}.csv`);
      break;
    case 'xlsx':
      exportToXLSX(data, `${filename}.xlsx`);
      break;
    case 'json':
      exportToJSON(data, `${filename}.json`);
      break;
    default:
      throw new Error(`Unsupported export format: ${options.format}`);
  }
}

// Import utilities
export interface ImportOptions {
  format: 'csv' | 'xlsx' | 'json';
  validateSchema?: (data: any[]) => boolean;
  transformData?: (data: any[]) => any[];
  onProgress?: (progress: number) => void;
}

export function parseCSV(content: string): any[] {
  const lines = content.split('\n').filter(line => line.trim());
  if (lines.length === 0) {
    throw new Error('Empty CSV file');
  }

  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
  const data = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === headers.length) {
      const row: any = {};
      headers.forEach((header, index) => {
        row[header] = values[index];
      });
      data.push(row);
    }
  }

  return data;
}

function parseCSVLine(line: string): string[] {
  const result = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // Skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  
  result.push(current.trim());
  return result;
}

export function parseXLSX(file: File): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        resolve(jsonData);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
}

export function parseJSON(content: string): any[] {
  try {
    const data = JSON.parse(content);
    if (Array.isArray(data)) {
      return data;
    } else if (typeof data === 'object' && data !== null) {
      return [data];
    } else {
      throw new Error('Invalid JSON structure');
    }
  } catch (error) {
    throw new Error(`Failed to parse JSON: ${error}`);
  }
}

export async function importData(
  file: File, 
  options: ImportOptions
): Promise<any[]> {
  const content = await file.text();
  let data: any[];

  try {
    switch (options.format) {
      case 'csv':
        data = parseCSV(content);
        break;
      case 'xlsx':
        data = await parseXLSX(file);
        break;
      case 'json':
        data = parseJSON(content);
        break;
      default:
        throw new Error(`Unsupported import format: ${options.format}`);
    }

    // Validate schema if provided
    if (options.validateSchema && !options.validateSchema(data)) {
      throw new Error('Data validation failed');
    }

    // Transform data if provided
    if (options.transformData) {
      data = options.transformData(data);
    }

    return data;
  } catch (error) {
    throw new Error(`Import failed: ${error}`);
  }
}

// Specific export functions for different data types
export function exportExpenses(expenses: any[], options: ExportOptions) {
  const expenseData = expenses.map(expense => ({
    ID: expense.id,
    Date: new Date(expense.date).toLocaleDateString(),
    Amount: expense.amount,
    Currency: expense.currency,
    Category: expense.category,
    Description: expense.description,
    Merchant: expense.merchant || '',
    Status: expense.status,
    Employee: expense.employeeName,
    Project: expense.project?.name || '',
    Notes: expense.notes || ''
  }));

  exportData(expenseData, options);
}

export function exportEmployees(employees: any[], options: ExportOptions) {
  const employeeData = employees.map(employee => ({
    ID: employee.id,
    Name: employee.name,
    Email: employee.email,
    Role: employee.role,
    Department: employee.department,
    Position: employee.position,
    Salary: employee.salary,
    'Hire Date': new Date(employee.hireDate).toLocaleDateString(),
    Status: employee.status,
    Phone: employee.phone || '',
    Address: employee.address || '',
    Manager: employee.manager?.name || ''
  }));

  exportData(employeeData, options);
}

export function exportProjects(projects: any[], options: ExportOptions) {
  const projectData = projects.map(project => ({
    ID: project.id,
    Name: project.name,
    Description: project.description || '',
    'Start Date': new Date(project.startDate).toLocaleDateString(),
    'End Date': project.endDate ? new Date(project.endDate).toLocaleDateString() : '',
    Status: project.status,
    Budget: project.budget || '',
    Client: project.client?.name || '',
    Manager: project.manager?.name || ''
  }));

  exportData(projectData, options);
}

// Validation schemas for imports
export const expenseImportSchema = {
  required: ['amount', 'category', 'description', 'date'],
  optional: ['merchant', 'notes', 'projectId'],
  types: {
    amount: 'number',
    category: 'string',
    description: 'string',
    date: 'date',
    merchant: 'string',
    notes: 'string',
    projectId: 'string'
  }
};

export const employeeImportSchema = {
  required: ['name', 'email', 'role', 'department', 'position', 'salary', 'hireDate'],
  optional: ['phone', 'address', 'managerId'],
  types: {
    name: 'string',
    email: 'string',
    role: 'string',
    department: 'string',
    position: 'string',
    salary: 'number',
    hireDate: 'date',
    phone: 'string',
    address: 'string',
    managerId: 'string'
  }
};

export function validateImportData(data: any[], schema: any): boolean {
  if (!Array.isArray(data) || data.length === 0) {
    return false;
  }

  return data.every(row => {
    // Check required fields
    for (const field of schema.required) {
      if (!(field in row) || row[field] === null || row[field] === undefined) {
        return false;
      }
    }

    // Check field types
    for (const [field, type] of Object.entries(schema.types)) {
      if (field in row && row[field] !== null && row[field] !== undefined) {
        switch (type) {
          case 'number':
            if (isNaN(Number(row[field]))) return false;
            break;
          case 'date':
            if (isNaN(Date.parse(row[field]))) return false;
            break;
          case 'string':
            if (typeof row[field] !== 'string') return false;
            break;
        }
      }
    }

    return true;
  });
}
