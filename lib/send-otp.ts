type Channel = "email" | "sms";

function logDev(channel: Channel, to: string, code: string) {
  console.info(`[OTP] ${channel} → ${to}: ${code}`);
}

async function sendEmailOtp(to: string, code: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM?.trim() || "Vibac Arts <onboarding@resend.dev>";

  if (!apiKey) {
    logDev("email", to, code);
    return false;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Your Vibac Arts verification code",
      html: `<p>Your verification code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:0.2em">${code}</p><p>It expires in 10 minutes.</p>`
    })
  });

  if (!res.ok) {
    const t = await res.text();
    console.error("[RESEND]", res.status, t);
    logDev("email", to, code);
    return false;
  }
  return true;
}

async function sendSmsOtp(to: string, code: string): Promise<boolean> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_PHONE_NUMBER?.trim();

  if (!sid || !token || !from) {
    logDev("sms", to, code);
    return false;
  }

  const body = new URLSearchParams();
  body.set("To", to);
  body.set("From", from);
  body.set("Body", `Your Vibac Arts code is ${code}. Valid for 10 minutes.`);

  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: body.toString()
  });

  if (!res.ok) {
    const t = await res.text();
    console.error("[TWILIO]", res.status, t);
    logDev("sms", to, code);
    return false;
  }
  return true;
}

export async function deliverOtp(channel: Channel, to: string, code: string): Promise<void> {
  if (channel === "email") {
    await sendEmailOtp(to, code);
    return;
  }
  await sendSmsOtp(to, code);
}
