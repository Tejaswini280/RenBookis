import { Router } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { S3Client, PutObjectCommand, ListObjectsV2Command, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { authMiddleware } from './auth.js';
import type { PrismaClient } from '@prisma/client';

const router = Router();
const allowedMimeTypes = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
  'application/vnd.openxmlformats-officedocument.presentationml.presentation', // .pptx
]);

const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    try {
      if (!allowedMimeTypes.has(file.mimetype)) {
        return cb(new Error('Invalid file type'));
      }
      const unsafe = /\.(exe|sh|bat|cmd|js|msi|dll|com|scr|cpl)$/i;
      if (unsafe.test(file.originalname)) {
        return cb(new Error('Disallowed file extension'));
      }
      cb(null, true);
    } catch (e) {
      cb(new Error('File validation failed'));
    }
  }
});

const s3 = new S3Client({
  region: process.env.S3_REGION,
  endpoint: process.env.S3_ENDPOINT || undefined,
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
  credentials: process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY ? {
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
  } : undefined,
});

router.post('/upload', authMiddleware(), upload.single('file') as any, async (req: any, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file' });
    // enforce server-side size check
    if (req.file.size > 10 * 1024 * 1024) return res.status(413).json({ error: 'File too large' });
    const bucket = process.env.S3_BUCKET as string | undefined;
    const region = process.env.S3_REGION;
    const key = `receipts/${Date.now()}_${req.file.originalname}`;
    if (bucket) {
      try {
        await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: req.file.buffer, ContentType: req.file.mimetype }));
        const signed = await getSignedUrl(s3 as any, new GetObjectCommand({ Bucket: bucket, Key: key }) as any, { expiresIn: 3600 });
        return res.json({ url: signed, key });
      } catch (e) {
        console.error('S3 upload error', e);
        // fall through to local
      }
    }
    // Local fallback: persist to /uploads/receipts
    const uploadsRoot = path.resolve(process.cwd(), 'uploads');
    const receiptsDir = path.join(uploadsRoot, 'receipts');
    try { if (!fs.existsSync(receiptsDir)) fs.mkdirSync(receiptsDir, { recursive: true }); } catch {}
    const sanitizedName = String(req.file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
    const filename = `${Date.now()}_${sanitizedName}`;
    const filePath = path.join(receiptsDir, filename);
    fs.writeFileSync(filePath, req.file.buffer);
    return res.json({ url: `/uploads/receipts/${filename}` });
  } catch (e: any) {
    console.error('Upload error', e);
    return res.status(500).json({ error: 'Upload failed' });
  }
});

// Avatar upload endpoint
router.post('/upload/avatar', authMiddleware(), upload.single('file') as any, async (req: any, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file' });
    
    // Validate file type
    if (!req.file.mimetype.startsWith('image/')) {
      return res.status(400).json({ error: 'Only image files are allowed' });
    }
    if (req.file.size > 5 * 1024 * 1024) return res.status(413).json({ error: 'File too large' });
    
    const bucket = process.env.S3_BUCKET as string | undefined;
    const region = process.env.S3_REGION;
    const key = `avatars/${Date.now()}_${req.file.originalname}`;
    
    if (bucket) {
      try {
        await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: req.file.buffer, ContentType: req.file.mimetype }));
        const signed = await getSignedUrl(s3 as any, new GetObjectCommand({ Bucket: bucket, Key: key }) as any, { expiresIn: 3600 });
        return res.json({ url: signed, key });
      } catch (e) {
        console.error('S3 avatar upload error', e);
        // fall through to local
      }
    }
    
    // Local fallback: persist to /uploads/avatars
    const uploadsRoot = path.resolve(process.cwd(), 'uploads');
    const avatarsDir = path.join(uploadsRoot, 'avatars');
    try { if (!fs.existsSync(avatarsDir)) fs.mkdirSync(avatarsDir, { recursive: true }); } catch {}
    const sanitizedName = String(req.file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
    const filename = `${Date.now()}_${sanitizedName}`;
    const filePath = path.join(avatarsDir, filename);
    fs.writeFileSync(filePath, req.file.buffer);
    // Use API route URL for better CORS handling
    return res.json({ url: `/api/files/avatar/${filename}` });
  } catch (e: any) {
    console.error('Avatar upload error', e);
    return res.status(500).json({ error: 'Avatar upload failed' });
  }
});

