import type { Meta, StoryObj } from '@storybook/react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from './Table';
import { Button } from './Button';
import { Badge } from './Badge';
import { Avatar, AvatarFallback, AvatarImage } from './Avatar';
import { Checkbox } from './Checkbox';
import { MoreHorizontal, Edit, Trash2, Eye, Download } from 'lucide-react';
import { useState } from 'react';

const meta: Meta<typeof Table> = {
  title: 'UI/Table',
  component: Table,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: 'A flexible table component with sorting, selection, and responsive design.'
      }
    }
  },
  tags: ['autodocs'],
  argTypes: {
    children: {
      control: false,
      description: 'Table content (header and body)'
    }
  }
};

export default meta;
type Story = StoryObj<typeof Table>;

// Sample data for stories
const expenseData = [
  {
    id: '1',
    date: '2024-01-15',
    description: 'Office Supplies',
    category: 'Equipment',
    amount: 299.99,
    status: 'approved',
    vendor: 'Staples'
  },
  {
    id: '2',
    date: '2024-01-14',
    description: 'Team Lunch',
    category: 'Meals',
    amount: 125.50,
    status: 'pending',
    vendor: 'Local Restaurant'
  },
  {
    id: '3',
    date: '2024-01-13',
    description: 'Software License',
    category: 'Software',
    amount: 49.99,
    status: 'approved',
    vendor: 'Adobe'
  },
  {
    id: '4',
    date: '2024-01-12',
    description: 'Travel to Conference',
    category: 'Travel',
    amount: 450.00,
    status: 'rejected',
    vendor: 'United Airlines'
  }
];

const userData = [
  { id: '1', name: 'Alice Johnson', email: 'alice@example.com', role: 'Admin', status: 'active', avatar: 'AJ' },
  { id: '2', name: 'Bob Smith', email: 'bob@example.com', role: 'Manager', status: 'active', avatar: 'BS' },
  { id: '3', name: 'Carol Davis', email: 'carol@example.com', role: 'Employee', status: 'inactive', avatar: 'CD' },
  { id: '4', name: 'David Wilson', email: 'david@example.com', role: 'Employee', status: 'active', avatar: 'DW' }
];

export const Basic: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Description</TableHead>
          <TableHead>Category</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {expenseData.map((expense) => (
          <TableRow key={expense.id}>
            <TableCell>{expense.date}</TableCell>
            <TableCell>{expense.description}</TableCell>
            <TableCell>{expense.category}</TableCell>
            <TableCell className="text-right">${expense.amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
};

export const WithSelection: Story = {
  render: () => {
    const [selectedRows, setSelectedRows] = useState<string[]>([]);

    const handleSelectAll = (checked: boolean) => {
      if (checked) {
        setSelectedRows(expenseData.map(expense => expense.id));
      } else {
        setSelectedRows([]);
      }
    };

    const handleSelectRow = (id: string, checked: boolean) => {
      if (checked) {
        setSelectedRows(prev => [...prev, id]);
      } else {
        setSelectedRows(prev => prev.filter(rowId => rowId !== id));
      }
    };

    return (
      <div>
        <div className="mb-4">
          <p className="text-sm text-gray-600">
            Selected: {selectedRows.length} of {expenseData.length} rows
          </p>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  checked={selectedRows.length === expenseData.length}
                  onCheckedChange={handleSelectAll}
                />
              </TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenseData.map((expense) => (
              <TableRow key={expense.id}>
                <TableCell>
                  <Checkbox
                    checked={selectedRows.includes(expense.id)}
                    onCheckedChange={(checked) => handleSelectRow(expense.id, checked as boolean)}
                  />
                </TableCell>
                <TableCell>{expense.date}</TableCell>
                <TableCell>{expense.description}</TableCell>
                <TableCell>{expense.category}</TableCell>
                <TableCell className="text-right">${expense.amount}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }
};

export const WithStatusBadges: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Description</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {expenseData.map((expense) => (
          <TableRow key={expense.id}>
            <TableCell>{expense.date}</TableCell>
            <TableCell>{expense.description}</TableCell>
            <TableCell>{expense.category}</TableCell>
            <TableCell>
              <Badge
                variant={
                  expense.status === 'approved' ? 'success' :
                  expense.status === 'pending' ? 'warning' :
                  'danger'
                }
              >
                {expense.status}
              </Badge>
            </TableCell>
            <TableCell className="text-right">${expense.amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
};

export const WithAvatars: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>User</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {userData.map((user) => (
          <TableRow key={user.id}>
            <TableCell>
              <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarImage src="" alt={user.name} />
                  <AvatarFallback>{user.avatar}</AvatarFallback>
                </Avatar>
                <span className="font-medium">{user.name}</span>
              </div>
            </TableCell>
            <TableCell>{user.email}</TableCell>
            <TableCell>{user.role}</TableCell>
            <TableCell>
              <Badge variant={user.status === 'active' ? 'success' : 'secondary'}>
                {user.status}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <Button variant="ghost" size="sm">
                <Edit className="h-4 w-4" />
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
};

export const WithActions: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Description</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {expenseData.map((expense) => (
          <TableRow key={expense.id}>
            <TableCell className="font-medium">{expense.description}</TableCell>
            <TableCell>{expense.category}</TableCell>
            <TableCell>
              <Badge
                variant={
                  expense.status === 'approved' ? 'success' :
                  expense.status === 'pending' ? 'warning' :
                'danger'
                }
              >
                {expense.status}
              </Badge>
            </TableCell>
            <TableCell className="text-right">${expense.amount}</TableCell>
            <TableCell className="text-right">
              <div className="flex items-center justify-end gap-2">
                <Button variant="ghost" size="sm">
                  <Eye className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm">
                  <Edit className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
};

export const DataTable: Story = {
  render: () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Expense Reports</h3>
          <p className="text-sm text-gray-600">Manage and track company expenses</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button size="sm">Add Expense</Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Vendor</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {expenseData.map((expense) => (
            <TableRow key={expense.id}>
              <TableCell>{expense.date}</TableCell>
              <TableCell className="font-medium">{expense.description}</TableCell>
              <TableCell>{expense.vendor}</TableCell>
              <TableCell>{expense.category}</TableCell>
              <TableCell>
                <Badge
                  variant={
                    expense.status === 'approved' ? 'success' :
                    expense.status === 'pending' ? 'warning' :
                    'danger'
                  }
                >
                  {expense.status}
                </Badge>
              </TableCell>
              <TableCell className="text-right font-medium">${expense.amount}</TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          Showing {expenseData.length} of {expenseData.length} expenses
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" disabled>Previous</Button>
          <Button variant="secondary" size="sm" disabled>Next</Button>
        </div>
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Complete data table with header actions, pagination, and full functionality.'
      }
    }
  }
};

export const Dense: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow className="h-8">
          <TableHead className="text-xs">ID</TableHead>
          <TableHead className="text-xs">Name</TableHead>
          <TableHead className="text-xs">Email</TableHead>
          <TableHead className="text-xs">Role</TableHead>
          <TableHead className="text-xs">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {userData.map((user) => (
          <TableRow key={user.id} className="h-8">
            <TableCell className="text-xs">{user.id}</TableCell>
            <TableCell className="text-xs font-medium">{user.name}</TableCell>
            <TableCell className="text-xs">{user.email}</TableCell>
            <TableCell className="text-xs">{user.role}</TableCell>
            <TableCell>
              <Badge variant={user.status === 'active' ? 'success' : 'secondary'}>
                {user.status}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Dense table variant for displaying more data in less space.'
      }
    }
  }
};
