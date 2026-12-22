import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { UsersService } from './users.service';

describe('UsersService (Privilege Escalation & Lockout Guards)', () => {
  const adminActor = {
    id: 1,
    name: 'Store Admin',
    username: 'admin',
    group: { id: 1, code: 'ADMIN' },
  } as any;

  const ownerActor = {
    id: 99,
    name: 'Platform Owner',
    username: 'owner',
    group: { id: 4, code: 'PLATFORM_OWNER' },
  } as any;

  function buildService({
    groups = [
      { id: 1, name: 'Admin', code: 'ADMIN', status: 1 },
      { id: 2, name: 'Cashier', code: 'CASHIER', status: 1 },
      { id: 3, name: 'Auditor', code: 'AUDITOR', status: 1 },
      { id: 4, name: 'Platform Owner', code: 'PLATFORM_OWNER', status: 1 },
    ],
    users = [] as any[],
    activeAdminCount = 1,
  } = {}) {
    const qb = {
      innerJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getCount: jest.fn(async () => activeAdminCount),
    };
    const userRepo = {
      findOne: jest.fn(async ({ where }: any) => {
        if (where?.id !== undefined) return users.find((u) => u.id === where.id) ?? null;
        if (where?.username !== undefined) return users.find((u) => u.username === where.username) ?? null;
        if (where?.email !== undefined) return users.find((u) => u.email === where.email) ?? null;
        return null;
      }),
      create: jest.fn((data) => ({ ...data })),
      save: jest.fn(async (data) => ({ ...data, id: data.id ?? 10 })),
      createQueryBuilder: jest.fn(() => qb),
      manager: {
        transaction: jest.fn(async (cb) =>
          cb({
            save: jest.fn(async (_entity, data) => data),
            delete: jest.fn(async () => undefined),
            findOne: jest.fn(async (_entity, { where }: any) => groups.find((g) => g.id === where.id) ?? null),
            existsBy: jest.fn(async () => false),
            createQueryBuilder: jest.fn(() => ({
              delete: jest.fn().mockReturnThis(),
              from: jest.fn().mockReturnThis(),
              where: jest.fn().mockReturnThis(),
              execute: jest.fn(async () => undefined),
            })),
          }),
        ),
      },
    };
    const groupRepo = {
      findOne: jest.fn(async ({ where }: any) => groups.find((g) => g.id === where.id) ?? null),
      manager: userRepo.manager,
    };
    const auditService = { log: jest.fn(async () => undefined) };
    const service = new UsersService(userRepo as any, groupRepo as any, auditService as any);
    return { service, userRepo, groupRepo, auditService };
  }

  it('blocks ADMIN from assigning PLATFORM_OWNER role on createUser', async () => {
    const { service } = buildService();
    await expect(
      service.createUser(
        {
          group_id: 4,
          name: 'Sneaky',
          username: 'sneaky',
          email: 'sneaky@example.com',
          password: 'Password@123',
        },
        adminActor,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks ADMIN from modifying or retiring a PLATFORM_OWNER user', async () => {
    const { service } = buildService({
      users: [
        { id: 99, username: 'owner', statusId: 1, groupId: 4, group: { id: 4, code: 'PLATFORM_OWNER' } },
      ],
    });
    await expect(service.updateUser(99, { status_id: 0 }, adminActor)).rejects.toThrow(ForbiddenException);
    await expect(service.retireUser(99, adminActor)).rejects.toThrow(ForbiddenException);
  });

  it('blocks ADMIN from promoting an existing user to PLATFORM_OWNER', async () => {
    const { service } = buildService({
      users: [
        { id: 2, username: 'cashier1', statusId: 1, groupId: 2, group: { id: 2, code: 'CASHIER' } },
      ],
    });
    await expect(service.updateUser(2, { group_id: 4 }, adminActor)).rejects.toThrow(ForbiddenException);
  });

  it('blocks retiring the final active administrator', async () => {
    const { service } = buildService({
      activeAdminCount: 1,
      users: [
        { id: 5, username: 'other_admin', statusId: 1, groupId: 1, group: { id: 1, code: 'ADMIN' } },
      ],
    });
    await expect(service.retireUser(5, ownerActor)).rejects.toThrow(BadRequestException);
  });

  it('blocks deactivating ADMIN/PLATFORM_OWNER groups and deleting PLATFORM_OWNER group', async () => {
    const { service } = buildService();
    await expect(service.updateGroup(1, { status: 0 }, adminActor)).rejects.toThrow(BadRequestException);
    await expect(service.updateGroup(4, { status: 0 }, ownerActor)).rejects.toThrow(BadRequestException);
    await expect(service.updateGroup(4, { name: 'Hacked' }, adminActor)).rejects.toThrow(ForbiddenException);
    await expect(service.deleteGroup(4, ownerActor)).rejects.toThrow(ConflictException);
  });
});
