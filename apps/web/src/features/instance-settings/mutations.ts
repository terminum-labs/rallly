import "server-only";

import { prisma } from "@rallly/database";
import { encrypt } from "@rallly/utils/encryption";
import { updateTag } from "next/cache";
import { env } from "@/env";
import { replaceStoredAsset } from "@/features/stored-media/service";
import { instanceSettingsTag } from "./constants";
import type { BrandingLogoType, FooterLink } from "./schema";

export async function updateDeploymentSettings(
  publicOrigin: string,
  config: Record<string, string>,
) {
  await prisma.instanceSettings.update({
    where: { id: 1 },
    data: {
      publicOrigin,
      deploymentConfig: encrypt(JSON.stringify(config), env.SECRET_PASSWORD),
    },
    select: { id: true },
  });
}

export async function updateInstanceSettings(data: {
  disableUserRegistration?: boolean;
  appName?: string;
  primaryColor?: string;
  primaryColorDark?: string;
  hideAttribution?: boolean;
}) {
  // The id 1 row is seeded by migration, so it always exists
  await prisma.instanceSettings.update({
    where: {
      id: 1,
    },
    data,
  });

  updateTag(instanceSettingsTag);
}

export async function updateInstanceLogo({
  logoType,
  imageKey,
}: {
  logoType: BrandingLogoType;
  imageKey: string | null;
}) {
  const instanceSettings = await prisma.instanceSettings.findUnique({
    where: {
      id: 1,
    },
    select: {
      logo: true,
      logoDark: true,
      logoIcon: true,
    },
  });

  await replaceStoredAsset({
    currentKey: instanceSettings?.[logoType],
    nextKey: imageKey,
    persist: async () => {
      await prisma.instanceSettings.update({
        where: {
          id: 1,
        },
        data: {
          [logoType]: imageKey,
        },
      });

      updateTag(instanceSettingsTag);
    },
  });
}

export async function updateInstanceFooterLinks(footerLinks: FooterLink[]) {
  await prisma.instanceSettings.update({
    where: {
      id: 1,
    },
    data: {
      footerLinks,
    },
  });

  updateTag(instanceSettingsTag);
}