// Avatar OPTIONS endpoint for CORS preflight
router.options('/avatar/:filename', async (req: any, res) => {
  res.set({
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.status(200).end();
});

// Avatar serve endpoint (to handle CORS properly)
router.get('/avatar/:filename', async (req: any, res) => {
  try {
    const { filename } = req.params;
    if (!filename) return res.status(400).json({ error: 'No filename provided' });
    
    // Security: prevent directory traversal
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return res.status(400).json({ error: 'Invalid filename' });
    }
    
    const uploadsRoot = path.resolve(process.cwd(), 'uploads');
    const avatarsDir = path.join(uploadsRoot, 'avatars');
    const filePath = path.join(avatarsDir, filename);
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Avatar not found' });
    }
    
    // Get file stats for content type detection
    const stats = fs.statSync(filePath);
    const ext = path.extname(filename).toLowerCase();
    
    // Determine content type based on file extension
    let contentType = 'image/jpeg'; // default
    if (ext === '.png') contentType = 'image/png';
    else if (ext === '.gif') contentType = 'image/gif';
    else if (ext === '.webp') contentType = 'image/webp';
    else if (ext === '.svg') contentType = 'image/svg+xml';
    
    // Set comprehensive CORS headers for image serving
    res.set({
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS, HEAD',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
      'Access-Control-Expose-Headers': 'Content-Length, Content-Type',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Cache-Control': 'public, max-age=31536000', // Cache for 1 year
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'X-Content-Type-Options': 'nosniff'
    });
    
    // Handle OPTIONS request for CORS preflight
    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }
    
    // Handle HEAD request
    if (req.method === 'HEAD') {
      return res.status(200).end();
    }
    
    // Serve the file with proper streaming
    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
    
    // Handle stream errors
    stream.on('error', (err) => {
      console.error('Avatar stream error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to serve avatar' });
      }
    });
    
  } catch (e: any) {
    console.error('Avatar serve error', e);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Failed to serve avatar' });
    }
  }
});

// Non-destructive: list documents from S3 (no DB schema changes)
router.get('/list', authMiddleware(), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const bucket = process.env.S3_BUCKET as string | undefined;
  const region = process.env.S3_REGION;
  if (bucket) {
    try {
      const out = await s3.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: 'receipts/' }));
      const entries = out.Contents || [];
      const items = await Promise.all(entries.map(async (obj) => {
        const key = obj.Key as string;
        try {
          const signed = await getSignedUrl(s3 as any, new GetObjectCommand({ Bucket: bucket, Key: key }) as any, { expiresIn: 3600 });
          return {
            id: key,
            name: key.split('/').pop(),
            url: signed,
            contentType: 'application/octet-stream',
            uploadedAt: obj.LastModified?.toISOString(),
          };
        } catch {
          return {
            id: key,
            name: key.split('/').pop(),
            url: `https://${bucket}.s3-${region}.amazonaws.com/${key}`,
            contentType: 'application/octet-stream',
            uploadedAt: obj.LastModified?.toISOString(),
          };
        }
      }));
      // Merge DB records if present
      try {
        const dbFiles = await (prisma as any).file.findMany({ where: { companyId }, orderBy: { uploadedAt: 'desc' } });
        const merged = items.length ? items : (dbFiles as any[]).map((f: any) => ({ id: f.id, name: f.name, url: f.url, contentType: f.contentType || 'application/octet-stream', uploadedAt: new Date(f.uploadedAt).toISOString() }));
        return res.json(merged);
      } catch {
        return res.json(items);
      }
    } catch (e: any) {
      console.error('S3 list error', e);
      // fall through to local listing
    }
  }
  // Local fallback listing
  try {
    const uploadsRoot = path.resolve(process.cwd(), 'uploads');
    const receiptsDir = path.join(uploadsRoot, 'receipts');
    if (!fs.existsSync(receiptsDir)) return res.json([]);
    const files = fs.readdirSync(receiptsDir);
    const items = files.map((fname) => {
      const fp = path.join(receiptsDir, fname);
      const stat = fs.statSync(fp);
      return {
        id: fname,
        name: fname,
        url: `/uploads/receipts/${fname}`,
        contentType: 'application/octet-stream',
        uploadedAt: stat.mtime.toISOString(),
      };
    }).sort((a, b) => (a.uploadedAt > b.uploadedAt ? -1 : 1));
    try {
      const dbFiles = await (prisma as any).file.findMany({ where: { companyId }, orderBy: { uploadedAt: 'desc' } });
      const merged = items.length ? items : (dbFiles as any[]).map((f: any) => ({ id: f.id, name: f.name, url: f.url, contentType: f.contentType || 'application/octet-stream', uploadedAt: new Date(f.uploadedAt).toISOString() }));
      return res.json(merged);
    } catch {
      return res.json(items);
    }
  } catch (e) {
    console.error('Local list error', e);
    return res.json([]);
  }
});

