import nodemailer from "nodemailer";

/** Tests use a pretend email server. */
const settings = () => {
  const {
    EMAIL_SERVER,
    GMAIL_ADDRESS: user,
    GMAIL_APP_PASSWORD: pass,
  } = process.env;
  if (EMAIL_SERVER) return EMAIL_SERVER;
  return user && pass ? { service: "gmail", auth: { user, pass } } : null;
};

/** Without email set up, nothing on the site offers a password reset. */
export const canEmail = () => settings() !== null;

// shortcut: Gmail sends about 500 emails a day, use an email service past that.
export async function sendEmail(to: string, subject: string, text: string) {
  try {
    await nodemailer.createTransport(settings()!).sendMail({
      from: { name: "Stacked", address: process.env.GMAIL_ADDRESS ?? "" },
      to,
      subject,
      text,
    });
  } catch (error) {
    // Only the kind of problem: the full error can hold the person's address.
    console.error("Email not sent:", (error as { code?: string }).code);
  }
}
