import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const TENANT_USERS = {
  'RenBooks': [
    { email: 'superadmin@renbooks.ai', name: 'System Administrator', roleName: 'Super Administrator' },
    { email: 'admin@renbooks.ai', name: 'Rounie Samel', roleName: 'Administrator' },
    { email: 'finance@renbooks.ai', name: 'Finance Manager', roleName: 'Finance Manager' },
    { email: 'hr@renbooks.ai', name: 'HR Manager', roleName: 'HR Manager' },
    { email: 'pm@renbooks.ai', name: 'Project Manager', roleName: 'Project Manager' },
    { email: 'accountant@renbooks.ai', name: 'Sarah Johnson', roleName: 'Accountant' },
    { email: 'manager@renbooks.ai', name: 'Emma Wilson', roleName: 'Manager' },
    { email: 'employee@renbooks.ai', name: 'Mike Chen', roleName: 'Employee' },
    { email: 'viewer@renbooks.ai', name: 'Read Only User', roleName: 'Viewer' },
    { email: 'auditor@renbooks.ai', name: 'Audit User', roleName: 'Auditor' },
  ],
  'Renaissa AI Labs Pvt LTD.': [
    { email: 'superadmin@renaissa.ai', name: 'System Administrator', roleName: 'Super Administrator' },
    { email: 'admin@renaissa.ai', name: 'Rounie Samel', roleName: 'Administrator' },
    { email: 'finance@renaissa.ai', name: 'Finance Manager', roleName: 'Finance Manager' },
    { email: 'hr@renaissa.ai', name: 'HR Manager', roleName: 'HR Manager' },
    { email: 'pm@renaissa.ai', name: 'Project Manager', roleName: 'Project Manager' },
    { email: 'accountant@renaissa.ai', name: 'Priya Sharma', roleName: 'Accountant' },
    { email: 'manager@renaissa.ai', name: 'Rajesh Kumar', roleName: 'Manager' },
    { email: 'employee@renaissa.ai', name: 'Anita Patel', roleName: 'Employee' },
    { email: 'viewer@renaissa.ai', name: 'Read Only User', roleName: 'Viewer' },
    { email: 'auditor@renaissa.ai', name: 'Audit User', roleName: 'Auditor' },
  ],
  'Tesseract AI': [
    { email: 'superadmin@tesseract.ai', name: 'System Administrator', roleName: 'Super Administrator' },
    { email: 'admin@tesseract.ai', name: 'Rounie Samel', roleName: 'Administrator' },
    { email: 'finance@tesseract.ai', name: 'Finance Manager', roleName: 'Finance Manager' },
    { email: 'hr@tesseract.ai', name: 'HR Manager', roleName: 'HR Manager' },
    { email: 'pm@tesseract.ai', name: 'Project Manager', roleName: 'Project Manager' },
    { email: 'accountant@tesseract.ai', name: 'James Wilson', roleName: 'Accountant' },
    { email: 'manager@tesseract.ai', name: 'Sarah Thompson', roleName: 'Manager' },
    { email: 'employee@tesseract.ai', name: 'David Brown', roleName: 'Employee' },
    { email: 'viewer@tesseract.ai', name: 'Read Only User', roleName: 'Viewer' },
    { email: 'auditor@tesseract.ai', name: 'Audit User', roleName: 'Auditor' },
  ],
  'BridgePoint Solutions': [
    { email: 'superadmin@bridgepoint.com', name: 'System Administrator', roleName: 'Super Administrator' },
    { email: 'admin@bridgepoint.com', name: 'Rounie Samel', roleName: 'Administrator' },
    { email: 'finance@bridgepoint.com', name: 'Finance Manager', roleName: 'Finance Manager' },
    { email: 'hr@bridgepoint.com', name: 'HR Manager', roleName: 'HR Manager' },
    { email: 'pm@bridgepoint.com', name: 'Project Manager', roleName: 'Project Manager' },
    { email: 'accountant@bridgepoint.com', name: 'Michael Johnson', roleName: 'Accountant' },
    { email: 'manager@bridgepoint.com', name: 'Lisa Anderson', roleName: 'Manager' },
    { email: 'employee@bridgepoint.com', name: 'Robert Taylor', roleName: 'Employee' },
    { email: 'viewer@bridgepoint.com', name: 'Read Only User', roleName: 'Viewer' },
    { email: 'auditor@bridgepoint.com', name: 'Audit User', roleName: 'Auditor' },
  ]
};

export async function seedUsers(prisma: PrismaClient, companyId: string) {
  // console.log('👥 Seeding users...');

  // Get company name for user configuration
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    throw new Error(`Company with ID ${companyId} not found`);
  }

  const existingUsers = await prisma.user.findMany({ where: { companyId } });
  if (existingUsers.length === 0) {
    // password: demo123
    // Note: Using bcrypt.hash() with saltRounds=12 for secure password hashing
    // This generates a new hash each time, which is more secure than using a static hash
    const hash = await bcrypt.hash('demo123', 12);

    const userConfigs = TENANT_USERS[company.name as keyof typeof TENANT_USERS] || TENANT_USERS['RenBooks'];

    // Create users with proper RBAC role relationships
    for (const userData of userConfigs) {
      // Find the RBAC role
      const rbacRole = await prisma.rBACRole.findFirst({
        where: { name: userData.roleName, companyId }
      });

      if (rbacRole) {
        // Check if this is a Super Administrator role
        const isSuperAdminRole = userData.roleName === 'Super Administrator';

        const user = await prisma.user.upsert({
          where: { email: userData.email },
          update: {
            isSuperAdmin: isSuperAdminRole // Update isSuperAdmin flag for existing users
          },
          create: {
            email: userData.email,
            name: userData.name,
            password: hash,
            roleId: rbacRole.id, // Direct relationship to RBAC role
            companyId,
            isSuperAdmin: isSuperAdminRole // Set isSuperAdmin flag for Super Administrator role
          }
        });

        // Create UserRole junction record for proper many-to-many relationship
        await prisma.userRole.upsert({
          where: {
            userId_roleId: {
              userId: user.id,
              roleId: rbacRole.id
            }
          },
          update: {},
          create: {
            userId: user.id,
            roleId: rbacRole.id
          }
        });
      }
    }
  }

  // console.log(`✅ Users: ${existingUsers.length} existing, created ${10 - existingUsers.length} new`);
}
