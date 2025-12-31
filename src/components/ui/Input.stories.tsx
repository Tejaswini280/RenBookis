import type { Meta, StoryObj } from '@storybook/react';
import { Input } from './Input';
import { Label } from './Label';
import { Button } from './Button';
import { Search, Mail, Lock, User, DollarSign } from 'lucide-react';

const meta: Meta<typeof Input> = {
  title: 'UI/Input',
  component: Input,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'A flexible input component with multiple types, states, and validation.'
      }
    }
  },
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: { type: 'select' },
      options: ['text', 'email', 'password', 'number', 'tel', 'url', 'search'],
      description: 'Input type'
    },
    placeholder: {
      control: 'text',
      description: 'Placeholder text'
    },
    disabled: {
      control: 'boolean',
      description: 'Disabled state'
    },
    error: {
      control: 'boolean',
      description: 'Error state'
    },
    icon: {
      control: false,
      description: 'Icon to display on the left'
    },
    helperText: {
      control: false,
      description: 'Icon to display on the right'
    },
    required: {
      control: 'boolean',
      description: 'Required state'
    },
    validationState: {
      control: 'select',
      options: ['valid', 'invalid', 'pending', 'default'],
      description: 'Validation state'
    },
    className: {
      control: 'text',
      description: 'Additional CSS classes'
    }
  }
};

export default meta;
type Story = StoryObj<typeof Input>;

export const Default: Story = {
  args: {
    placeholder: 'Enter text...',
    type: 'text'
  }
};

export const Types: Story = {
  render: () => (
    <div className="space-y-4 max-w-md">
      <div>
        <Label htmlFor="text">Text Input</Label>
        <Input id="text" type="text" placeholder="Enter text" />
      </div>

      <div>
        <Label htmlFor="email">Email Input</Label>
        <Input id="email" type="email" placeholder="Enter email" />
      </div>

      <div>
        <Label htmlFor="password">Password Input</Label>
        <Input id="password" type="password" placeholder="Enter password" />
      </div>

      <div>
        <Label htmlFor="number">Number Input</Label>
        <Input id="number" type="number" placeholder="Enter number" />
      </div>

      <div>
        <Label htmlFor="search">Search Input</Label>
        <Input id="search" type="search" placeholder="Search..." />
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Different input types with proper labels.'
      }
    }
  }
};

export const WithIcons: Story = {
  render: () => (
    <div className="space-y-4 max-w-md">
      <div>
        <Label htmlFor="search-icon">Search</Label>
        <Input
          id="search-icon"
          icon={<Search className="h-4 w-4" />}
          placeholder="Search for anything..."
        />
      </div>

      <div>
        <Label htmlFor="email-icon">Email</Label>
        <Input
          id="email-icon"
          icon={<Mail className="h-4 w-4" />}
          type="email"
          placeholder="your@email.com"
        />
      </div>

      <div>
        <Label htmlFor="amount">Amount</Label>
        <Input
          id="amount"
          icon={<DollarSign className="h-4 w-4" />}
          type="number"
          placeholder="0.00"
        />
      </div>

      <div>
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          icon={<User className="h-4 w-4" />}
          placeholder="Enter username"
        />
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Inputs with icons to improve visual context and user experience.'
      }
    }
  }
};

export const States: Story = {
  render: () => (
    <div className="space-y-4 max-w-md">
      <div>
        <Label htmlFor="normal">Normal State</Label>
        <Input id="normal" placeholder="Normal input" />
      </div>

      <div>
        <Label htmlFor="disabled">Disabled State</Label>
        <Input id="disabled" disabled placeholder="Disabled input" />
      </div>

      <div>
        <Label htmlFor="error">Error State</Label>
        <Input id="error" error="This field is required" placeholder="Input with error" />
        <p className="text-sm text-red-600 mt-1">This field is required</p>
      </div>

      <div>
        <Label htmlFor="readonly">Read-only State</Label>
        <Input id="readonly" readOnly defaultValue="Read-only content" />
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Different input states: normal, disabled, error, and read-only.'
      }
    }
  }
};

