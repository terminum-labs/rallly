"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDeploymentSettings } from "@/features/instance-settings/data";
import {
  updateDeploymentSettings,
  updateInstanceFooterLinks,
  updateInstanceSettings,
} from "@/features/instance-settings/mutations";
import {
  footerLinksSchema,
  instanceSettingsSchema,
} from "@/features/instance-settings/schema";
import { isSelfHosted } from "@/lib/constants";
import { AppError } from "@/lib/errors/app-error";
import { adminActionClient } from "@/lib/safe-action/server";

const optionalText = z.string().trim().max(512);
const httpUrl = z.url({ protocol: /^https?$/ });
const optionalUrl = z.union([httpUrl, z.literal("")]);
const deploymentSchema = z.object({
  publicOrigin: httpUrl.refine((value) => new URL(value).origin === value),
  SMTP_HOST: optionalText,
  SMTP_PORT: z
    .string()
    .regex(/^(|[0-9]{1,5})$/)
    .refine((port) => !port || (Number(port) > 0 && Number(port) <= 65535)),
  SMTP_SECURE: z.enum(["true", "false"]),
  SMTP_USER: optionalText,
  SMTP_PWD: z.string().max(2048),
  SUPPORT_EMAIL: z.union([z.email(), z.literal("")]),
  NOREPLY_EMAIL: z.union([z.email(), z.literal("")]),
  S3_BUCKET_NAME: optionalText,
  S3_REGION: optionalText,
  S3_ENDPOINT: optionalUrl,
  S3_ACCESS_KEY_ID: optionalText,
  S3_SECRET_ACCESS_KEY: z.string().max(2048),
  clearSmtpPassword: z.boolean(),
  disableS3: z.boolean(),
});

export const updateDeploymentAction = adminActionClient
  .metadata({ actionName: "update_deployment" })
  .inputSchema(deploymentSchema)
  .action(
    async ({
      parsedInput: { publicOrigin, clearSmtpPassword, disableS3, ...config },
    }) => {
      if (process.env.TERMINUM_DEPLOYMENT !== "true") {
        throw new AppError({
          code: "FORBIDDEN",
          message: "Deployment settings are not enabled",
        });
      }

      const { config: stored } = await getDeploymentSettings();
      config.SMTP_PWD =
        clearSmtpPassword || !config.SMTP_HOST
          ? ""
          : config.SMTP_PWD || stored.SMTP_PWD || "";
      if (clearSmtpPassword) {
        config.SMTP_USER = "";
      }
      if (disableS3) {
        config.S3_BUCKET_NAME = "";
        config.S3_REGION = "";
        config.S3_ENDPOINT = "";
        config.S3_ACCESS_KEY_ID = "";
        config.S3_SECRET_ACCESS_KEY = "";
      } else if (config.S3_BUCKET_NAME) {
        config.S3_SECRET_ACCESS_KEY ||= stored.S3_SECRET_ACCESS_KEY || "";
      }

      if (
        Boolean(config.SMTP_USER) !== Boolean(config.SMTP_PWD) ||
        (config.SMTP_HOST && !config.SUPPORT_EMAIL) ||
        ((config.S3_BUCKET_NAME ||
          config.S3_ACCESS_KEY_ID ||
          config.S3_SECRET_ACCESS_KEY) &&
          !(
            config.S3_BUCKET_NAME &&
            config.S3_REGION &&
            config.S3_ACCESS_KEY_ID &&
            config.S3_SECRET_ACCESS_KEY
          ))
      ) {
        throw new AppError({
          code: "FORBIDDEN",
          message: "Complete the SMTP or S3 configuration before saving",
        });
      }

      await updateDeploymentSettings(publicOrigin, config);
      revalidatePath("/[locale]/control-panel/settings", "page");
    },
  );

export const updateInstanceSettingsAction = adminActionClient
  .metadata({
    actionName: "update_instance_settings",
  })
  .inputSchema(instanceSettingsSchema)
  .action(async ({ parsedInput }) => {
    await updateInstanceSettings(parsedInput);
  });

export const updateFooterLinksAction = adminActionClient
  .metadata({
    actionName: "update_footer_links",
  })
  .inputSchema(footerLinksSchema)
  .action(async ({ parsedInput }) => {
    // Cloud renders its own static links, so `loadFooterLinks` discards
    // whatever is stored. Without this, a cloud admin would save, see a
    // success toast, and reload into an empty form.
    if (!isSelfHosted) {
      throw new AppError({
        code: "FORBIDDEN",
        message: "Footer links are not available on this instance",
      });
    }

    await updateInstanceFooterLinks(parsedInput.footerLinks);
  });
