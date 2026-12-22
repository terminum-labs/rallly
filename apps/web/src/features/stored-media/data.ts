import "server-only";

import { prisma } from "@rallly/database";

export function getStoredMedia(key: string) {
  return prisma.storedMedia.findUnique({ where: { key } });
}
