'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Check, Copy, Moon, Palette, Sun } from 'lucide-react';
import { useState } from 'react';

interface Color {
  name: string;
  var: string;
  class: string;
  textClass: string;
  description?: string;
}

interface ColorCategory {
  title: string;
  description: string;
  colors: Color[];
}

// Color categories from our design system
const colorCategories = {
  primary: {
    title: '🎨 Primary Colors',
    description: 'Main brand colors for buttons, links, and key elements',
    colors: [
      { name: 'Primary', var: '--primary', class: 'bg-primary', textClass: 'text-primary-foreground' },
      { name: 'Primary Foreground', var: '--primary-foreground', class: 'bg-primary-foreground', textClass: 'text-primary' },
    ]
  },
  secondary: {
    title: '🌸 Secondary Colors',
    description: 'Supporting colors for subtle elements and backgrounds',
    colors: [
      { name: 'Secondary', var: '--secondary', class: 'bg-secondary', textClass: 'text-secondary-foreground' },
      { name: 'Secondary Foreground', var: '--secondary-foreground', class: 'bg-secondary-foreground', textClass: 'text-secondary' },
    ]
  },
  surfaces: {
    title: '🏠 Surface Colors',
    description: 'Background colors for different UI surfaces',
    colors: [
      { name: 'Background', var: '--background', class: 'bg-background', textClass: 'text-foreground' },
      { name: 'Foreground', var: '--foreground', class: 'bg-foreground', textClass: 'text-background' },
      { name: 'Card', var: '--card', class: 'bg-card', textClass: 'text-card-foreground' },
      { name: 'Card Foreground', var: '--card-foreground', class: 'bg-card-foreground', textClass: 'text-card' },
      { name: 'Popover', var: '--popover', class: 'bg-popover', textClass: 'text-popover-foreground' },
      { name: 'Popover Foreground', var: '--popover-foreground', class: 'bg-popover-foreground', textClass: 'text-popover' },
    ]
  },
  interactive: {
    title: '🎯 Interactive Colors',
    description: 'Colors for hover states, selections, and interactions',
    colors: [
      { name: 'Muted', var: '--muted', class: 'bg-muted', textClass: 'text-muted-foreground' },
      { name: 'Muted Foreground', var: '--muted-foreground', class: 'bg-muted-foreground', textClass: 'text-muted' },
      { name: 'Accent', var: '--accent', class: 'bg-accent', textClass: 'text-accent-foreground' },
      { name: 'Accent Foreground', var: '--accent-foreground', class: 'bg-accent-foreground', textClass: 'text-accent' },
    ]
  },
  utility: {
    title: '⚡ Utility Colors',
    description: 'Functional colors for borders, inputs, and focus states',
    colors: [
      { name: 'Border', var: '--border', class: 'bg-border', textClass: 'text-foreground' },
      { name: 'Input', var: '--input', class: 'bg-input', textClass: 'text-foreground' },
      { name: 'Ring', var: '--ring', class: 'bg-ring', textClass: 'text-ring-foreground' },
      { name: 'Destructive', var: '--destructive', class: 'bg-destructive', textClass: 'text-white' },
    ]
  },
  charts: {
    title: '📊 Chart Colors',
    description: 'Data visualization color palette',
    colors: [
      { name: 'Chart 1', var: '--chart-1', class: 'bg-chart-1', textClass: 'text-white', description: 'Warm Orange' },
      { name: 'Chart 2', var: '--chart-2', class: 'bg-chart-2', textClass: 'text-white', description: 'Ocean Teal' },
      { name: 'Chart 3', var: '--chart-3', class: 'bg-chart-3', textClass: 'text-white', description: 'Purple' },
      { name: 'Chart 4', var: '--chart-4', class: 'bg-chart-4', textClass: 'text-white', description: 'Green' },
      { name: 'Chart 5', var: '--chart-5', class: 'bg-chart-5', textClass: 'text-white', description: 'Pink' },
    ]
  }
};

function ColorCard({ color, onCopy }: { color: Color; onCopy: (text: string) => void }) {
  return (
    <div className="group">
      <div className={`w-full h-24 rounded-t-lg ${color.class} flex items-center justify-center transition-all group-hover:scale-105`}>
        <span className={`text-sm font-medium ${color.textClass} opacity-0 group-hover:opacity-100 transition-opacity`}>
          Aa
        </span>
      </div>
      <div className="bg-card border border-border rounded-b-lg p-3 space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="font-medium text-sm text-foreground">{color.name}</h4>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={() => onCopy(`var(${color.var})`)}
          >
            <Copy className="h-3 w-3" />
          </Button>
        </div>
        <code className="text-xs text-muted-foreground font-mono bg-muted px-2 py-1 rounded block">
          var({color.var})
        </code>
        {color.description && (
          <p className="text-xs text-muted-foreground">{color.description}</p>
        )}
      </div>
    </div>
  );
}