// Delete a file (S3 or local)
router.delete('/:id', authMiddleware(), async (req: any, res) => {
  const id = decodeURIComponent(req.params.id || '');
  if (!id) return res.status(400).json({ error: 'Missing id' });
  const bucket = process.env.S3_BUCKET as string | undefined;
  if (bucket) {
    try {
      const Key = id;
      await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key }));
      return res.json({ ok: true });
    } catch (e) {
      console.error('S3 delete error', e);
      return res.status(500).json({ error: 'Delete failed' });
    }
  }
  // Local
  try {
    const uploadsRoot = path.resolve(process.cwd(), 'uploads');
    const receiptsDir = path.join(uploadsRoot, 'receipts');
    const filePath = path.join(receiptsDir, id);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    return res.json({ ok: true });
  } catch (e) {
    console.error('Local delete error', e);
    return res.status(500).json({ error: 'Delete failed' });
  }
});

// Create a shareable link (presigned for S3; absolute URL for local)
router.post('/share', authMiddleware(), async (req: any, res) => {
  const bucket = process.env.S3_BUCKET as string | undefined;
  const region = process.env.S3_REGION;
  const { id, url } = req.body || {};
  const key = id || (typeof url === 'string' ? (url.split('.amazonaws.com/')[1] || '') : '');
  try {
    if (bucket && key) {
      const command = new GetObjectCommand({ Bucket: bucket, Key: key });
      const signed = await getSignedUrl(s3 as any, command as any, { expiresIn: 3600 });
      return res.json({ url: signed, expiresIn: 3600 });
    }
    // Fallback to direct/absolute URL for local
    const reqHost = req.get('host');
    let shareUrl = url as string;
    if (!shareUrl && id) {
      shareUrl = `/uploads/receipts/${id}`;
    }
    if (shareUrl?.startsWith('/')) {
      shareUrl = `${req.protocol}://${reqHost}${shareUrl}`;
    }
    return res.json({ url: shareUrl, expiresIn: null });
  } catch (e) {
    console.error('Share link error', e);
    return res.status(500).json({ error: 'Failed to create share link' });
  }
});

// Link/unlink a file to an entity and persist in DB
router.post('/link', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req as { prisma: PrismaClient };
    const { companyId } = req.user || {};
    const { id, name, url, contentType, entityType, entityId } = req.body || {};
    if (!url && !id) return res.status(400).json({ error: 'Missing id or url' });
    const data: any = {
      name: name || (url ? String(url).split('/').pop() : 'document'),
      url,
      contentType: contentType || null,
      entityType: entityType || null,
      entityId: entityId || null,
      companyId,
    };
    const record = await (prisma as any).file.upsert({
      where: { id: id || 'missing' },
      update: data,
      create: data,
    });
    return res.json(record);
  } catch (e) {
    console.error('Link file error', e);
    return res.status(500).json({ error: 'Failed to link file' });
  }
});

// Redirect to a short-lived presigned S3 URL for legacy public S3 links or keys
router.get('/public', async (req: any, res) => {
  try {
    const bucket = process.env.S3_BUCKET as string | undefined;
    if (!bucket) return res.status(400).json({ error: 'S3 bucket not configured' });
    const { url, key } = req.query as { url?: string; key?: string };
    let objectKey = key;
    if (!objectKey && url && typeof url === 'string') {
      const idx = url.indexOf('.amazonaws.com/');
      if (idx !== -1) objectKey = url.substring(idx + '.amazonaws.com/'.length);
    }
    if (!objectKey) return res.status(400).json({ error: 'Missing key/url' });
    const signed = await getSignedUrl(s3 as any, new GetObjectCommand({ Bucket: bucket, Key: objectKey }) as any, { expiresIn: 600 });
    res.set({ 'Cache-Control': 'no-store' });
    return res.redirect(302, signed);
  } catch (e) {
    console.error('Public redirect error', e);
    return res.status(500).json({ error: 'Failed to create public URL' });
  }
});

export default router;


