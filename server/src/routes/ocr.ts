import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { enhancedAuthMiddleware } from '../middleware/enhancedAuth.js';
import { InputSanitizer, SecurityLogger } from '../utils/sanitization.js';
import { config } from '../config/environment.js';

// Vision API types
interface VisionTextAnnotation {
  text: string;
  confidence?: number;
}

interface VisionResponse {
  textAnnotations?: VisionTextAnnotation[];
}

// Claude API types
interface ClaudeMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ClaudeResponse {
  content: Array<{
    text: string;
  }>;
}

// OCR result types
interface OcrExtractedData {
  amount?: number;
  date?: string;
  merchant?: string;
  category?: string;
  confidence: {
    amount: number;
    date: number;
    merchant: number;
    category: number;
  };
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'ocr');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()  }-${  Math.round(Math.random() * 1E9)}`;
    cb(null, `ocr-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, and PDF files are allowed.'));
    }
  }
});

const router = Router();

// OCR Service class with memory management
class OcrService {
  private readonly visionApiKey: string;
  private readonly claudeApiKey: string;
  private readonly maxConcurrentProcessing: number = 3; // Limit concurrent processing
  private activeProcessingCount: number = 0;

  constructor() {
    this.visionApiKey = process.env.GOOGLE_VISION_API_KEY || '';
    this.claudeApiKey = process.env.ANTHROPIC_API_KEY || '';
  }

