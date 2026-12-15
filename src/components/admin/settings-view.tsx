import { PageHead, Card } from "@/components/admin/ui";
import { checkSetting, getSettings, SETTING_FIELDS, SETTING_GROUPS, settingsStamp, siteProfile } from "@/lib/settings";
import { changePasswordAction, saveSettingsAction } from "@/app/admin/actions";
import { ContactExtras } from "@/components/admin/contact-extras";
import { SocialLinks } from "@/components/site/social-links";

const PW_ERRORS: Record<string, string> = {
  current: "Your current password is not right.",
  short: "The new password needs at least 10 characters.",
  match: "The two new passwords do not match.",
  same: "The new password is the same as the current one.",
};

const FIELD_TYPES: Record<string, string> = { tel: "tel", email: "email", url: "url" };

/** Why a field was refused, in the words the person filling it in needs. */
function invalidMessage(key: string): string {
  if (key === "extras") {
    return "One of the extra numbers or addresses is not complete. Use 6 to 20 digits with the country code, or a full email address, then save again.";
  }
  const field = SETTING_FIELDS.find((entry) => entry.key === key);
  if (!field) return "One of the values was not accepted. Check the boxes and save again.";
  const kindReason = checkSetting(field.key, field.kind === "url" ? "https://" : "x");
  if (field.kind === "url") return `${field.label}: use a full address starting with https://`;
  if (field.kind === "email") return `${field.label}: that address does not look complete.`;
  if (field.key === "whatsapp") return kindReason || "WhatsApp number: 8 to 15 digits, country code first.";
  if (field.kind === "tel") return `${field.label}: check the number and save again.`;
  return `${field.label}: keep it under ${field.max} characters.`;
}

export async function SettingsView({ code = "" }: { code?: string }) {
  const [settings, profile, stamp] = await Promise.all([getSettings(), siteProfile(), settingsStamp()]);
  const saved = code === "saved";
  const invalidKey = code.startsWith("invalid-") ? code.slice("invalid-".length) : "";
  const pwChanged = code === "password-changed";
  const pwCode = code.startsWith("password-") && !pwChanged ? code.slice("password-".length) : "";
  const pwError = pwCode ? (PW_ERRORS[pwCode] ?? "The password was not changed.") : "";

  return (
    <>
      <PageHead
        eyebrow="Settings · the whole site"
        title="Settings"
        lead="Business details, contact points and the social profiles the public site reads. Save here and the header, footer, contact page and social links update together."
      />

      {saved ? (
        <p
          role="status"
          className="mb-5 border border-[rgba(47,107,79,0.35)] bg-[rgba(47,107,79,0.08)] px-4 py-3 text-[13px] text-[#2f6b4f]"
        >
          Settings saved and published to the site.
        </p>
      ) : null}
      {invalidKey ? (
        <p
          role="alert"
          className="mb-5 border border-[rgba(140,47,34,0.4)] bg-[rgba(140,47,34,0.08)] px-4 py-3 text-[13px] text-[#7c2b20]"
        >
          {invalidMessage(invalidKey)}
        </p>
      ) : null}

      <form key={stamp} action={saveSettingsAction} className="grid gap-5">
        {SETTING_GROUPS.map((group) => {
          const fields = SETTING_FIELDS.filter((field) => field.group === group.id);
          return (
            <Card key={group.id}>
              <div className="border-b border-line px-5 py-4">
                <h2 className="t-h3 text-ink">{group.title}</h2>
                <p className="mt-1 max-w-[62ch] text-[13px] leading-relaxed text-muted">{group.lead}</p>
              </div>
              <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
                {fields.map((field) => (
                  <label key={field.key} className="block">
                    <span className="t-label mb-1.5 block text-ink-2">{field.label}</span>
                    <input
                      name={field.key}
                      type={FIELD_TYPES[field.kind] ?? "text"}
                      defaultValue={settings[field.key]}
                      maxLength={field.max}
                      placeholder={field.kind === "url" ? "https://" : undefined}
                      className="field"
                      spellCheck={false}
                      autoComplete="off"
                      inputMode={field.kind === "tel" ? "tel" : undefined}
                    />
                    <span className="mt-1.5 block text-[12px] leading-snug text-faint">{field.hint}</span>
                  </label>
                ))}
                {group.id === "contact" ? (
                  <div className="grid gap-4 sm:col-span-2">
                    <ContactExtras kind="phone" rows={profile.phones.slice(1)} />
                    <ContactExtras kind="email" rows={profile.emails.slice(1)} />
                  </div>
                ) : null}
                {group.id === "social" ? (
                  <div className="sm:col-span-2">
                    <p className="t-label mb-2 text-ink-2">Shown in the footer</p>
                    {profile.socials.length ? (
                      <SocialLinks links={profile.socials} />
                    ) : (
                      <p className="text-[12px] leading-snug text-faint">
                        No profiles yet. Add a full address above and its icon appears in the footer and on the contact page.
                      </p>
                    )}
                  </div>
                ) : null}
              </div>
            </Card>
          );
        })}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="a-btn a-btn-primary">
            Save details
          </button>
          <a href="/" target="_blank" rel="noreferrer" className="a-btn a-btn-ghost">
            View site
          </a>
          <span className="text-[12px] text-faint">Saved values go live at once — no publish step.</span>
        </div>
      </form>

      <div className="mt-6">
        <Card>
          <div className="border-b border-line px-5 py-4">
            <h2 className="t-h3 text-ink">Password</h2>
            <p className="mt-1 max-w-[62ch] text-[13px] leading-relaxed text-muted">
              Ten characters minimum. Changing it keeps this browser signed in.
            </p>
          </div>
          {pwChanged ? (
            <p className="border-b border-line bg-[rgba(47,107,79,0.08)] px-5 py-3 text-[13px] text-[#2f6b4f]">
              Password changed. This browser stays signed in.
            </p>
          ) : null}
          {pwError ? (
            <p role="alert" className="border-b border-line bg-[rgba(140,47,34,0.08)] px-5 py-3 text-[13px] text-[#7c2b20]">
              {pwError}
            </p>
          ) : null}
          <form action={changePasswordAction} className="grid gap-4 px-5 py-5 sm:grid-cols-3">
            <label className="block">
              <span className="t-label mb-1.5 block text-ink-2">Current</span>
              <input name="current" type="password" className="field" autoComplete="current-password" required />
            </label>
            <label className="block">
              <span className="t-label mb-1.5 block text-ink-2">New</span>
              <input name="password" type="password" className="field" autoComplete="new-password" minLength={10} required />
            </label>
            <label className="block">
              <span className="t-label mb-1.5 block text-ink-2">Repeat new</span>
              <input name="confirm" type="password" className="field" autoComplete="new-password" minLength={10} required />
            </label>
            <div className="sm:col-span-3">
              <button type="submit" className="a-btn a-btn-ghost">
                Change password
              </button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
