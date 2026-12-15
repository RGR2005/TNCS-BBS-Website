import { recordNotification } from "@/lib/enquiries";
import type { Enquiry } from "@/lib/enquiries";
import { getMailTemplate, resolveMail, sendMail, templateBrand } from "@/lib/mail";
import { renderEnquiryEmail, type TemplateEnquiry } from "@/lib/mail-template";
import { siteUrl } from "@/lib/site";

export type NotifyResult = { ok: boolean; detail: string };

/** True once the chosen provider (Resend key or SMTP login) is filled in. */
export async function mailConfigured(): Promise<boolean> {
  return (await resolveMail()).authReady;
}

/** The address a new enquiry is emailed to, as resolved on /admin/mail. */
export async function notificationRecipient(): Promise<string> {
  return (await resolveMail()).to;
}

export function enquiryAdminLink(enquiry: { id: number }): string {
  return `${siteUrl}/admin/enquiries/${enquiry.id}`;
}

/** Just the fields the email template can use. */
export function templateEnquiry(enquiry: Enquiry): TemplateEnquiry {
  return {
    reference: enquiry.reference,
    name: enquiry.name,
    company: enquiry.company,
    email: enquiry.email,
    phone: enquiry.phone,
    scope: enquiry.scope,
    tonnage: enquiry.tonnage,
    location: enquiry.location,
    neededBy: enquiry.neededBy,
    message: enquiry.message,
    createdAt: enquiry.createdAt,
  };
}

/**
 * Sends the owner's notification for one enquiry and records the outcome on
 * the row, so the admin can show "sent 10:42" or why it did not go out.
 * Never throws: the enquiry is already saved by the time this runs.
 */
export async function notifyEnquiry(enquiry: Enquiry, actor = "system"): Promise<NotifyResult> {
  try {
    const config = await resolveMail();

    if (!config.enabled) {
      const detail = "Email notifications are switched off on the Mail screen.";
      await recordNotification(enquiry.id, actor, detail);
      return { ok: false, detail };
    }
    if (!config.to) {
      const detail = "No notification address: set one on the Mail screen, or fill Email in Settings.";
      await recordNotification(enquiry.id, actor, detail);
      return { ok: false, detail };
    }
    if (!config.authReady) {
      const detail =
        config.provider === "smtp"
          ? "No SMTP login: fill the Gmail address and its app password on the Mail screen to send this email."
          : "No mail key: paste a Resend API key on the Mail screen to send this email.";
      await recordNotification(enquiry.id, actor, detail);
      return { ok: false, detail };
    }

    const [template, brand] = await Promise.all([getMailTemplate(), templateBrand()]);
    const { subject, text, html } = renderEnquiryEmail(
      template,
      templateEnquiry(enquiry),
      brand,
      enquiryAdminLink(enquiry)
    );

    const result = await sendMail({
      to: config.to,
      cc: config.cc,
      replyTo: enquiry.email,
      subject,
      text,
      html,
    });

    await recordNotification(enquiry.id, actor, result.ok ? "" : result.detail);
    return result;
  } catch (error) {
    const detail = error instanceof Error ? error.message : "The notification could not be sent.";
    return { ok: false, detail };
  }
}
