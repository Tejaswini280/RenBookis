/**
 * Chart Theme Configuration for RenBooks
 * Provides consistent colors and theming for Chart.js components
 */

import { ChartOptions, ChartData, ChartType } from 'chart.js';

// Get CSS custom property value
const getCSSVar = (name: string): string => {
  if (typeof window === 'undefined') return '#3b82f6'; // Default fallback
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#3b82f6';
};

// Chart color palette using design tokens
export const chartColors = {
  primary: getCSSVar('--color-chart-primary'),
  secondary: getCSSVar('--color-chart-secondary'),
  success: getCSSVar('--color-chart-success'),
  warning: getCSSVar('--color-chart-warning'),
  error: getCSSVar('--color-chart-error'),
  neutral: getCSSVar('--color-chart-neutral'),

  // Extended palette
  palette: [
    getCSSVar('--color-chart-palette-1'),
    getCSSVar('--color-chart-palette-2'),
    getCSSVar('--color-chart-palette-3'),
    getCSSVar('--color-chart-palette-4'),
    getCSSVar('--color-chart-palette-5'),
    getCSSVar('--color-chart-palette-6'),
    getCSSVar('--color-chart-palette-7'),
    getCSSVar('--color-chart-palette-8'),
    '#10b981', // Emerald
    '#f97316', // Orange
    '#6366f1', // Indigo
    '#ec4899', // Pink
    '#84cc16', // Lime
    '#f43f5e', // Rose
    '#06b6d4', // Sky
    '#8b5cf6', // Violet
  ]
};

// Update colors when theme changes
export const updateChartColors = (): void => {
  chartColors.primary = getCSSVar('--color-chart-primary');
  chartColors.secondary = getCSSVar('--color-chart-secondary');
  chartColors.success = getCSSVar('--color-chart-success');
  chartColors.warning = getCSSVar('--color-chart-warning');
  chartColors.error = getCSSVar('--color-chart-error');
  chartColors.neutral = getCSSVar('--color-chart-neutral');

  chartColors.palette = [
    getCSSVar('--color-chart-palette-1'),
    getCSSVar('--color-chart-palette-2'),
    getCSSVar('--color-chart-palette-3'),
    getCSSVar('--color-chart-palette-4'),
    getCSSVar('--color-chart-palette-5'),
    getCSSVar('--color-chart-palette-6'),
    getCSSVar('--color-chart-palette-7'),
    getCSSVar('--color-chart-palette-8'),
    '#34d399', // Light emerald
    '#fb923c', // Light orange
    '#8b5cf6', // Light violet
    '#f472b6', // Light pink
    '#a3e635', // Light lime
    '#fb7185', // Light rose
    '#22d3ee', // Light sky
    '#a78bfa', // Light purple
  ];
};

// Listen for theme changes
if (typeof window !== 'undefined') {
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
        updateChartColors();
      }
    });
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class']
  });
}

