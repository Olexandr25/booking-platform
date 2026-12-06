export type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

export type SendEmailResult =
  | { ok: true; provider: "resend" | "log"; id?: string }
  | { ok: false; provider: "resend" | "log"; error: string };

/**
 * Send via Resend when RESEND_API_KEY is set; otherwise log to stdout.
 */
export async function sendEmail(
  input: SendEmailInput,
): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.EMAIL_FROM?.trim() || "Booking <onboarding@resend.dev>";

  if (!apiKey) {
    console.info(
      "[email:log]",
      JSON.stringify({
        from,
        to: input.to,
        subject: input.subject,
        text: input.text,
      }),
    );
    return { ok: true, provider: "log" };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html: input.html ?? `<pre>${escapeHtml(input.text)}</pre>`,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      return {
        ok: false,
        provider: "resend",
        error: `Resend ${response.status}: ${body.slice(0, 500)}`,
      };
    }

    const data = (await response.json()) as { id?: string };
    return { ok: true, provider: "resend", id: data.id };
  } catch (error) {
    return {
      ok: false,
      provider: "resend",
      error: (error as Error).message,
    };
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function renderOutboxEmail(type: string, payload: Record<string, unknown>): {
  subject: string;
  text: string;
} {
  switch (type) {
    case "booking.confirmed":
      return {
        subject: "Booking confirmed",
        text: [
          `Hi ${String(payload.contactName ?? "there")},`,
          "",
          "Your booking is confirmed.",
          `Starts: ${String(payload.startsAt ?? "")}`,
          `Ends: ${String(payload.endsAt ?? "")}`,
          payload.staffDisplayName
            ? `With: ${String(payload.staffDisplayName)}`
            : "",
          payload.companySlug ? `Company: ${String(payload.companySlug)}` : "",
          "",
          "— Booking Platform",
        ]
          .filter(Boolean)
          .join("\n"),
      };
    case "booking.reminder":
      return {
        subject: "Booking reminder",
        text: [
          `Reminder: you have a booking soon.`,
          `Starts: ${String(payload.startsAt ?? "")}`,
          payload.companySlug ? `Company: ${String(payload.companySlug)}` : "",
          "",
          "— Booking Platform",
        ]
          .filter(Boolean)
          .join("\n"),
      };
    case "invite.set_password":
      return {
        subject: "Set your password",
        text: [
          "You were invited to Booking Platform.",
          "",
          `Open this link to set your password:`,
          String(payload.setPasswordUrl ?? ""),
          "",
          "If you did not expect this, ignore the email.",
        ].join("\n"),
      };
    case "subscription.suspended":
      return {
        subject: "Subscription suspended",
        text: [
          "Your company subscription was suspended.",
          "New online bookings are blocked; existing appointments stay.",
          payload.reason ? `Reason: ${String(payload.reason)}` : "",
          "",
          "— Booking Platform",
        ]
          .filter(Boolean)
          .join("\n"),
      };
    default:
      return {
        subject: `Notification: ${type}`,
        text: JSON.stringify(payload, null, 2),
      };
  }
}
