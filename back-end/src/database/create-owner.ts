import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { AppDataSource } from './data-source';
import { UserGroup } from '../users/entities/user-group.entity';
import { User } from '../users/entities/user.entity';

async function run() {
  if (process.env.NODE_ENV === 'production' && !process.env.OWNER_PASSWORD?.trim()) {
    throw new Error('Set OWNER_PASSWORD before creating a production platform owner');
  }

  await AppDataSource.initialize();
  const groupRepo = AppDataSource.getRepository(UserGroup);
  const userRepo = AppDataSource.getRepository(User);

  let ownerGroup = await groupRepo.findOne({ where: { code: 'PLATFORM_OWNER' } });
  if (!ownerGroup) {
    ownerGroup = await groupRepo.save(
      groupRepo.create({
        name: 'Platform Owner',
        code: 'PLATFORM_OWNER',
        description: 'Platform license control, module feature flags, and live store branding',
        status: 1,
      }),
    );
  }

  const username = process.env.OWNER_USERNAME || 'owner';
  const password = process.env.OWNER_PASSWORD || 'Owner@12345';
  const email = process.env.OWNER_EMAIL || 'owner@pidankhmersilk.com';
  const name = process.env.OWNER_NAME || 'Platform Owner';

  const existing = await userRepo.findOne({ where: { username } });
  if (existing) {
    console.log(`Platform owner user "${username}" already exists (id=${existing.id}).`);
  } else {
    const passwordHash = await bcrypt.hash(password, 10);
    const saved = await userRepo.save(
      userRepo.create({
        groupId: ownerGroup.id,
        name,
        username,
        email,
        phone: '+855 12 000 000',
        passwordHash,
        statusId: 1,
      }),
    );
    console.log(`Created platform owner "${saved.username}" (id=${saved.id}).`);
  }

  await AppDataSource.destroy();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