// Chart.js default options for cartesian charts
export const defaultCartesianChartOptions: ChartOptions<'bar' | 'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: true,
      position: 'top' as const,
      labels: {
        usePointStyle: true,
        padding: 20,
        font: {
          size: 12,
          family: getCSSVar('--font-family-sans'),
          weight: 500,
        },
        color: getCSSVar('--fg-primary'),
      }
    },
    tooltip: {
      backgroundColor: getCSSVar('--bg-secondary'),
      titleColor: getCSSVar('--fg-primary'),
      bodyColor: getCSSVar('--fg-secondary'),
      borderColor: getCSSVar('--border-primary'),
      borderWidth: 1,
      cornerRadius: parseFloat(getCSSVar('--radius-lg')),
      titleFont: {
        size: 14,
        family: getCSSVar('--font-family-sans'),
        weight: 600,
      },
      bodyFont: {
        size: 12,
        family: getCSSVar('--font-family-sans'),
        weight: 500,
      },
      padding: 12,
      displayColors: true,
      usePointStyle: true,
      boxPadding: 6,
    }
  },
  scales: {
    x: {
      grid: {
        color: getCSSVar('--border-primary'),
        lineWidth: 1,
      },
      ticks: {
        color: getCSSVar('--fg-secondary'),
        font: {
          size: 11,
          family: getCSSVar('--font-family-sans'),
          weight: 500,
        },
        padding: 8,
      },
      border: {
        display: false,
      }
    },
    y: {
      grid: {
        color: getCSSVar('--border-primary'),
        lineWidth: 1,
      },
      ticks: {
        color: getCSSVar('--fg-secondary'),
        font: {
          size: 11,
          family: getCSSVar('--font-family-sans'),
          weight: 500,
        },
        padding: 8,
      },
      border: {
        display: false,
      }
    }
  },
  elements: {
    point: {
      hoverRadius: 8,
      radius: 4,
      borderWidth: 2,
    },
    line: {
      borderWidth: 3,
      fill: false,
      tension: 0.4,
    },
    bar: {
      borderRadius: parseFloat(getCSSVar('--radius-md')),
      borderSkipped: false,
    }
  },
  animation: {
    duration: 1500,
    easing: 'easeInOutQuart',
  },
  interaction: {
    intersect: false,
    mode: 'index',
  },
};

// Helper function to create gradient for fills
const createGradient = (ctx: CanvasRenderingContext2D, area: { bottom: number; top: number }, color: string) => {
  const gradient = ctx.createLinearGradient(0, area.bottom, 0, area.top);
  gradient.addColorStop(0, `${color}15`); // 8% opacity at bottom
  gradient.addColorStop(0.5, `${color}25`); // 15% opacity in middle
  gradient.addColorStop(1, `${color}35`); // 20% opacity at top
  return gradient;
};

// Enhanced helper function to create chart data with theme-aware colors and gradients
export const createChartData = <T extends ChartType>(
  labels: string[],
  datasets: Array<{
    label: string;
    data: number[];
    type?: T;
    colorIndex?: number;
    fill?: boolean;
    useGradient?: boolean;
    colors?: string[]; // For pie charts, allow custom colors for each segment
  }>,
  // Optional paletteIndex to manually offset colors for a dataset group
  paletteIndex: number = 0
): ChartData<T> => {
  return {
    labels,
    datasets: datasets.map((dataset, index) => {
      const colorIndex = (dataset.colorIndex ?? index) + paletteIndex;
      const color = chartColors.palette[colorIndex % chartColors.palette.length];

      const baseDataset = {
        label: dataset.label,
        data: dataset.data,
        borderWidth: 2,
        hoverBorderWidth: 3,
        pointHoverRadius: 8,
        pointHoverBorderWidth: 3,
      };

      // Handle pie chart colors - if custom colors provided, use them
      if (dataset.colors && dataset.colors.length > 0) {
        return {
          ...baseDataset,
          backgroundColor: dataset.colors,
          borderColor: dataset.colors.map(color => color),
          hoverBackgroundColor: dataset.colors.map(color => color),
          hoverBorderColor: dataset.colors.map(color => color),
        } as any;
      }

      // Add chart-specific properties
      if (dataset.type === 'line') {
        const lineDataset = {
          ...baseDataset,
          borderColor: color,
          backgroundColor: dataset.useGradient ? (ctx: CanvasRenderingContext2D) => {
            const canvas = ctx.canvas;
            if (!canvas) return color;
            const chartArea = {
              bottom: canvas.height - 40, // Approximate chart area
              top: 40
            };
            return createGradient(ctx, chartArea, color);
          } : `${color}20`,
          fill: dataset.fill ?? false,
          tension: 0.4,
          pointBackgroundColor: color,
          pointBorderColor: getCSSVar('--bg-primary'),
          pointBorderWidth: 2,
          pointHoverBackgroundColor: getCSSVar('--bg-primary'),
          pointHoverBorderColor: color,
          pointRadius: 4,
          pointHoverRadius: 6,
        };
        return lineDataset as any;
      }

      // Bar chart with gradient background
      if (dataset.type === 'bar' || !dataset.type) {
        const barDataset = {
          ...baseDataset,
          backgroundColor: dataset.useGradient ? (ctx: CanvasRenderingContext2D) => {
            const canvas = ctx.canvas;
            if (!canvas) return color;
            const chartArea = {
              bottom: canvas.height - 40,
              top: 40
            };
            return createGradient(ctx, chartArea, color);
          } : `${color}80`,
          borderColor: color,
          hoverBackgroundColor: `${color}90`,
          hoverBorderColor: color,
        };
        return barDataset as any;
      }

      // Default for other chart types
      return {
        ...baseDataset,
        backgroundColor: `${color}20`,
        borderColor: color,
        hoverBackgroundColor: color,
        hoverBorderColor: color,
      } as any;
    })
  } as ChartData<T>;
};

