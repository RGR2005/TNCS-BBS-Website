/**
 * The enquiry form's vocabulary, shared by the public form and the API routes
 * so the scopes a visitor can pick are exactly the ones the server accepts.
 * Free of server imports: the form component runs in the browser.
 */

export type EnquiryDraft = {
  name: string;
  company: string;
  email: string;
  phone: string;
  scope: string;
  tonnage: string;
  location: string;
  neededBy: string;
  message: string;
};

export const EMPTY_ENQUIRY: EnquiryDraft = {
  name: "",
  company: "",
  email: "",
  phone: "",
  scope: "",
  tonnage: "",
  location: "",
  neededBy: "",
  message: "",
};

export const ENQUIRY_SCOPES = [
  "Rebar shop drawings",
  "Bar bending schedule / bar information",
  "Revisions to an issued set",
  "Review a drawing sample",
  "Something else",
];

/** Labels the site and the older API have published over time; still accepted. */
const LEGACY_SCOPES = [
  "Rebar shop drawings",
  "Rebar take-off / estimation",
  "BIM coordination & clash detection",
  "Structural steel detailing",
  "Full package — drawings, BBS, take-off",
  "Not sure yet",
];

export const ACCEPTED_SCOPES = [...ENQUIRY_SCOPES, ...LEGACY_SCOPES];

export const ENQUIRY_TONNAGES = ["Under 50 tons", "50–200 tons", "200–500 tons", "Over 500 tons"];

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type EnquiryFieldErrors = Partial<Record<keyof EnquiryDraft, string>>;

export function checkEnquiry(draft: EnquiryDraft): EnquiryFieldErrors {
  const errors: EnquiryFieldErrors = {};

  if (draft.name.trim().length < 2) errors.name = "Please give a name we can reply to.";
  else if (draft.name.length > 120) errors.name = "Keep the name under 120 characters.";

  if (!draft.email.trim()) errors.email = "We need an email address to reply to.";
  else if (!EMAIL_PATTERN.test(draft.email.trim()))
    errors.email = "That email does not look complete.";

  if (!draft.phone.trim()) errors.phone = "Add a number so the detailing desk can reach you.";
  else if (draft.phone.replace(/\D/g, "").length < 8)
    errors.phone = "A number with at least 8 digits, please.";

  if (!draft.scope) errors.scope = "Pick the closest scope.";
  else if (!ACCEPTED_SCOPES.includes(draft.scope)) errors.scope = "Choose one of the listed scopes.";

  if (draft.company.length > 120) errors.company = "Keep the company name under 120 characters.";
  if (draft.location.length > 160) errors.location = "Keep the location under 160 characters.";
  if (draft.neededBy.length > 40) errors.neededBy = "Use a short date, such as 2027-03-01.";
  if (draft.message.length > 4000) errors.message = "Please keep notes under 4000 characters.";

  return errors;
}

/** Trim every value and fill the keys an older client may have left out. */
export function normalizeEnquiry(input: Partial<EnquiryDraft>): EnquiryDraft {
  const pick = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  return {
    name: pick(input.name).slice(0, 200),
    company: pick(input.company),
    email: pick(input.email).toLowerCase(),
    phone: pick(input.phone),
    scope: pick(input.scope),
    tonnage: pick(input.tonnage),
    location: pick(input.location),
    neededBy: pick(input.neededBy),
    message: pick(input.message),
  };
}
