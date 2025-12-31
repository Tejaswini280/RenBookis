import type { Meta, StoryObj } from '@storybook/react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './Card';
import { Button } from './Button';
import { Badge } from './Badge';

const meta: Meta<typeof Card> = {
  title: 'UI/Card',
  component: Card,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'A versatile card component for displaying content in organized sections.'
      }
    }
  },
  tags: ['autodocs'],
  argTypes: {
    children: {
      control: false,
      description: 'Card content'
    },
    className: {
      control: 'text',
      description: 'Additional CSS classes'
    }
  }
};

export default meta;
type Story = StoryObj<typeof Card>;

export const Default: Story = {
  args: {
    children: (
      <CardContent>
        <p>This is a basic card with default styling.</p>
      </CardContent>
    )
  }
};

export const WithHeader: Story = {
  args: {
    children: (
      <>
        <CardHeader>
          <CardTitle>Card Title</CardTitle>
          <CardDescription>This is a description for the card content.</CardDescription>
        </CardHeader>
        <CardContent>
          <p>The card content goes here. You can add any content you want inside the card.</p>
        </CardContent>
      </>
    )
  }
};

export const WithFooter: Story = {
  args: {
    children: (
      <>
        <CardHeader>
          <CardTitle>Project Status</CardTitle>
          <CardDescription>Current project information</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>Progress</span>
              <Badge variant="success">75% Complete</Badge>
            </div>
            <div className="flex justify-between">
              <span>Due Date</span>
              <span>Dec 31, 2024</span>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button variant="secondary" size="sm">View Details</Button>
          <Button size="sm">Edit Project</Button>
        </CardFooter>
      </>
    )
  }
};

export const Interactive: Story = {
  args: {
    children: (
      <>
        <CardHeader>
          <CardTitle>Interactive Card</CardTitle>
          <CardDescription>Hover and click interactions</CardDescription>
        </CardHeader>
        <CardContent>
          <p>This card demonstrates interactive states and hover effects.</p>
          <div className="mt-4 space-x-2">
            <Button size="sm">Action 1</Button>
            <Button variant="secondary" size="sm">Action 2</Button>
          </div>
        </CardContent>
      </>
    )
  },
  parameters: {
    docs: {
      description: {
        story: 'Demonstrates card hover states and interactive elements.'
      }
    }
  }
};

export const GridLayout: Story = {
  render: () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Revenue</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">$45,231</div>
          <p className="text-sm text-muted-foreground">+20.1% from last month</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Expenses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">$12,234</div>
          <p className="text-sm text-muted-foreground">+15.2% from last month</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profit</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">$32,997</div>
          <p className="text-sm text-muted-foreground">+7.8% from last month</p>
        </CardContent>
      </Card>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Shows cards in a responsive grid layout, common for dashboard displays.'
      }
    }
  }
};

export const LoadingState: Story = {
  args: {
    children: (
      <>
        <CardHeader>
          <CardTitle>Loading Card</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        </CardContent>
      </>
    )
  },
  parameters: {
    docs: {
      description: {
        story: 'Demonstrates loading state with skeleton placeholders.'
      }
    }
  }
};
