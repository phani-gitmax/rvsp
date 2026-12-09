import { eventConfig, getDirectionsUrl, getTimeDisplay, getVenueLines } from "@/config/event";
import { guestPhrase } from "@/lib/rsvp/messages";

/** Content of the RSVP confirmation email. Pure: no network access. */

export interface ConfirmationDetails {
  firstName: string;
  guestCount: number;
}

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const NAVY = "#1a394e";
const NAVY_SOFT = "#3e5666";
const ORANGE = "#f46c24";
const ORANGE_TEXT = "#b84a12";
const CREAM = "#fff5e6";

export function buildConfirmationEmail(
  { firstName, guestCount }: ConfirmationDetails,
  siteUrl: string,
): EmailContent {
  const { name, nameInText, date, contact, organisation, website, anniversaryMessage, tagline } =
    eventConfig;
  const venue = getVenueLines().join(", ");
  const time = getTimeDisplay();
  const directions = getDirectionsUrl();
  const greeting = firstName ? `Dear ${firstName},` : "Hello,";
  const party = `${guestPhrase(guestCount)}, including you`;
  const base = siteUrl.replace(/\/$/, "");
  const logoUrl = organisation.logo.src ? `${base}${organisation.logo.src}` : null;

  const subject = `You’re confirmed: ${nameInText} · ${date.dayMonth}`;

  const text = [
    greeting,
    "",
    `Thank you for confirming your attendance at ${name}. Your RSVP is confirmed for ${party}.`,
    "",
    `Date:  ${date.display}`,
    `Time:  ${time}`,
    `Venue: ${venue}`,
    `Directions: ${directions}`,
    "",
    anniversaryMessage,
    "",
    `Need to make a change? Contact ${contact.name} on ${contact.phoneDisplay} (call or WhatsApp).`,
    "",
    `We look forward to welcoming you on ${date.dayMonth}.`,
    "",
    `${organisation.shortName} · ${organisation.fullName}`,
    website.url,
    "",
    `You are receiving this email because you submitted an RSVP at ${base}.`,
  ].join("\n");

  const row = (label: string, value: string) => `
        <tr>
          <td style="padding:6px 0;width:72px;vertical-align:top;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${ORANGE_TEXT};font-weight:600;">${escapeHtml(label)}</td>
          <td style="padding:6px 0;font-size:16px;color:${NAVY};font-weight:600;">${escapeHtml(value)}</td>
        </tr>`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${CREAM};font-family:Montserrat,'Segoe UI',Arial,sans-serif;color:${NAVY};">
  <div style="display:none;max-height:0;overflow:hidden;">Your RSVP for ${escapeHtml(nameInText)} is confirmed for ${escapeHtml(party)}.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM};padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;border-top:4px solid ${ORANGE};">
        <tr><td style="padding:28px 28px 8px;">
          ${logoUrl ? `<img src="${escapeHtml(logoUrl)}" width="220" alt="${escapeHtml(organisation.logo.alt)}" style="display:block;width:220px;max-width:100%;height:auto;border:0;">` : `<p style="margin:0;font-size:22px;letter-spacing:6px;font-weight:700;">${escapeHtml(organisation.shortName.toUpperCase())}</p>`}
        </td></tr>
        <tr><td style="padding:16px 28px 0;">
          <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:18px;color:${NAVY};">${escapeHtml(tagline)}</p>
          <div style="width:64px;height:3px;background:${ORANGE};margin:12px 0 20px;"></div>
          <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-weight:500;font-size:30px;line-height:1.15;color:${NAVY};">Your RSVP is confirmed</h1>
          <p style="margin:20px 0 0;font-size:16px;line-height:1.6;">${escapeHtml(greeting)}</p>
          <p style="margin:12px 0 0;font-size:16px;line-height:1.6;">Thank you for confirming your attendance at <strong>${escapeHtml(name)}</strong>. Your RSVP is confirmed for <strong>${escapeHtml(party)}</strong>.</p>
        </td></tr>
        <tr><td style="padding:20px 28px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-left:3px solid ${ORANGE};padding-left:16px;">
            ${row("Date", date.display)}
            ${row("Time", time)}
            ${row("Venue", venue)}
          </table>
          <p style="margin:16px 0 0;"><a href="${escapeHtml(directions)}" style="display:inline-block;background:#c2501a;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:999px;">Get directions</a></p>
        </td></tr>
        <tr><td style="padding:24px 28px 0;">
          <p style="margin:0;font-size:16px;line-height:1.6;color:${NAVY_SOFT};">${escapeHtml(anniversaryMessage)}</p>
          <p style="margin:16px 0 0;font-size:15px;line-height:1.6;color:${NAVY_SOFT};">Need to make a change? Contact ${escapeHtml(contact.name)} on <a href="${escapeHtml(contact.phoneHref)}" style="color:${ORANGE_TEXT};font-weight:600;">${escapeHtml(contact.phoneDisplay)}</a> or <a href="${escapeHtml(contact.whatsappHref)}" style="color:${ORANGE_TEXT};font-weight:600;">WhatsApp</a>.</p>
          <p style="margin:16px 0 0;font-size:16px;line-height:1.6;">We look forward to welcoming you on ${escapeHtml(date.dayMonth)}.</p>
        </td></tr>
        <tr><td style="padding:28px;">
          <div style="height:1px;background:#eadfcd;margin-bottom:16px;"></div>
          <p style="margin:0;font-size:12px;line-height:1.6;color:${NAVY_SOFT};">${escapeHtml(organisation.fullName)} · <a href="${escapeHtml(website.url)}" style="color:${NAVY_SOFT};">${escapeHtml(website.display)}</a></p>
          <p style="margin:6px 0 0;font-size:12px;line-height:1.6;color:${NAVY_SOFT};">You are receiving this email because you submitted an RSVP at ${escapeHtml(base)}.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject, html, text };
}
