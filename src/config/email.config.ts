import { Resend } from "resend";
import { env } from "./env.js";
import { logger } from "../shared/utils/logger.js";

const resend = new Resend(env.RESEND_API_KEY);

interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(options: EmailOptions): Promise<void> {
  try {
    const { data, error } = await resend.emails.send({
      from: env.EMAIL_FROM,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });

    if (error) {
      logger.error("Resend email error:", error);
      throw new Error(`Failed to send email: ${error.message}`);
    }

    logger.info(`Email sent successfully: ${data?.id}`);
  } catch (error) {
    logger.error("Email sending failed:", error);
    throw error;
  }
}