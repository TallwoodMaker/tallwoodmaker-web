"use server";

import { Resend } from "resend";
import { BRAND_INQUIRY_EMAIL } from "@/config/brands";
import { FROM } from "@/lib/email/leadEmails";

// Same loose check as src/lib/leads.ts: the inbox is the real test.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(value: FormDataEntryValue | null, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

export type BrandInquiryState = {
  status: "idle" | "sent" | "missing" | "invalid" | "error";
};

/**
 * Contact form on /for-brands: name, company, email and message, emailed
 * to Tom through Resend with the sender as reply-to. Nothing is stored in
 * the database. "website" is the hidden honeypot input ("company" is a
 * real field here): real visitors never see it, bots fill every field.
 */
export async function sendBrandInquiry(
  _prevState: BrandInquiryState,
  formData: FormData
): Promise<BrandInquiryState> {
  if (String(formData.get("website") ?? "") !== "") {
    return { status: "sent" }; // pretend it worked so bots don't retry
  }

  const name = text(formData.get("name"), 120);
  const company = text(formData.get("company"), 160);
  const email = text(formData.get("email"), 254).toLowerCase();
  const message = text(formData.get("message"), 5000);

  if (!name || !email || !message) return { status: "missing" };
  if (!EMAIL_RE.test(email)) return { status: "invalid" };

  const lines = [
    `Name: ${name}`,
    `Company: ${company || "—"}`,
    `Email: ${email}`,
    "",
    message,
    "",
    "—",
    "Sent from the form on tallwoodmaker.com/for-brands",
  ];

  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: FROM,
    to: BRAND_INQUIRY_EMAIL,
    replyTo: email,
    // Header-safe: no line breaks from user input.
    subject: `Brand inquiry: ${(company || name).replace(/[\r\n]+/g, " ")}`,
    text: lines.join("\n"),
    tags: [{ name: "type", value: "brand-inquiry" }],
  });

  if (error) {
    console.error("Resend send failed (brand inquiry):", error);
    return { status: "error" };
  }
  return { status: "sent" };
}
