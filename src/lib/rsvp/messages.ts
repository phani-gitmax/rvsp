import { eventConfig } from "@/config/event";

const { contact, nameInText, date } = eventConfig;

export function guestPhrase(count: number): string {
  return count === 1 ? "1 guest" : `${count} guests`;
}

export function emailSentMessage(email: string): string {
  return `A confirmation email is on its way to ${email}. If you don’t see it, please check your spam folder.`;
}

export function successMessage(firstName: string, guestCount: number): string {
  const greeting = firstName ? `Thank you, ${firstName}!` : "Thank you!";
  return `${greeting} Your RSVP for ${nameInText} is confirmed for ${guestPhrase(guestCount)}, including you. We look forward to welcoming you on ${date.dayMonth}.`;
}

export const MESSAGES = {
  duplicate: `If you have already submitted an RSVP, please contact ${contact.name} on ${contact.phoneDisplay} to make changes.`,
  validation: "Please check the highlighted fields and try again.",
  rateLimited:
    "We’ve received several submissions from your connection in a short time. Please wait a few minutes and try again.",
  capacity: `We’re sorry, but we are no longer able to accept new RSVPs for this event. Please contact ${contact.name} on ${contact.phoneDisplay}.`,
  unavailable: `We couldn’t save your RSVP just now. Please try again in a moment, or contact ${contact.name} on ${contact.phoneDisplay}.`,
  badRequest: "Something went wrong with your submission. Please refresh the page and try again.",
  network:
    "We couldn’t reach our server. Please check your internet connection and try again. Your details are still in the form.",
} as const;