// Chart.js default options for pie charts
export const defaultPieChartOptions: ChartOptions<'pie'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: true,
      position: 'right' as const,
      labels: {
        usePointStyle: true,
        padding: 16,
        font: {
          size: 12,
          family: getCSSVar('--font-family-sans'),
          weight: 500,
        },
        color: getCSSVar('--fg-primary'),
      }
    },
    tooltip: {
      backgroundColor: getCSSVar('--bg-secondary'),
      titleColor: getCSSVar('--fg-primary'),
      bodyColor: getCSSVar('--fg-secondary'),
      borderColor: getCSSVar('--border-primary'),
      borderWidth: 1,
      cornerRadius: parseFloat(getCSSVar('--radius-lg')),
      titleFont: {
        size: 14,
        family: getCSSVar('--font-family-sans'),
        weight: 600,
      },
      bodyFont: {
        size: 12,
        family: getCSSVar('--font-family-sans'),
        weight: 500,
      },
      padding: 12,
      displayColors: true,
      callbacks: {
        label: (context) => {
          const label = context.label || '';
          const value = context.parsed;
          const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
          const percentage = ((value / total) * 100).toFixed(1);
          return `${label}: ${percentage}%`;
        }
      }
    }
  },
  elements: {
    arc: {
      borderWidth: 3,
      borderColor: getCSSVar('--bg-primary'),
      hoverBorderWidth: 4,
    }
  },
  animation: {
    duration: 1500,
    easing: 'easeInOutQuart',
  },
  interaction: {
    intersect: true,
    mode: 'point',
  },
};

// Specific chart configurations
export const lineChartOptions: ChartOptions<'line'> = {
  ...defaultCartesianChartOptions,
  elements: {
    ...defaultCartesianChartOptions.elements,
    line: {
      tension: 0.4,
      borderWidth: 4,
      fill: true,
    },
    point: {
      radius: 0,
      hoverRadius: 8,
      borderWidth: 3,
    }
  },
  interaction: {
    intersect: false,
    mode: 'index',
  },
};

export const barChartOptions: ChartOptions<'bar'> = {
  ...defaultCartesianChartOptions,
  elements: {
    ...defaultCartesianChartOptions.elements,
    bar: {
      borderRadius: parseFloat(getCSSVar('--radius-md')),
      borderWidth: 0,
    }
  },
  plugins: {
    ...defaultCartesianChartOptions.plugins,
    tooltip: {
      ...defaultCartesianChartOptions.plugins?.tooltip,
      callbacks: {
        label: (context) => {
          return `${context.dataset.label}: $${context.parsed.y.toLocaleString()}`;
        }
      }
    }
  }
};

export const pieChartOptions: ChartOptions<'pie'> = {
  ...defaultPieChartOptions,
  plugins: {
    ...defaultPieChartOptions.plugins,
    legend: {
      ...defaultPieChartOptions.plugins?.legend,
      position: 'right' as const,
      maxWidth: 200,
      labels: {
        ...defaultPieChartOptions.plugins?.legend?.labels,
        padding: 20,
      }
    }
  }
};

