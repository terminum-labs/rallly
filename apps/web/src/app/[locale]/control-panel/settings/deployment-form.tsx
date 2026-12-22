"use client";

import { mutationOptions } from "@next-safe-action/adapter-tanstack-query";
import { passwordManagerIgnoreProps } from "@rallly/ui";
import { Button } from "@rallly/ui/button";
import { Input } from "@rallly/ui/input";
import { useMutation } from "@tanstack/react-query";
import { updateDeploymentAction } from "./actions";

const fields = {
  publicOrigin: "Public origin",
  SMTP_HOST: "SMTP host",
  SMTP_PORT: "SMTP port",
  SMTP_USER: "SMTP username",
  SMTP_PWD: "SMTP password",
  SUPPORT_EMAIL: "Support email",
  NOREPLY_EMAIL: "Sender email",
  S3_BUCKET_NAME: "S3 bucket",
  S3_REGION: "S3 region",
  S3_ENDPOINT: "S3 endpoint",
  S3_ACCESS_KEY_ID: "S3 access key ID",
  S3_SECRET_ACCESS_KEY: "S3 secret access key",
} as const;

type PublicField = Exclude<
  keyof typeof fields,
  "publicOrigin" | "SMTP_PWD" | "S3_SECRET_ACCESS_KEY"
>;

export function DeploymentForm({
  publicOrigin,
  defaults,
}: {
  publicOrigin: string;
  defaults: Partial<Record<PublicField | "SMTP_SECURE", string>>;
}) {
  const mutation = useMutation(mutationOptions(updateDeploymentAction));
  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const read = (key: string) => String(data.get(key) ?? "");
        mutation.mutate({
          publicOrigin: read("publicOrigin"),
          SMTP_HOST: read("SMTP_HOST"),
          SMTP_PORT: read("SMTP_PORT"),
          SMTP_SECURE: data.has("SMTP_SECURE") ? "true" : "false",
          SMTP_USER: read("SMTP_USER"),
          SMTP_PWD: read("SMTP_PWD"),
          SUPPORT_EMAIL: read("SUPPORT_EMAIL"),
          NOREPLY_EMAIL: read("NOREPLY_EMAIL"),
          S3_BUCKET_NAME: read("S3_BUCKET_NAME"),
          S3_REGION: read("S3_REGION"),
          S3_ENDPOINT: read("S3_ENDPOINT"),
          S3_ACCESS_KEY_ID: read("S3_ACCESS_KEY_ID"),
          S3_SECRET_ACCESS_KEY: read("S3_SECRET_ACCESS_KEY"),
          clearSmtpPassword: data.has("clearSmtpPassword"),
          disableS3: data.has("disableS3"),
        });
      }}
    >
      <p>
        Leave passwords blank to keep the stored values. Restart Rallly to apply
        changes.
      </p>
      {Object.entries(fields).map(([name, label]) => (
        <div className="grid gap-1" key={name}>
          <label htmlFor={name}>{label}</label>
          <Input
            id={name}
            name={name}
            defaultValue={
              name === "publicOrigin"
                ? publicOrigin
                : name === "SMTP_PWD" || name === "S3_SECRET_ACCESS_KEY"
                  ? undefined
                  : defaults[name as PublicField]
            }
            required={name === "publicOrigin"}
            type={
              name === "SMTP_PWD" || name === "S3_SECRET_ACCESS_KEY"
                ? "password"
                : "text"
            }
            autoComplete="off"
            {...passwordManagerIgnoreProps}
          />
        </div>
      ))}
      <label>
        <input
          name="SMTP_SECURE"
          type="checkbox"
          defaultChecked={defaults.SMTP_SECURE === "true"}
        />{" "}
        Use implicit TLS for SMTP
      </label>
      <label>
        <input name="clearSmtpPassword" type="checkbox" /> Clear stored SMTP
        credentials
      </label>
      <label>
        <input name="disableS3" type="checkbox" /> Disable S3 and clear stored
        settings
      </label>
      <Button type="submit" loading={mutation.isPending}>
        Save deployment settings
      </Button>
      {mutation.isSuccess && <output>Saved. Restart Rallly to apply.</output>}
      {mutation.isError && (
        <p role="alert">Could not save. Check the settings and try again.</p>
      )}
    </form>
  );
}
