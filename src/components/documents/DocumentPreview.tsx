import React, { useState, useEffect } from 'react';
import { X, Download, ZoomIn, ZoomOut, RotateCw, FileText, FileImage, FileSpreadsheet } from 'lucide-react';
import { Button } from '../ui/Button';
// import { Card } from '../ui/Card';

interface DocumentPreviewProps {
  file: {
    id: string;
    name: string;
    url: string;
    type: string;
    size?: number;
  };
  isOpen: boolean;
  onClose: () => void;
}

export const DocumentPreview: React.FC<DocumentPreviewProps> = ({
  file,
  isOpen,
  onClose
}) => {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [_previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && file) {
      setLoading(true);
      setError(null);
      generatePreview();
    }
  }, [isOpen, file]);

  const generatePreview = async () => {
    try {
      const fileType = getFileType(file.name);
      
      switch (fileType) {
        case 'pdf':
          setPreviewUrl(file.url);
          break;
        case 'image':
          setPreviewUrl(file.url);
          break;
        case 'document':
          // For DOCX files, we'll show a placeholder with download option
          setPreviewUrl(null);
          break;
        case 'spreadsheet':
          // For XLSX files, we'll show a placeholder with download option
          setPreviewUrl(null);
          break;
        default:
          setError('Unsupported file type');
      }
    } catch (_err) {
      setError('Failed to load preview');
    } finally {
      setLoading(false);
    }
  };

  const getFileType = (filename: string): 'pdf' | 'image' | 'document' | 'spreadsheet' | 'unknown' => {
    const extension = filename.toLowerCase().split('.').pop();
    
    switch (extension) {
      case 'pdf':
        return 'pdf';
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'webp':
      case 'svg':
        return 'image';
      case 'doc':
      case 'docx':
        return 'document';
      case 'xls':
      case 'xlsx':
      case 'csv':
        return 'spreadsheet';
      default:
        return 'unknown';
    }
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = file.url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.25, 0.25));
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);
  const handleReset = () => {
    setZoom(1);
    setRotation(0);
  };

  const getFileIcon = () => {
    const fileType = getFileType(file.name);
    
    switch (fileType) {
      case 'pdf':
        return <FileText className="h-8 w-8 text-red-500" />;
      case 'image':
        return <FileImage className="h-8 w-8 text-green-500" />;
      case 'document':
        return <FileText className="h-8 w-8 text-blue-500" />;
      case 'spreadsheet':
        return <FileSpreadsheet className="h-8 w-8 text-green-600" />;
      default:
        return <FileText className="h-8 w-8 text-gray-500" />;
    }
  };

  const renderPreview = () => {
    const fileType = getFileType(file.name);

    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <div className="text-red-500 mb-4">
            <FileText className="h-12 w-12 mx-auto" />
          </div>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button 
            onClick={handleDownload}
            leftIcon={<Download className="h-4 w-4" />}
          >
            Download File
          </Button>
        </div>
      );
    }

    switch (fileType) {
      case 'pdf':
        return (
          <div className="w-full h-full">
            <iframe
              src={`${file.url}#toolbar=0&navpanes=0&scrollbar=0`}
              className="w-full h-full border-0"
              title={file.name}
            />
          </div>
        );
      
      case 'image':
        return (
          <div className="flex items-center justify-center h-full overflow-auto">
            <img
              src={file.url}
              alt={file.name}
              className="max-w-full max-h-full object-contain"
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                transition: 'transform 0.2s ease-in-out'
              }}
            />
          </div>
        );
      
      case 'document':
      case 'spreadsheet':
        return (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            {getFileIcon()}
            <h3 className="text-lg font-medium text-gray-900 mt-4 mb-2">
              {file.name}
            </h3>
            <p className="text-gray-600 mb-4">
              {fileType === 'document' ? 'Document' : 'Spreadsheet'} preview not available
            </p>
            <div className="space-y-2">
              <p className="text-sm text-gray-500">
                File size: {file.size ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'Unknown'}
              </p>
              <Button 
                onClick={handleDownload}
                leftIcon={<Download className="h-4 w-4" />}
              >
                Download to View
              </Button>
            </div>
          </div>
        );
      
      default:
        return (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            {getFileIcon()}
            <h3 className="text-lg font-medium text-gray-900 mt-4 mb-2">
              {file.name}
            </h3>
            <p className="text-gray-600 mb-4">
              Preview not available for this file type
            </p>
            <Button 
              onClick={handleDownload}
              leftIcon={<Download className="h-4 w-4" />}
            >
              Download File
            </Button>
          </div>
        );
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            {getFileIcon()}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{file.name}</h2>
              <p className="text-sm text-gray-500">
                {getFileType(file.name).toUpperCase()} • {file.size ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'Unknown size'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {/* Zoom Controls */}
            {getFileType(file.name) === 'image' && (
              <div className="flex items-center space-x-1 bg-gray-100 rounded-lg p-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleZoomOut}
                  disabled={zoom <= 0.25}
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <span className="text-sm text-gray-600 min-w-[3rem] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleZoomIn}
                  disabled={zoom >= 3}
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </div>
            )}
            
            {/* Rotation Control */}
            {getFileType(file.name) === 'image' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRotate}
              >
                <RotateCw className="h-4 w-4" />
              </Button>
            )}
            
            {/* Reset Button */}
            {getFileType(file.name) === 'image' && (zoom !== 1 || rotation !== 0) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
              >
                Reset
              </Button>
            )}
            
            {/* Download Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDownload}
            >
              <Download className="h-4 w-4" />
            </Button>
            
            {/* Close Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {renderPreview()}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800">
          <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
            <div>
              <span className="font-medium">File:</span> {file.name}
            </div>
            <div className="flex items-center space-x-4">
              <span>
                <span className="font-medium">Type:</span> {getFileType(file.name).toUpperCase()}
              </span>
              {file.size && (
                <span>
                  <span className="font-medium">Size:</span> {(file.size / 1024 / 1024).toFixed(2)} MB
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
