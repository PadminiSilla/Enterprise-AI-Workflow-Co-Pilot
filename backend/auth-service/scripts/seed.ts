import { getPrismaClient } from '../src/utils/db';
import { PasswordService } from '../src/utils/password';
import logger from '../src/utils/logger';

async function seed() {
  const prisma = getPrismaClient();

  try {
    logger.info('Seeding auth database');

    const tenant = await prisma.tenant.upsert({
      where: { slug: 'default-tenant' },
      update: {},
      create: {
        name: 'Default Tenant',
        slug: 'default-tenant',
        status: 'active',
      },
    });

    const permissionInputs = [
      ['user', 'read'],
      ['user', 'write'],
      ['role', 'read'],
      ['role', 'write'],
      ['tenant', 'read'],
      ['audit', 'read'],
      ['workflow', 'read'],
      ['workflow', 'write'],
    ];

    const permissions = await Promise.all(
      permissionInputs.map(([resource, action]) =>
        prisma.permission.upsert({
          where: { tenantId_resource_action: { tenantId: tenant.id, resource, action } },
          update: {},
          create: {
            tenantId: tenant.id,
            resource,
            action,
            description: `${action} ${resource}`,
            isSystem: true,
          },
        })
      )
    );

    const adminRole = await prisma.role.upsert({
      where: { tenantId_name: { tenantId: tenant.id, name: 'Admin' } },
      update: {},
      create: {
        tenantId: tenant.id,
        name: 'Admin',
        description: 'Administrator role with full permissions',
        isSystem: true,
      },
    });

    await prisma.role.upsert({
      where: { tenantId_name: { tenantId: tenant.id, name: 'User' } },
      update: {},
      create: {
        tenantId: tenant.id,
        name: 'User',
        description: 'Regular user role',
        isSystem: true,
      },
    });

    for (const permission of permissions) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: adminRole.id, permissionId: permission.id } },
        update: {},
        create: { roleId: adminRole.id, permissionId: permission.id },
      });
    }

    const adminUser = await prisma.user.upsert({
      where: { email: 'admin@example.com' },
      update: {},
      create: {
        email: 'admin@example.com',
        passwordHash: await PasswordService.hash('Admin123456'),
        firstName: 'Admin',
        lastName: 'User',
        emailVerified: true,
        emailVerifiedAt: new Date(),
        status: 'active',
      },
    });

    await prisma.tenantMembership.upsert({
      where: { tenantId_userId: { tenantId: tenant.id, userId: adminUser.id } },
      update: {},
      create: {
        tenantId: tenant.id,
        userId: adminUser.id,
        roleId: adminRole.id,
        status: 'active',
        acceptedAt: new Date(),
      },
    });

    logger.info(
      { tenantId: tenant.id, adminUserId: adminUser.id, permissions: permissions.length },
      'Database seeding completed successfully'
    );
  } catch (error) {
    logger.error({ error }, 'Database seeding failed');
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

void seed();
