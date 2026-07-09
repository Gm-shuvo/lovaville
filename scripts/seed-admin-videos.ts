import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient, AdminVideoStatus } from '../apps/social-service/src/generated/prisma';

type EnvMap = Record<string, string>;

const DEFAULT_VIDEOS = [
  'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
  'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
  'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
  'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
  'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4',
  'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
  'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
  'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4',
] as const;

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
  const socialEnv = parseEnvFile(path.join(rootDir, 'apps/social-service/.env'));

  const databaseUrl =
    process.env.SOCIAL_DATABASE_URL ??
    process.env.SOCIAL_SERVICE_DATABASE_URL ??
    socialEnv.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error(
      'Social DB URL not found. Set SOCIAL_DATABASE_URL or apps/social-service/.env DATABASE_URL.',
    );
  }

  const createdBy = (process.env.ADMIN_VIDEO_CREATED_BY ?? 'seed-script').trim();
  if (!createdBy) {
    throw new Error('ADMIN_VIDEO_CREATED_BY must not be empty if set.');
  }

  const shouldReset =
    process.argv.includes('--reset') || process.argv.includes('--delete');

  return {
    databaseUrl,
    createdBy,
    shouldReset,
  };
}

function titleFromUrl(url: string) {
  const raw = url.split('/').pop() ?? url;
  const withoutExt = raw.replace(/\.[^/.]+$/, '');
  return withoutExt
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();
}

async function seedAdminVideos() {
  const config = getConfig();

  const prisma = new PrismaClient({
    datasources: { db: { url: config.databaseUrl } },
  });

  try {
    if (config.shouldReset) {
      const deleted = await prisma.adminVideo.deleteMany({
        where: {
          createdBy: config.createdBy,
          videoUrl: { in: [...DEFAULT_VIDEOS] },
        },
      });
      console.log(`Deleted ${deleted.count} seeded admin videos.`);
    }

    let createdCount = 0;
    let skippedCount = 0;

    for (const videoUrl of DEFAULT_VIDEOS) {
      const existing = await prisma.adminVideo.findFirst({ where: { videoUrl } });
      if (existing) {
        skippedCount++;
        continue;
      }

      const title = titleFromUrl(videoUrl);
      const videoFileKey = `external:${videoUrl.split('/').pop() ?? 'video.mp4'}`;

      await prisma.adminVideo.create({
        data: {
          title,
          description: `Seeded sample video: ${title}`,
          videoUrl,
          videoFileKey,
          thumbnailUrl: null,
          thumbnailFileKey: null,
          status: AdminVideoStatus.PUBLISHED,
          publishedAt: new Date(),
          createdBy: config.createdBy,
          mimeType: 'video/mp4',
          videoDurationSec: 60,
          videoWidth: 1280,
          videoHeight: 720,
          videoAspectRatio: 1280 / 720,
          videoSizeBytes: 50 * 1024 * 1024,
        },
      });

      createdCount++;
    }

    console.log(
      `Seeded admin videos: created=${createdCount}, skipped_existing=${skippedCount}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

void seedAdminVideos().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Failed to seed admin videos: ${message}`);
  process.exit(1);
});

