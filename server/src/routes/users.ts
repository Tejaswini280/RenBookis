import { Router } from 'express';
import { authMiddleware } from './auth.js';
import type { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const router = Router();

// Current user profile
router.get('/me', authMiddleware(), async (req: any, res) => {
  const {prisma} = req;
  const { sub: userId, companyId } = req.user;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.companyId !== companyId) return res.status(404).json({ error: 'User not found' });
  const employee = await prisma.employee.findFirst({ where: { companyId, email: user.email } });
  return res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role, avatar: user.avatar, companyId: user.companyId }, employee });
});

router.patch('/me', authMiddleware(), async (req: any, res) => {
  const {prisma} = req;
  const { sub: userId, companyId } = req.user;
  const payload = req.body || {};
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.companyId !== companyId) return res.status(404).json({ error: 'User not found' });

  // Update user core fields
  const updatedUser = await prisma.user.update({ where: { id: userId }, data: {
    name: payload.name != null ? String(payload.name) : undefined,
    avatar: payload.avatar != null ? String(payload.avatar) : undefined,
    email: undefined, // email change not allowed here for simplicity
  }});

  // Upsert employee fields
  const employeeExisting = await prisma.employee.findFirst({ where: { companyId, email: user.email } });
  const empData: any = {
    name: payload.name != null ? String(payload.name) : undefined,
    phone: payload.phone != null ? String(payload.phone) : undefined,
    position: payload.designation != null ? String(payload.designation) : undefined,
    avatar: payload.avatar != null ? String(payload.avatar) : undefined,
  };
  Object.keys(empData).forEach(k => empData[k] === undefined && delete empData[k]);
  let employee = employeeExisting;
  if (Object.keys(empData).length) {
    if (employeeExisting) {
      employee = await prisma.employee.update({ where: { id: employeeExisting.id }, data: empData });
    } else {
      employee = await prisma.employee.create({ data: {
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role as any,
        department: 'General',
        position: payload.designation || 'Employee',
        salary: 0 as any,
        hireDate: new Date(),
        status: 'Active',
        avatar: payload.avatar,
        phone: payload.phone,
        companyId,
      }});
    }
  }

  return res.json({ user: { id: updatedUser.id, email: updatedUser.email, name: updatedUser.name, role: updatedUser.role, companyId: updatedUser.companyId, avatar: updatedUser.avatar }, employee });
});

// List users in current company
router.get('/', authMiddleware(['Admin','Manager','Accountant']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const users = await prisma.user.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' }, select: { id: true, name: true, email: true, role: true, companyId: true, avatar: true, createdAt: true }});
  res.json(users);
});

// Create a user in current company (Admin only)
router.post('/', authMiddleware(['Admin']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { email, name, role, password } = req.body || {};
  if (!email || !name || !role) return res.status(400).json({ error: 'Missing fields' });
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(400).json({ error: 'Email already exists' });
  const hash = await bcrypt.hash(password || Math.random().toString(36).slice(2), 10);
  const user = await prisma.user.create({ data: { email, name, role, password: hash, companyId } });
  res.json({ id: user.id, email: user.email, name: user.name, role: user.role, companyId: user.companyId });
});

// Update user role within the company (Admin)
router.patch('/:id', authMiddleware(['Admin']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { id } = req.params;
  const { role, name } = req.body || {};
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.companyId !== companyId) return res.status(404).json({ error: 'User not found' });
  const updated = await prisma.user.update({ where: { id }, data: { role, name } });
  res.json({ id: updated.id, email: updated.email, name: updated.name, role: updated.role, companyId: updated.companyId });
});

// SuperAdmin: assign user to a company (tenant switch)
router.post('/:id/assign-company', authMiddleware(['SuperAdmin']), async (req: any, res) => {
  const {prisma} = req;
  const { id } = req.params;
  const { companyId } = req.body || {};
  const user = await prisma.user.update({ where: { id }, data: { companyId } });
  res.json({ id: user.id, email: user.email, name: user.name, role: user.role, companyId: user.companyId });
});

export default router;