// Chart.js default options for doughnut charts
export const defaultDoughnutChartOptions: ChartOptions<'doughnut'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: true,
      position: 'top' as const,
      labels: {
        usePointStyle: true,
        padding: 20,
        font: {
          size: 12,
          family: getCSSVar('--font-family-sans'),
        },
        color: getCSSVar('--fg-primary'),
      }
    },
    tooltip: {
      backgroundColor: getCSSVar('--bg-secondary'),
      titleColor: getCSSVar('--fg-primary'),
      bodyColor: getCSSVar('--fg-secondary'),
      borderColor: getCSSVar('--border-primary'),
      borderWidth: 1,
      cornerRadius: parseFloat(getCSSVar('--radius-lg')),
      titleFont: {
        size: 14,
        family: getCSSVar('--font-family-sans'),
        weight: 600,
      },
      bodyFont: {
        size: 12,
        family: getCSSVar('--font-family-sans'),
      },
      padding: 12,
    }
  },
  elements: {
    arc: {
      borderWidth: 2,
    }
  },
  animation: {
    duration: 1000,
    easing: 'easeInOutQuart',
  },
};

export const doughnutChartOptions: ChartOptions<'doughnut'> = {
  ...defaultDoughnutChartOptions,
  cutout: '60%',
};

// Utility function to get semantic colors for specific use cases
export const getSemanticColors = (type: 'success' | 'warning' | 'error' | 'info' | 'neutral' = 'info') => {
  const colorMap = {
    success: chartColors.success,
    warning: chartColors.warning,
    error: chartColors.error,
    info: chartColors.primary,
    neutral: chartColors.neutral,
  };

  const baseColor = colorMap[type];
  return {
    background: `${baseColor}20`, // 20% opacity
    border: baseColor,
    hover: baseColor,
  };
};

// Helper function to get chart-specific color offset
export const getChartColorOffset = (chartType: string): number => {
  const offsets: Record<string, number> = {
    'revenue-expenses': 0,
    'cash-flow': 1,
    'budget': 2,
    'employees': 3,
    'projects': 4,
    'invoices': 5,
    'expenses': 6,
    'default': 0,
  };
  return offsets[chartType] || offsets.default;
};

// Helper function to create pie chart data with different colors for each segment
export const createPieChartData = (
  labels: string[],
  data: number[],
  paletteIndex: number = 0
) => {
  const segmentColors = labels.map((_, index) => {
    const colorIndex = index + paletteIndex;
    return chartColors.palette[colorIndex % chartColors.palette.length];
  });

  return {
    labels,
    datasets: [
      {
        label: 'Data',
        data,
        backgroundColor: segmentColors,
        borderColor: segmentColors,
        borderWidth: 3,
        hoverBorderWidth: 4,
        hoverBackgroundColor: segmentColors,
        hoverBorderColor: segmentColors,
      }
    ]
  };
};

// Helper function to create bar chart data with different colors for each bar
export const createBarChartData = (
  labels: string[],
  data: number[],
  paletteIndex: number = 0
) => {
  const barColors = labels.map((_, index) => {
    const colorIndex = index + paletteIndex;
    return chartColors.palette[colorIndex % chartColors.palette.length];
  });

  return {
    labels,
    datasets: [
      {
        label: 'Data',
        data,
        backgroundColor: barColors,
        borderColor: barColors,
        borderWidth: 0,
        hoverBackgroundColor: barColors.map(color => color),
        hoverBorderColor: barColors.map(color => color),
        hoverBorderWidth: 2,
      }
    ]
  };
};

// Export for use in components
export default {
  chartColors,
  updateChartColors,
  defaultCartesianChartOptions,
  createChartData,
  lineChartOptions,
  barChartOptions,
  pieChartOptions,
  doughnutChartOptions,
  getSemanticColors,
  getChartColorOffset,
  createPieChartData,
  createBarChartData,
};