export const FormLayout: Story = {
  render: () => (
    <div className="max-w-md space-y-6 bg-white p-6 border border-gray-200 rounded-lg">
      <h3 className="text-lg font-medium">Contact Information</h3>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="firstName">First Name</Label>
          <Input id="firstName" placeholder="John" />
        </div>
        <div>
          <Label htmlFor="lastName">Last Name</Label>
          <Input id="lastName" placeholder="Doe" />
        </div>
      </div>

      <div>
        <Label htmlFor="email">Email Address</Label>
        <Input
          id="email"
          type="email"
          icon={<Mail className="h-4 w-4" />}
          placeholder="john.doe@example.com"
        />
      </div>

      <div>
        <Label htmlFor="phone">Phone Number</Label>
        <Input
          id="phone"
          type="tel"
          placeholder="(555) 123-4567"
        />
      </div>

      <div>
        <Label htmlFor="company">Company</Label>
        <Input id="company" placeholder="Acme Corp" />
      </div>

      <div className="flex gap-2 pt-4">
        <Button variant="secondary" className="flex-1">Cancel</Button>
        <Button className="flex-1">Save Contact</Button>
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Complete form layout with various input types and proper spacing.'
      }
    }
  }
};

export const Validation: Story = {
  render: () => (
    <div className="max-w-md space-y-4">
      <div>
        <Label htmlFor="valid-email">Valid Email</Label>
        <Input
          id="valid-email"
          type="email"
          icon={<Mail className="h-4 w-4" />}
          placeholder="user@example.com"
        />
      </div>

      <div>
        <Label htmlFor="invalid-email">Invalid Email</Label>
        <Input
          id="invalid-email"
          type="email"
          error="This field is required"
          icon={<Mail className="h-4 w-4" />}
          placeholder="invalid-email"
          defaultValue="not-an-email"
        />
        <p className="text-sm text-red-600 mt-1">Please enter a valid email address</p>
      </div>

      <div>
        <Label htmlFor="required-field">Required Field</Label>
        <Input
          id="required-field"
          error="This field is required"
          placeholder="This field is required"
        />
        <p className="text-sm text-red-600 mt-1">This field cannot be empty</p>
      </div>

      <div>
        <Label htmlFor="password-strength">Password</Label>
        <Input
          id="password-strength"
          type="password"
          icon={<Lock className="h-4 w-4" />}
          placeholder="Enter password"
        />
        <div className="flex gap-1 mt-1">
          <div className="h-1 flex-1 bg-red-200 rounded"></div>
          <div className="h-1 flex-1 bg-yellow-200 rounded"></div>
          <div className="h-1 flex-1 bg-green-200 rounded"></div>
        </div>
        <p className="text-xs text-gray-500 mt-1">Password strength: Weak</p>
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Input validation examples with error states and feedback messages.'
      }
    }
  }
};

export const SearchInterface: Story = {
  render: () => (
    <div className="max-w-2xl">
      <div className="relative">
        <Input
          type="search"
          icon={<Search className="h-5 w-5" />}
          placeholder="Search expenses, vendors, projects..."
          className="pl-10 pr-4 py-3 text-lg"
        />
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-medium mb-2">Recent Searches</h4>
          <div className="space-y-1 text-sm text-gray-600">
            <div>• Office supplies</div>
            <div>• Travel expenses</div>
            <div>• Software licenses</div>
          </div>
        </div>

        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-medium mb-2">Popular Categories</h4>
          <div className="space-y-1 text-sm text-gray-600">
            <div>• Meals & Entertainment</div>
            <div>• Transportation</div>
            <div>• Equipment</div>
          </div>
        </div>
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Search interface with enhanced styling and suggestions.'
      }
    }
  }
};
