import {
  PageSection,
  PageSectionContent,
  PageSectionDescription,
  PageSectionGroup,
  PageSectionHeader,
  PageSectionTitle,
} from "@/components/page-layout";
import {
  SettingsPage,
  SettingsPageContent,
  SettingsPageDescription,
  SettingsPageHeader,
  SettingsPageTitle,
} from "@/components/settings-layout";
import {
  getDeploymentSettings,
  getInstanceSettings,
} from "@/features/instance-settings/data";
import { loadFooterLinks } from "@/features/instance-settings/loaders";
import { loadAdmin } from "@/features/user/loaders";
import { Trans } from "@/i18n/client";
import { isSelfHosted } from "@/lib/constants";
import { DeploymentForm } from "./deployment-form";
import { FooterLinksField } from "./footer-links-field";
import { InstanceSettingsForm } from "./instance-settings-form";

async function loadData() {
  const [instanceSettings, footerLinks] = await Promise.all([
    getInstanceSettings(),
    loadFooterLinks(),
  ]);

  return {
    instanceSettings,
    footerLinks,
  };
}

export default async function InstanceSettingsPage() {
  await loadAdmin();
  const { instanceSettings, footerLinks } = await loadData();
  const deployment =
    process.env.TERMINUM_DEPLOYMENT === "true"
      ? await getDeploymentSettings()
      : null;

  return (
    <SettingsPage>
      <SettingsPageHeader>
        <SettingsPageTitle>
          <Trans i18nKey="settings" defaults="Settings" />
        </SettingsPageTitle>
        <SettingsPageDescription>
          <Trans
            i18nKey="instanceSettingsDescription"
            defaults="Configure your instance settings"
          />
        </SettingsPageDescription>
      </SettingsPageHeader>
      <SettingsPageContent>
        <PageSectionGroup>
          {deployment && (
            <PageSection variant="card">
              <PageSectionHeader>
                <PageSectionTitle>Deployment</PageSectionTitle>
              </PageSectionHeader>
              <PageSectionContent>
                <DeploymentForm
                  publicOrigin={deployment.publicOrigin ?? ""}
                  defaults={{
                    SMTP_HOST: deployment.config.SMTP_HOST,
                    SMTP_PORT: deployment.config.SMTP_PORT,
                    SMTP_SECURE: deployment.config.SMTP_SECURE,
                    SMTP_USER: deployment.config.SMTP_USER,
                    SUPPORT_EMAIL: deployment.config.SUPPORT_EMAIL,
                    NOREPLY_EMAIL: deployment.config.NOREPLY_EMAIL,
                    S3_BUCKET_NAME: deployment.config.S3_BUCKET_NAME,
                    S3_REGION: deployment.config.S3_REGION,
                    S3_ENDPOINT: deployment.config.S3_ENDPOINT,
                    S3_ACCESS_KEY_ID: deployment.config.S3_ACCESS_KEY_ID,
                  }}
                />
              </PageSectionContent>
            </PageSection>
          )}
          <PageSection variant="card">
            <PageSectionHeader>
              <PageSectionTitle>
                <Trans
                  i18nKey="authenticationAndSecurity"
                  defaults="Authentication & Security"
                />
              </PageSectionTitle>
              <PageSectionDescription>
                <Trans
                  i18nKey="authenticationAndSecurityDescription"
                  defaults="Manage authentication and security settings"
                />
              </PageSectionDescription>
            </PageSectionHeader>
            <PageSectionContent>
              <InstanceSettingsForm defaultValue={instanceSettings} />
            </PageSectionContent>
          </PageSection>
          {isSelfHosted ? (
            <PageSection variant="card">
              <PageSectionHeader>
                <PageSectionTitle>
                  <Trans i18nKey="footerLinks" defaults="Footer links" />
                </PageSectionTitle>
                <PageSectionDescription>
                  <Trans
                    i18nKey="footerLinksDescription"
                    defaults="Links shown on the login, invite and poll pages, for legal notices such as an imprint or privacy policy"
                  />
                </PageSectionDescription>
              </PageSectionHeader>
              <PageSectionContent>
                <FooterLinksField defaultValue={footerLinks} />
              </PageSectionContent>
            </PageSection>
          ) : null}
        </PageSectionGroup>
      </SettingsPageContent>
    </SettingsPage>
  );
}
