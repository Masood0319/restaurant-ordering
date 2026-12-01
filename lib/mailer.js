import nodemailer from "nodemailer";

let transporter = null;

export function isEmailConfigured() {
  return Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASSWORD);
}

function getTransporter() {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || "smtp.gmail.com",
    port: Number(process.env.EMAIL_PORT || 587),
    secure: process.env.EMAIL_SECURE === "true",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
  });
  return transporter;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function emailTemplate({ heading, intro, rows = [], ctaLabel, ctaUrl, footer }) {
  const rowsHtml = rows
    .map(
      (row) => `<tr>
        <td style="padding:8px 0;color:#6b6661;font-size:14px;">${escapeHtml(row.label)}</td>
        <td style="padding:8px 0;color:#242424;font-size:14px;font-weight:600;text-align:right;">${escapeHtml(
          row.value
        )}</td>
      </tr>`
    )
    .join("");

  return `<!doctype html>
  <html>
    <body style="margin:0;background:#FFF8EF;padding:32px 16px;font-family:Georgia,serif;">
      <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #F4DFC4;">
        <tr>
          <td style="background:#8B2635;padding:24px 32px;">
            <p style="margin:0;color:#FFF8EF;font-size:22px;letter-spacing:0.5px;">Saffron Table</p>
            <p style="margin:4px 0 0;color:#EACBA4;font-size:12px;font-family:Arial,sans-serif;text-transform:uppercase;letter-spacing:2px;">Modern Indian kitchen &amp; grill</p>
          </td>
        </tr>
        <tr>
          <td style="padding:32px;font-family:Arial,Helvetica,sans-serif;">
            <h1 style="margin:0 0 12px;color:#242424;font-family:Georgia,serif;font-size:24px;">${escapeHtml(
              heading
            )}</h1>
            <p style="margin:0 0 20px;color:#5A5752;font-size:15px;line-height:1.6;">${escapeHtml(
              intro
            )}</p>
            ${
              rowsHtml
                ? `<table role="presentation" width="100%" style="border-top:1px solid #F4DFC4;border-bottom:1px solid #F4DFC4;margin-bottom:24px;">${rowsHtml}</table>`
                : ""
            }
            ${
              ctaLabel && ctaUrl
                ? `<p style="margin:0 0 8px;"><a href="${escapeHtml(
                    ctaUrl
                  )}" style="display:inline-block;background:#8B2635;color:#FFF8EF;text-decoration:none;padding:12px 22px;border-radius:10px;font-size:14px;font-weight:600;">${escapeHtml(
                    ctaLabel
                  )}</a></p>`
                : ""
            }
            <p style="margin:24px 0 0;color:#8b8783;font-size:12px;line-height:1.6;">${escapeHtml(
              footer || "You are receiving this email because of activity on your Saffron Table account."
            )}</p>
          </td>
        </tr>
      </table>
    </body>
  </html>`;
}

export async function sendEmail({ to, subject, html, text, replyTo }) {
  if (!isEmailConfigured()) {
    return { sent: false, reason: "not-configured" };
  }
  if (!to) {
    return { sent: false, reason: "no-recipient" };
  }

  try {
    await getTransporter().sendMail({
      from: process.env.EMAIL_FROM || "Saffron Table <no-reply@saffrontable.test>",
      to,
      replyTo,
      subject,
      html,
      text,
    });
    return { sent: true };
  } catch (error) {
    console.error("[email] delivery failed:", error.message);
    return { sent: false, reason: "delivery-failed" };
  }
}
