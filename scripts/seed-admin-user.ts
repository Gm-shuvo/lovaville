import * as bcrypt from 'bcrypt';
import * as fs from 'fs';
import * as path from 'path';
import {
  PrismaClient as AuthPrismaClient,
} from '../apps/auth-service/src/generated/prisma';
import {
  PrismaClient as UserPrismaClient,
  UserRole,
  UserStatus,
} from '../apps/user-service/src/generated/prisma';

type EnvMap = Record<string, string>;

const ADMIN_DEFAULTS = {
  email: 'admin@moderering.com',
  password: 'Admin123!',
  fullName: 'System Admin',
  nickname: 'admin',
  dateOfBirth: '1990-01-01',
  phoneNumber: '',
};

function parseEnvFile(filePath: string): EnvMap {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);
  const env: EnvMap = {};

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex <= 0) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    env[key] = value;
  }

  return env;
}

function getConfig() {
  const rootDir = path.resolve(__dirname, '..');
  const authEnv = parseEnvFile(path.join(rootDir, 'apps/auth-service/.env'));
  const userEnv = parseEnvFile(path.join(rootDir, 'apps/user-service/.env'));

  const authDbUrl =
    process.env.AUTH_DATABASE_URL ??
    process.env.AUTH_SERVICE_DATABASE_URL ??
    authEnv.DATABASE_URL;
  const userDbUrl =
    process.env.USER_DATABASE_URL ??
    process.env.USER_SERVICE_DATABASE_URL ??
    userEnv.DATABASE_URL;

  if (!authDbUrl) {
    throw new Error(
      'Auth DB URL not found. Set AUTH_DATABASE_URL or apps/auth-service/.env DATABASE_URL.',
    );
  }
  if (!userDbUrl) {
    throw new Error(
      'User DB URL not found. Set USER_DATABASE_URL or apps/user-service/.env DATABASE_URL.',
    );
  }

  const email = (
    process.env.ADMIN_EMAIL ??
    ADMIN_DEFAULTS.email
  ).toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD ?? ADMIN_DEFAULTS.password;
  const fullName = process.env.ADMIN_FULL_NAME ?? ADMIN_DEFAULTS.fullName;
  const nickname = process.env.ADMIN_NICKNAME ?? ADMIN_DEFAULTS.nickname;
  const dateOfBirth = new Date(
    process.env.ADMIN_DATE_OF_BIRTH ?? ADMIN_DEFAULTS.dateOfBirth,
  );
  const phoneNumber = process.env.ADMIN_PHONE_NUMBER ?? ADMIN_DEFAULTS.phoneNumber;

  if (Number.isNaN(dateOfBirth.getTime())) {
    throw new Error(
      'Invalid ADMIN_DATE_OF_BIRTH. Use YYYY-MM-DD format, e.g. 1990-01-01.',
    );
  }

  if (password.length < 6) {
    throw new Error('ADMIN_PASSWORD must be at least 6 characters.');
  }

  return {
    authDbUrl,
    userDbUrl,
    email,
    password,
    fullName,
    nickname,
    dateOfBirth,
    phoneNumber,
  };
}

async function generateUniqueSlug(
  prisma: UserPrismaClient,
  preferredNickname: string,
): Promise<string> {
  const baseSlug = preferredNickname
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'admin';

  let candidate = baseSlug;
  let suffix = 1;

  while (await prisma.user.findUnique({ where: { slug: candidate } })) {
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

async function seedAdminUser() {
  const config = getConfig();

  const authPrisma = new AuthPrismaClient({
    datasources: { db: { url: config.authDbUrl } },
  });
  const userPrisma = new UserPrismaClient({
    datasources: { db: { url: config.userDbUrl } },
  });

  try {
    const hashedPassword = await bcrypt.hash(config.password, 12);

    const existingAuth = await authPrisma.authUser.findUnique({
      where: { email: config.email },
    });

    const authUser = existingAuth
      ? await authPrisma.authUser.update({
          where: { id: existingAuth.id },
          data: {
            password: hashedPassword,
            isActive: true,
            updatedAt: new Date(),
          },
        })
      : await authPrisma.authUser.create({
          data: {
            email: config.email,
            password: hashedPassword,
            isActive: true,
          },
        });

    const existingUser = await userPrisma.user.findUnique({
      where: { email: config.email },
      include: { profile: true },
    });

    if (existingUser && existingUser.id !== authUser.id) {
      throw new Error(
        `User-service row for ${config.email} exists with a different id (${existingUser.id}) than auth-service id (${authUser.id}). Resolve this mismatch before seeding.`,
      );
    }

    const mergedRoles = Array.from(
      new Set([...(existingUser?.roles ?? [UserRole.USER]), UserRole.ADMIN]),
    );

    const slug =
      existingUser?.slug ||
      (await generateUniqueSlug(userPrisma, config.nickname));

    const user = existingUser
      ? await userPrisma.user.update({
          where: { id: existingUser.id },
          data: {
            fullName: config.fullName,
            nickname: config.nickname,
            dateOfBirth: config.dateOfBirth,
            phoneNumber: config.phoneNumber || null,
            roles: mergedRoles,
            isActive: true,
            isBlocked: false,
            status: UserStatus.ACTIVE,
            emailVerified: true,
            identityVerified: true,
            identityVerifiedAt: new Date(),
            identityVerificationMethod: 'manual',
          },
          include: { profile: true },
        })
      : await userPrisma.user.create({
          data: {
            id: authUser.id,
            email: config.email,
            fullName: config.fullName,
            nickname: config.nickname,
            dateOfBirth: config.dateOfBirth,
            phoneNumber: config.phoneNumber || null,
            slug,
            roles: [UserRole.USER, UserRole.ADMIN],
            isActive: true,
            isBlocked: false,
            status: UserStatus.ACTIVE,
            emailVerified: true,
            identityVerified: true,
            identityVerifiedAt: new Date(),
            identityVerificationMethod: 'manual',
          },
          include: { profile: true },
        });

    if (!user.profile) {
      await userPrisma.profile.create({
        data: {
          userId: user.id,
          bio: 'Platform administrator',
          searchable: false,
          showAge: false,
          showLocation: false,
          showOnlineStatus: false,
        },
      });
    }

    console.log('Admin user seeded successfully.');
    console.log(`Email: ${config.email}`);
    console.log(`Password: ${config.password}`);
    console.log(`User ID: ${user.id}`);
    console.log(`Roles: ${mergedRoles.join(', ')}`);
  } finally {
    await Promise.all([authPrisma.$disconnect(), userPrisma.$disconnect()]);
  }
}

void seedAdminUser().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Failed to seed admin user: ${message}`);
  process.exit(1);
});