function ColorCategory({ category, colors, onCopy }: { category: ColorCategory; colors: Color[]; onCopy: (text: string) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <h3 className="text-xl font-semibold text-foreground">{category.title}</h3>
        <p className="text-sm text-muted-foreground">{category.description}</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {colors.map((color) => (
          <ColorCard key={color.name} color={color} onCopy={onCopy} />
        ))}
      </div>
    </div>
  );
}

function UsageExamples() {
  const examples = [
    {
      title: 'Backgrounds',
      items: [
        { class: 'bg-background', label: 'bg-background' },
        { class: 'bg-card', label: 'bg-card' },
        { class: 'bg-muted', label: 'bg-muted' },
        { class: 'bg-accent', label: 'bg-accent' },
      ]
    },
    {
      title: 'Text Colors',
      items: [
        { class: 'text-foreground', label: 'text-foreground' },
        { class: 'text-muted-foreground', label: 'text-muted-foreground' },
        { class: 'text-primary', label: 'text-primary' },
        { class: 'text-destructive', label: 'text-destructive' },
      ]
    },
    {
      title: 'Borders',
      items: [
        { class: 'border-border', label: 'border-border' },
        { class: 'border-input', label: 'border-input' },
        { class: 'border-ring', label: 'border-ring' },
        { class: 'border-primary', label: 'border-primary' },
      ]
    }
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h3 className="text-xl font-semibold text-foreground">💡 Usage Examples</h3>
        <p className="text-sm text-muted-foreground">
          Common ways to use these colors in your components
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {examples.map((example) => (
          <Card key={example.title}>
            <CardHeader>
              <CardTitle className="text-base">{example.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {example.items.map((item) => (
                <div key={item.label} className="space-y-2">
                  <div className={`p-3 rounded-lg border ${item.class} ${
                    item.class.includes('text-') ? 'bg-card' : ''
                  } ${item.class.includes('border-') ? 'border-2' : ''}`}>
                    <span className={`text-sm font-medium ${
                      item.class.includes('bg-') ? 'text-foreground' : ''
                    }`}>
                      Sample Text
                    </span>
                  </div>
                  <code className="text-xs text-muted-foreground font-mono bg-muted px-2 py-1 rounded block">
                    {item.label}
                  </code>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default function ColorsPage() {
  const [copiedText, setCopiedText] = useState<string>('');

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      setTimeout(() => setCopiedText(''), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-12 space-y-4">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Palette className="h-8 w-8 text-primary" />
            <h1 className="text-4xl font-bold text-foreground">
              Lovaville Design System
            </h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Comprehensive color palette for our social travel platform.
            All colors automatically adapt to light and dark themes.
          </p>
          <div className="flex items-center justify-center space-x-2">
            <Badge variant="secondary">CSS Variables</Badge>
            <Badge variant="secondary">Auto Dark Mode</Badge>
            <Badge variant="secondary">OKLCH Color Space</Badge>
          </div>
        </div>

        {/* Theme Info */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <div className="flex items-center space-x-1">
                <Sun className="h-4 w-4" />
                <Moon className="h-4 w-4" />
              </div>
              <span>Theme Support</span>
            </CardTitle>
            <CardDescription>
              All colors use CSS variables and automatically adapt to your system theme preference.
              Toggle your system theme to see the colors change instantly!
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Copy Notification */}
        {copiedText && (
          <div className="fixed top-4 right-4 bg-primary text-primary-foreground px-4 py-2 rounded-lg shadow-lg flex items-center space-x-2 z-50">
            <Check className="h-4 w-4" />
            <span className="text-sm">Copied: {copiedText}</span>
          </div>
        )}

        <Tabs defaultValue="colors" className="space-y-8">
          <TabsList>
            <TabsTrigger value="colors">Color Palette</TabsTrigger>
            <TabsTrigger value="usage">Usage Examples</TabsTrigger>
          </TabsList>

          <TabsContent value="colors" className="space-y-12">
            {/* Color Categories */}
            {Object.entries(colorCategories).map(([key, category]) => (
              <ColorCategory
                key={key}
                category={category}
                colors={category.colors}
                onCopy={handleCopy}
              />
            ))}
          </TabsContent>

          <TabsContent value="usage">
            <UsageExamples />
          </TabsContent>
        </Tabs>

        {/* Footer */}
        <div className="mt-16 p-6 bg-muted rounded-lg text-center">
          <h3 className="font-semibold text-foreground mb-2">🎨 Color Guidelines</h3>
          <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
            These colors are designed for maximum accessibility and consistency across the platform.
            Always use the CSS variable names (e.g., <code className="bg-accent px-1 rounded">var(--primary)</code>)
            instead of hardcoded values to ensure proper theme support.
          </p>
        </div>
      </div>
    </div>
  );
}