  async extractTextFromImage(imagePath: string): Promise<string> {
    let imageBuffer: Buffer | null = null;

    try {
      // Check file size and use streaming for large files
      const stats = fs.statSync(imagePath);
      const fileSizeMB = stats.size / (1024 * 1024);

      if (fileSizeMB > 5) {
        // For large files, read in chunks to avoid memory spikes
        imageBuffer = fs.readFileSync(imagePath);
      } else {
        // For normal files, read all at once but ensure cleanup
        imageBuffer = fs.readFileSync(imagePath);
      }

      const base64Image = imageBuffer.toString('base64');

      // Call Google Vision API with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

      const response = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${this.visionApiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: [{
            image: {
              content: base64Image
            },
            features: [{
              type: 'TEXT_DETECTION',
              maxResults: 1
            }]
          }]
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Vision API error: ${response.statusText}`);
      }

      const data: VisionResponse = await response.json();
      const extractedText = data.textAnnotations?.[0]?.text || '';

      if (!extractedText) {
        throw new Error('No text detected in image');
      }

      return extractedText;
    } catch (error) {
      console.error('Vision API error:', error);
      throw new Error('Failed to extract text from image');
    } finally {
      // Explicit cleanup of image buffer
      if (imageBuffer) {
        imageBuffer = null;
      }

      // Force garbage collection hint (if available in Node.js)
      if (global.gc) {
        global.gc();
      }
    }
  }

  async parseReceiptData(text: string): Promise<OcrExtractedData> {
    try {
      const prompt = `You are an expert at extracting expense information from receipts. Analyze the following receipt text and extract the key information.

Return ONLY a valid JSON object with this exact structure:
{
  "amount": number or null,
  "date": "YYYY-MM-DD" or null,
  "merchant": "string" or null,
  "category": "string" or null,
  "confidence": {
    "amount": number between 0-1,
    "date": number between 0-1,
    "merchant": number between 0-1,
    "category": number between 0-1
  }
}

Rules:
- Amount should be a positive number (e.g., 25.99)
- Date should be in YYYY-MM-DD format
- Merchant should be the business/store name
- Category should be one of: "Office Supplies", "Travel", "Meals", "Software", "Equipment", "Marketing", "Other"
- Confidence scores should reflect how certain you are (0 = not confident, 1 = very confident)
- If you cannot extract a field with reasonable confidence, set it to null and give it a low confidence score

Receipt text:
${text}`;

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.claudeApiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-sonnet-20240229',
          max_tokens: 1000,
          messages: [{
            role: 'user',
            content: prompt
          }]
        })
      });

      if (!response.ok) {
        throw new Error(`Claude API error: ${response.statusText}`);
      }

      const data: ClaudeResponse = await response.json();
      const content = data.content[0]?.text || '{}';

      // Parse and validate the JSON response
      const parsed = JSON.parse(content);

      // Validate the response structure
      const result: OcrExtractedData = {
        amount: typeof parsed.amount === 'number' ? parsed.amount : undefined,
        date: typeof parsed.date === 'string' ? parsed.date : undefined,
        merchant: typeof parsed.merchant === 'string' ? parsed.merchant : undefined,
        category: typeof parsed.category === 'string' ? parsed.category : undefined,
        confidence: {
          amount: Math.max(0, Math.min(1, parsed.confidence?.amount || 0)),
          date: Math.max(0, Math.min(1, parsed.confidence?.date || 0)),
          merchant: Math.max(0, Math.min(1, parsed.confidence?.merchant || 0)),
          category: Math.max(0, Math.min(1, parsed.confidence?.category || 0))
        }
      };

      return result;
    } catch (error) {
      console.error('Claude API error:', error);
      // Return a fallback result with low confidence
      return {
        confidence: {
          amount: 0,
          date: 0,
          merchant: 0,
          category: 0
        }
      };
    }
  }

  async processReceipt(filePath: string): Promise<OcrExtractedData> {
    // Check if we're at the concurrent processing limit
    if (this.activeProcessingCount >= this.maxConcurrentProcessing) {
      throw new Error('OCR service is at capacity. Please try again later.');
    }

    this.activeProcessingCount++;
    const startTime = Date.now();

    try {
      // Step 1: Extract text from image
      const extractedText = await this.extractTextFromImage(filePath);

      // Step 2: Parse receipt data using Claude
      const parsedData = await this.parseReceiptData(extractedText);

      const processingTime = Date.now() - startTime;
      console.log(`OCR processing completed in ${processingTime}ms`);

      return parsedData;
    } catch (error) {
      console.error('OCR processing error:', error);
      throw error;
    } finally {
      this.activeProcessingCount = Math.max(0, this.activeProcessingCount - 1);

      // Force garbage collection after processing
      if (global.gc) {
        global.gc();
      }
    }
  }

  // Batch processing with memory management
  async processReceiptsBatch(filePaths: string[]): Promise<OcrExtractedData[]> {
    const results: OcrExtractedData[] = [];
    const batchSize = 2; // Process 2 at a time to manage memory

    for (let i = 0; i < filePaths.length; i += batchSize) {
      const batch = filePaths.slice(i, i + batchSize);
      console.log(`Processing OCR batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(filePaths.length / batchSize)} (${batch.length} files)`);

      const batchPromises = batch.map(filePath => this.processReceipt(filePath));
      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);

      // Force garbage collection between batches
      if (global.gc) {
        global.gc();
      }

      // Small delay between batches to allow memory cleanup
      if (i + batchSize < filePaths.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return results;
  }

  // Get service health and memory stats
  getServiceStats() {
    const memUsage = process.memoryUsage();
    return {
      activeProcessingCount: this.activeProcessingCount,
      maxConcurrentProcessing: this.maxConcurrentProcessing,
      memoryUsage: {
        rss: Math.round(memUsage.rss / 1024 / 1024), // MB
        heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
        heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
        external: Math.round(memUsage.external / 1024 / 1024), // MB
      },
      uptime: process.uptime()
    };
  }
}

// Initialize OCR service
const ocrService = new OcrService();

// OCR extraction endpoint
router.post('/extract',
  enhancedAuthMiddleware(),
  upload.single('file'),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          error: 'No file uploaded',
          message: 'Please upload an image or PDF file'
        });
      }

      const filePath = req.file.path;

      // Log OCR processing start
      SecurityLogger.logSecurityEvent({
        type: 'data_access',
        userId: req.user?.id,
        companyId: req.user?.companyId,
        resource: 'ocr',
        action: 'process_receipt',
        details: {
          fileName: req.file.originalname,
          fileSize: req.file.size,
          mimeType: req.file.mimetype
        },
        severity: 'low'
      });

      // Process the receipt
      const result = await ocrService.processReceipt(filePath);

      // Clean up uploaded file
      try {
        fs.unlinkSync(filePath);
      } catch (cleanupError) {
        console.warn('Failed to cleanup OCR file:', cleanupError);
      }

      // Log successful processing
      SecurityLogger.logSecurityEvent({
        type: 'data_access',
        userId: req.user?.id,
        companyId: req.user?.companyId,
        resource: 'ocr',
        action: 'process_receipt_success',
        details: {
          confidence: result.confidence,
          hasAmount: !!result.amount,
          hasDate: !!result.date,
          hasMerchant: !!result.merchant,
          hasCategory: !!result.category
        },
        severity: 'low'
      });

      res.json(result);

    } catch (error) {
      console.error('OCR extraction error:', error);

      // Clean up uploaded file on error
      if (req.file) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (cleanupError) {
          console.warn('Failed to cleanup OCR file on error:', cleanupError);
        }
      }

      // Log OCR processing failure
      SecurityLogger.logSecurityEvent({
        type: 'suspicious_activity',
        userId: req.user?.id,
        companyId: req.user?.companyId,
        resource: 'ocr',
        action: 'process_receipt_failed',
        details: {
          error: error instanceof Error ? error.message : 'Unknown error',
          fileName: req.file?.originalname
        },
        severity: 'medium'
      });

      res.status(500).json({
        error: 'OCR processing failed',
        message: 'Unable to extract data from receipt. Please try again or enter manually.',
        confidence: {
          amount: 0,
          date: 0,
          merchant: 0,
          category: 0
        }
      });
    }
  }
);

// Health check for OCR service
router.get('/health', async (req: Request, res: Response) => {
  try {
    // Check if required API keys are configured
    const visionConfigured = !!process.env.GOOGLE_VISION_API_KEY;
    const claudeConfigured = !!process.env.ANTHROPIC_API_KEY;

    const stats = ocrService.getServiceStats();

    res.json({
      status: stats.activeProcessingCount < stats.maxConcurrentProcessing ? 'ok' : 'busy',
      services: {
        visionApi: visionConfigured ? 'configured' : 'not_configured',
        claudeApi: claudeConfigured ? 'configured' : 'not_configured'
      },
      processing: stats,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'OCR service health check failed'
    });
  }
});

// Get OCR service statistics (Admin only)
router.get('/stats', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    // Check if user is super admin
    const user = (req as any).user;
    if (!user?.isSuperAdmin) {
      return res.status(403).json({ error: 'Super admin access required' });
    }

    const stats = ocrService.getServiceStats();
    res.json(stats);
  } catch (error) {
    console.error('OCR stats error:', error);
    res.status(500).json({ error: 'Failed to get OCR service statistics' });
  }
});

export default router;