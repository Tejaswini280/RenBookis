import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';
import { Download, Upload, Trash2, Plus, Settings } from 'lucide-react';

const meta: Meta<typeof Button> = {
  title: 'UI/Button',
  component: Button,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'A versatile button component with multiple variants, sizes, and states.'
      }
    }
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: { type: 'select' },
        options: ['primary', 'secondary', 'danger', 'ghost'],
      description: 'Button style variant'
    },
    size: {
      control: { type: 'select' },
      options: ['sm', 'default', 'lg', 'xl'],
      description: 'Button size'
    },
    disabled: {
      control: 'boolean',
      description: 'Disabled state'
    },
    isLoading: {
      control: 'boolean',
      description: 'Loading state'
    },
    leftIcon: {
      control: false,
      description: 'Icon to display on the left'
    },
    rightIcon: {
      control: false,
      description: 'Icon to display on the right'
    },
    children: {
      control: 'text',
      description: 'Button content'
    },
    onClick: {
      action: 'clicked',
      description: 'Click handler'
    }
  }
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Default: Story = {
  args: {
    children: 'Button',
  }
};

export const Variants: Story = {
  render: () => (
    <div className="space-y-4">
      <div className="space-x-2">
        <Button variant="primary">Default</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="primary">Link</Button>
      </div>
      <div className="space-x-2">
        <Button variant="danger">Destructive</Button>
        <Button variant="primary">Success</Button>
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'All button variants displayed together.'
      }
    }
  }
};

export const Sizes: Story = {
  render: () => (
    <div className="space-x-2">
      <Button size="sm">Small</Button>
      <Button size="md">Default</Button>
      <Button size="lg">Large</Button>
      <Button size="lg">Extra Large</Button>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'All button sizes displayed together.'
      }
    }
  }
};

export const WithIcons: Story = {
  render: () => (
    <div className="space-y-4">
      <div className="space-x-2">
        <Button leftIcon={<Plus className="h-4 w-4" />}>Add Item</Button>
        <Button leftIcon={<Upload className="h-4 w-4" />}>Upload</Button>
        <Button leftIcon={<Download className="h-4 w-4" />}>Download</Button>
      </div>
      <div className="space-x-2">
        <Button rightIcon={<Settings className="h-4 w-4" />}>Settings</Button>
        <Button rightIcon={<Trash2 className="h-4 w-4" />}>Delete</Button>
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Buttons with icons on left and right sides.'
      }
    }
  }
};

export const States: Story = {
  render: () => (
    <div className="space-x-2">
      <Button>Normal</Button>
      <Button disabled>Disabled</Button>
      <Button isLoading>Loading</Button>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Different button states: normal, disabled, and loading.'
      }
    }
  }
};

export const InCard: Story = {
  render: () => (
    <div className="max-w-md">
      <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-medium mb-4">Card Actions</h3>
        <p className="text-sm text-gray-600 mb-4">
          This card demonstrates how buttons look within card components.
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm">Cancel</Button>
          <Button size="sm">Save Changes</Button>
        </div>
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Buttons displayed within a card component context.'
      }
    }
  }
};

export const FormActions: Story = {
  render: () => (
    <div className="max-w-md space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium">Email</label>
        <input
          type="email"
          className="w-full px-3 py-2 border border-gray-300 rounded-md"
          placeholder="Enter your email"
        />
      </div>
      <div className="flex gap-2 justify-end">
        <Button variant="secondary">Cancel</Button>
        <Button>Submit</Button>
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Typical form action buttons layout.'
      }
    }
  }
};

export const ActionButtons: Story = {
  render: () => (
    <div className="space-y-2">
      <Button className="w-full justify-start" leftIcon={<Plus className="h-4 w-4" />}>
        Create New Project
      </Button>
      <Button variant="secondary" className="w-full justify-start" leftIcon={<Upload className="h-4 w-4" />}>
        Import Data
      </Button>
      <Button variant="ghost" className="w-full justify-start" leftIcon={<Settings className="h-4 w-4" />}>
        Settings
      </Button>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Full-width action buttons commonly used in navigation or menus.'
      }
    }
  }
};
