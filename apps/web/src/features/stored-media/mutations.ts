import "server-only";

import { prisma } from "@rallly/database";

export async function deleteStoredMedia(key: string) {
  const { count } = await prisma.storedMedia.deleteMany({ where: { key } });
  return count > 0;
}

export async function saveStoredMedia(
  key: string,
  contentType: string,
  data: Uint8Array<ArrayBuffer>,
) {
  await prisma.storedMedia.upsert({
    where: { key },
    create: { key, contentType, data },
    update: { contentType, data },
    select: { key: true },
  });
}
