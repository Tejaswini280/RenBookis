import { PrismaClient } from '@prisma/client';

// Simple in-memory cache for permissions
interface PermissionCache {
  [userId: string]: {
    permissions: string[];
    timestamp: number;
    roles: string[];
  };
}

export class RBACService {
  private prisma: PrismaClient;
  private cache: PermissionCache = {};
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Get all permissions for a user based on their RBAC roles (with caching)
   */
  async getUserPermissions(userId: string): Promise<string[]> {
    try {
      console.log('🚀 RBAC Service called for user:', userId);

      // Check cache first
      const cached = this.cache[userId];
      const now = Date.now();

      if (cached && (now - cached.timestamp) < this.CACHE_TTL) {
        console.log('📋 Returning cached permissions:', cached.permissions);
        return cached.permissions;
      }

      // Cache miss or expired - fetch from database
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          isSuperAdmin: true, // Include isSuperAdmin field for superadmin check
          userRoles: {
            include: {
              role: {
                include: {
                  rolePermissions: {
                    include: {
                      permission: true
                    }
                  }
                }
              }
            }
          },
          role: {
            include: {
              rolePermissions: {
                include: {
                  permission: true
                }
              }
            }
          }
        }
      });

      if (!user) {
        return [];
      }

      // SUPERADMIN CHECK: If user is superadmin, give them all permissions
      console.log('🔍 RBAC Debug - User:', userId, 'isSuperAdmin:', user.isSuperAdmin);
      if (user.isSuperAdmin) {
        console.log('⭐ Superadmin detected, returning wildcard permissions');
        const superAdminPermissions = ['*'];

        // Cache the result
        this.cache[userId] = {
          permissions: superAdminPermissions,
          timestamp: now,
          roles: ['SuperAdmin']
        };

        return superAdminPermissions;
      }

      const permissions = new Set<string>();

      // Add permissions from direct role (roleId)
      if (user.role?.rolePermissions) {
        user.role.rolePermissions.forEach(rp => {
          permissions.add(`${rp.permission.resource}:${rp.permission.action}`);
        });
      }

      // Add permissions from userRoles (many-to-many)
      if (user.userRoles) {
        user.userRoles.forEach(userRole => {
          if (userRole.role?.rolePermissions) {
            userRole.role.rolePermissions.forEach(rp => {
              permissions.add(`${rp.permission.resource}:${rp.permission.action}`);
            });
          }
        });
      }

      const permissionArray = Array.from(permissions);

      // Cache the result
      this.cache[userId] = {
        permissions: permissionArray,
        timestamp: now,
        roles: [] // Will be populated by getUserRoles if needed
      };

      return permissionArray;
    } catch (error) {
      console.error('Error getting user permissions:', error);
      return [];
    }
  }

  /**
   * Check if user has specific permission
   */
  async hasPermission(userId: string, resource: string, action: string): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);

    // If user has wildcard permission (*), they have all permissions
    if (permissions.includes('*')) {
      return true;
    }

    return permissions.includes(`${resource}:${action}`);
  }

  /**
   * Check if user has any of the specified permissions
   */
  async hasAnyPermission(userId: string, requiredPermissions: string[]): Promise<boolean> {
    const userPermissions = await this.getUserPermissions(userId);

    // If user has wildcard permission (*), they have all permissions
    if (userPermissions.includes('*')) {
      return true;
    }

    return requiredPermissions.some(perm => userPermissions.includes(perm));
  }

  /**
   * Get user's roles (both direct and through userRoles) with caching
   */
  async getUserRoles(userId: string): Promise<string[]> {
    try {
      // Check cache first
      const cached = this.cache[userId];
      const now = Date.now();

      if (cached && (now - cached.timestamp) < this.CACHE_TTL && cached.roles.length > 0) {
        return cached.roles;
      }

      // Cache miss or expired - fetch from database
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          userRoles: {
            include: {
              role: true
            }
          },
          role: true
        }
      });

      if (!user) {
        return [];
      }

      const roles = new Set<string>();

      if (user.role) {
        roles.add(user.role.name);
      }

      if (user.userRoles) {
        user.userRoles.forEach(userRole => {
          roles.add(userRole.role.name);
        });
      } 

      const roleArray = Array.from(roles);

      // Update cache with roles
      if (this.cache[userId]) {
        this.cache[userId].roles = roleArray;
      } else {
        this.cache[userId] = {
          permissions: [],
          timestamp: now,
          roles: roleArray
        };
      }

      return roleArray;
    } catch (error) {
      console.error('Error getting user roles:', error);
      return [];
    }
  }

  /**
   * Check if user has specific role
   */
  async hasRole(userId: string, roleName: string): Promise<boolean> {
    const roles = await this.getUserRoles(userId);
    return roles.includes(roleName);
  }

  /**
   * Get role by name for a company
   */
  async getRoleByName(companyId: string, roleName: string) {
    return await this.prisma.rBACRole.findFirst({
      where: {
        companyId,
        name: roleName,
        isActive: true
      }
    });
  }

  /**
   * Get all active roles for a company
   */
  async getCompanyRoles(companyId: string) {
    return await this.prisma.rBACRole.findMany({
      where: {
        companyId,
        isActive: true
      },
      include: {
        rolePermissions: {
          include: {
            permission: true
          }
        }
      }
    });
  }

  /**
   * Assign role to user
   */
  async assignRoleToUser(userId: string, roleId: string): Promise<void> {
    // Check if user already has this role
    const existing = await this.prisma.userRole.findFirst({
      where: { userId, roleId }
    });

    if (!existing) {
      await this.prisma.userRole.create({
        data: { userId, roleId }
      });

      // Invalidate cache for this user
      this.invalidateUserCache(userId);

      // Log permission change for audit
      await this.logPermissionChange(userId, 'role_assigned', { roleId });
    }
  }

  /**
   * Remove role from user
   */
  async removeRoleFromUser(userId: string, roleId: string): Promise<void> {
    await this.prisma.userRole.deleteMany({
      where: { userId, roleId }
    });

    // Invalidate cache for this user
    this.invalidateUserCache(userId);

    // Log permission change for audit
    await this.logPermissionChange(userId, 'role_removed', { roleId });
  }

  /**
   * Get all permissions for a role
   */
  async getRolePermissions(roleId: string): Promise<string[]> {
    const role = await this.prisma.rBACRole.findUnique({
      where: { id: roleId },
      include: {
        rolePermissions: {
          include: {
            permission: true
          }
        }
      }
    });

    if (!role) {
      return [];
    }

    return role.rolePermissions.map(rp =>
      `${rp.permission.resource}:${rp.permission.action}`
    );
  }

  /**
   * Invalidate cache for a specific user
   */
  invalidateUserCache(userId: string): void {
    delete this.cache[userId];
  }

  /**
   * Invalidate cache for all users in a company
   */
  async invalidateCompanyCache(companyId: string): Promise<void> {
    try {
      const users = await this.prisma.user.findMany({
        where: { companyId },
        select: { id: true }
      });

      users.forEach(user => {
        delete this.cache[user.id];
      });
    } catch (error) {
      console.error('Error invalidating company cache:', error);
    }
  }

  /**
   * Clear all cache
   */
  clearCache(): void {
    this.cache = {};
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { entries: number; totalSize: number; hitRate?: number } {
    const entries = Object.keys(this.cache).length;
    let totalSize = 0;

    for (const userId in this.cache) {
      const userCache = this.cache[userId];
      totalSize += userCache.permissions.length;
      totalSize += userCache.roles.length;
    }

    return {
      entries,
      totalSize,
    };
  }

  /**
   * Clean expired cache entries
   */
  cleanExpiredCache(): void {
    const now = Date.now();
    const expiredUserIds: string[] = [];

    for (const userId in this.cache) {
      if (now - this.cache[userId].timestamp > this.CACHE_TTL) {
        expiredUserIds.push(userId);
      }
    }

    expiredUserIds.forEach(userId => {
      delete this.cache[userId];
    });

    if (expiredUserIds.length > 0) {
      console.log(`Cleaned ${expiredUserIds.length} expired cache entries`);
    }
  }

  /**
   * Log permission changes for audit trail
   */
  private async logPermissionChange(userId: string, changeType: string, details: any): Promise<void> {
    try {
      await this.prisma.permissionAudit.create({
        data: {
          changeType,
          changedById: userId, // Could be passed as parameter for admin changes
          metadata: {
            userId,
            details: JSON.stringify(details)
          }
        } as any
      });
    } catch (error) {
      console.error('Error logging permission change:', error);
    }
  }
}
