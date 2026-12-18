import { SetMetadata } from '@nestjs/common';

export type RoleCode = 'PLATFORM_OWNER' | 'ADMIN' | 'CASHIER' | 'AUDITOR';
export const ROLES_KEY = 'roles';
export const Roles = (...roles: RoleCode[]) => SetMetadata(ROLES_KEY, roles);
