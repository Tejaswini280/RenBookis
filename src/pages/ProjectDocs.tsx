import React from 'react';
import { FileText, Upload, Download, Search, Folder } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';

export const ProjectDocs: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Project Documents</h1>
          <p className="text-gray-600 dark:text-gray-300">Manage project-related documents and files</p>
        </div>
        <Button leftIcon={<Upload className="w-4 h-4" />}>
          Upload Document
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="w-5 h-5 mr-2" />
              Total Documents
            </CardTitle>
            <CardDescription>All projects</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914]">247</div>
            <p className="text-sm text-gray-600 dark:text-gray-300">Across 12 projects</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Folder className="w-5 h-5 mr-2" />
              Categories
            </CardTitle>
            <CardDescription>Document types</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914]">8</div>
            <p className="text-sm text-gray-600 dark:text-gray-300">Contracts, specs, reports</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Upload className="w-5 h-5 mr-2" />
              Recent Uploads
            </CardTitle>
            <CardDescription>This week</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914]">23</div>
            <p className="text-sm text-gray-600 dark:text-gray-300">New documents</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Download className="w-5 h-5 mr-2" />
              Downloads
            </CardTitle>
            <CardDescription>This month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914]">156</div>
            <p className="text-sm text-gray-600 dark:text-gray-300">Document accesses</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Document Library</CardTitle>
          <CardDescription>Search and manage project documents</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-6">
            <div className="flex-1">
              <Input
                placeholder="Search documents..."
                icon={<Search className="w-4 h-4" />}
              />
            </div>
            <Button variant="secondary">Filter</Button>
          </div>

          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-50 text-gray-500 dark:text-gray-400" />
            <p>Document library will be implemented here</p>
            <p className="text-sm mt-2">This feature is under development</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
