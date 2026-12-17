import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { emailOTP, twoFactor } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import { MongoClient } from "mongodb";
import nodemailer from "nodemailer";

// Lazy client: constructing MongoClient does not connect, so `next build`
// succeeds without a live database. Connection happens on first auth request.
const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/tigerai";
declare global { var _tigerMongo: MongoClient | undefined; }
if (!global._tigerMongo) global._tigerMongo = new MongoClient(mongoUri);
export const db = global._tigerMongo.db(process.env.MONGODB_DB_NAME || "tigerai");

const googleId = process.env.GOOGLE_CLIENT_ID;
const googleSecret = process.env.GOOGLE_CLIENT_SECRET;

async function sendOtpEmail(email: string, otp: string) {
  const subject = `Tiger AI কোড: ${otp}`;
  const html = `<div style="font-family:sans-serif;padding:24px">
    <h2>🐯 Tiger AI</h2>
    <p>তোমার যাচাই কোড হলো:</p>
    <p style="font-size:32px;font-weight:800;letter-spacing:6px;color:#ea580c">${otp}</p>
    <p>কোডটায় চাপ দিয়ে ধরে রাখলেই কপি হবে। কোডটা ৫ মিনিটের মধ্যে বসাও। তুমি না চাইলে এই ইমেইল উপেক্ষা করো।</p>
    <p>Developer: Md Ifti Araf Prince 🇧🇩</p></div>`;
  const from = process.env.EMAIL_FROM || "Tiger AI <onboarding@resend.dev>";

  if (process.env.BREVO_API_KEY) {
    const senderEmail = (from.match(/<(.+)>/) || [])[1] || from;
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-key": process.env.BREVO_API_KEY },
      body: JSON.stringify({
        sender: { name: "Tiger AI", email: senderEmail },
        to: [{ email }],
        subject,
        htmlContent: html,
      }),
    });
    if (!res.ok) throw new Error(`Brevo email failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
    return;
  }
  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({ from, to: [email], subject, html }),
    });
    if (!res.ok) throw new Error(`Resend email failed (${res.status})`);
    return;
  }
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT || 465),
      secure: true,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || `Tiger AI <${process.env.SMTP_USER}>`,
      to: email,
      subject,
      html,
    });
    return;
  }
  throw new Error("Email service not configured (BREVO_API_KEY, RESEND_API_KEY or SMTP_USER/SMTP_PASS)");
}

export const auth = betterAuth({
  database: mongodbAdapter(db),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  trustedOrigins: [
    "http://localhost:3000",
    ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []),
  ],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    requireEmailVerification: true,
  },
  emailVerification: {
    autoSignInAfterVerification: true,
  },
  ...(googleId && googleSecret
    ? { socialProviders: { google: { clientId: googleId, clientSecret: googleSecret } } }
    : {}),
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      sendVerificationOnSignUp: true,
      overrideDefaultEmailVerification: true,
      storeOTP: "hashed",
      async sendVerificationOTP({ email, otp }) {
        await sendOtpEmail(email, otp);
      },
    }),
    twoFactor({ issuer: "Tiger AI" }),
    passkey({ rpName: "Tiger AI" }),
  ],
});
export type Auth = typeof auth;
