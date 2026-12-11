import nodemailer from 'nodemailer'

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb',
    },
  },
}

// ============================================================================
// VALIDATION / SANITIZATION
// ============================================================================
const ALLOWED_TOPICS = ['General', 'Sales & Support', 'Investor Relations', 'Partnership', 'Press & Media', 'Careers']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_NAME_LENGTH = 120
const MAX_COMPANY_LENGTH = 200
const MAX_MESSAGE_LENGTH = 5000

// Strip CR/LF before a value is used in an email header (Subject, From) so a
// submitted name can't inject extra headers or recipients.
function sanitizeForHeader(value) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').slice(0, 200)
}

// Every field gets interpolated into an HTML email — escape before use so a
// submitted name/company/message can't inject markup or break out of its tag.
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// Only a data: URI is accepted for the attachment — never a filesystem path
// or remote URL, which nodemailer's `path` option would otherwise fetch.
const ATTACHMENT_DATA_URI_RE = /^data:([^;,]+);base64,([A-Za-z0-9+/=]+)$/
const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024
const ALLOWED_ATTACHMENT_TYPES = new Set([
  'application/pdf', 'image/png', 'image/jpeg', 'image/gif', 'image/webp',
  'text/plain', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
])

function parseAttachment(attachmentData, attachmentName) {
  if (!attachmentData || !attachmentName) return { attachment: null, error: null }

  const match = ATTACHMENT_DATA_URI_RE.exec(attachmentData)
  if (!match) return { attachment: null, error: 'Attachment must be a valid file upload.' }

  const [, mimeType, base64] = match
  if (!ALLOWED_ATTACHMENT_TYPES.has(mimeType)) return { attachment: null, error: 'Attachment file type is not supported.' }

  const content = Buffer.from(base64, 'base64')
  if (content.length > MAX_ATTACHMENT_BYTES) return { attachment: null, error: 'Attachment must be under 8MB.' }

  return {
    attachment: {
      filename: String(attachmentName).slice(0, 200),
      content,
      contentType: mimeType,
    },
    error: null,
  }
}

// ============================================================================
// RATE LIMITING (in-memory; suitable for single-instance Node.js on Hostinger)
// ============================================================================
const rateLimitStore = new Map()
const RATE_LIMIT_PRUNE_INTERVAL_MS = 10 * 60 * 1000
let lastPruneAt = Date.now()

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for']
  if (forwarded) return forwarded.split(',')[0].trim()
  return req.socket?.remoteAddress || 'unknown'
}

function checkRateLimit(clientId) {
  const now = Date.now()
  if (now - lastPruneAt >= RATE_LIMIT_PRUNE_INTERVAL_MS) {
    lastPruneAt = now
    for (const [key, limit] of rateLimitStore) {
      if (now > limit.resetAt) rateLimitStore.delete(key)
    }
  }

  const limit = rateLimitStore.get(clientId)
  if (!limit || now > limit.resetAt) {
    rateLimitStore.set(clientId, { count: 1, resetAt: now + 3600000 })
    return { allowed: true }
  }
  if (limit.count >= 5) {
    return { allowed: false, retryAfter: Math.ceil((limit.resetAt - now) / 1000) }
  }
  limit.count++
  return { allowed: true }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const clientId = getClientIp(req)
  const rateCheck = checkRateLimit(clientId)
  if (!rateCheck.allowed) {
    return res.status(429).json({ error: `Too many submissions. Please try again in ${rateCheck.retryAfter} seconds.` })
  }

  const { name, email, company, topic, message, attachmentData, attachmentName } = req.body

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email and message are required.' })
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' })
  }
  if (name.length > MAX_NAME_LENGTH || (company && company.length > MAX_COMPANY_LENGTH) || message.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({ error: 'One or more fields exceed the maximum allowed length.' })
  }
  const safeTopic = ALLOWED_TOPICS.includes(topic) ? topic : 'General'

  const { attachment, error: attachmentError } = parseAttachment(attachmentData, attachmentName)
  if (attachmentError) {
    return res.status(400).json({ error: attachmentError })
  }

  const headerSafeName = sanitizeForHeader(name)
  const safeName = escapeHtml(name)
  const safeEmail = escapeHtml(email)
  const safeCompany = escapeHtml(company || '—')
  const safeTopicHtml = escapeHtml(safeTopic)
  const safeMessage = escapeHtml(message)

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true, // use SSL
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
    // Never let an attachment's `path`/`href` pull from disk or the network —
    // attachments here are always passed as an in-memory `content` buffer.
    disableFileAccess: true,
    disableUrlAccess: true,
  })

  // ── 1. Notification email → contact@thinkmindlabs.com ──
  const notificationMail = {
    from: `"ThinkMindLabs Contact" <${process.env.GMAIL_USER}>`,
    to: 'contact@thinkmindlabs.com',
    cc: 'sam@thinkmindlabs.com',
    replyTo: email,
    subject: `[Contact Form] ${sanitizeForHeader(safeTopic)} — ${headerSafeName}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;background:#0a0a0a;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
          <tr><td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background:#111111;border-radius:16px;border:1px solid rgba(255,255,255,0.08);overflow:hidden;">

              <!-- Header -->
              <tr>
                <td style="background:#ff6200;padding:28px 36px;">
                  <table cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="background:rgba(0,0,0,0.2);border-radius:8px;width:36px;height:36px;text-align:center;vertical-align:middle;">
                        <span style="color:#fff;font-size:18px;font-weight:bold;line-height:36px;">T</span>
                      </td>
                      <td style="padding-left:12px;">
                        <span style="color:#fff;font-size:18px;font-weight:700;letter-spacing:-0.02em;">ThinkMindLabs</span>
                      </td>
                    </tr>
                  </table>
                  <p style="color:rgba(255,255,255,0.85);margin:16px 0 0;font-size:14px;letter-spacing:0.04em;text-transform:uppercase;">
                    New Contact Form Submission
                  </p>
                </td>
              </tr>

              <!-- Body -->
              <tr>
                <td style="padding:36px;">

                  <!-- Topic badge -->
                  <div style="display:inline-block;background:rgba(255,98,0,0.12);border:1px solid rgba(255,98,0,0.3);border-radius:999px;padding:5px 14px;margin-bottom:28px;">
                    <span style="color:#ff6200;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">${safeTopicHtml}</span>
                  </div>

                  <!-- Fields -->
                  <table width="100%" cellpadding="0" cellspacing="0">
                    ${[
        ['Name', safeName],
        ['Email', safeEmail],
        ['Company', safeCompany],
        ['Topic', safeTopicHtml],
      ].map(([label, value]) => `
                    <tr>
                      <td style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                        <p style="margin:0 0 4px;font-size:11px;color:rgba(255,255,255,0.35);text-transform:uppercase;letter-spacing:0.08em;">${label}</p>
                        <p style="margin:0;font-size:15px;color:#ffffff;">${value}</p>
                      </td>
                    </tr>`).join('')}
                    <tr>
                      <td style="padding:20px 0 0;">
                        <p style="margin:0 0 8px;font-size:11px;color:rgba(255,255,255,0.35);text-transform:uppercase;letter-spacing:0.08em;">Message</p>
                        <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:20px;">
                          <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.85);line-height:1.7;white-space:pre-wrap;">${safeMessage}</p>
                        </div>
                      </td>
                    </tr>
                  </table>

                  <!-- Reply CTA -->
                  <div style="margin-top:32px;padding-top:24px;border-top:1px solid rgba(255,255,255,0.06);">
                    <a href="mailto:${safeEmail}" style="display:inline-block;background:#ff6200;color:#fff;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:14px;font-weight:600;">
                      Reply to ${safeName} →
                    </a>
                  </div>

                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding:20px 36px 28px;border-top:1px solid rgba(255,255,255,0.06);">
                  <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.25);font-family:monospace;">
                    thinkmindlabs.com · Gurugram, India · ${new Date().toUTCString()}
                  </p>
                </td>
              </tr>

            </table>
          </td></tr>
        </table>
      </body>
      </html>
    `,
    attachments: attachment ? [attachment] : [],
  }

  // ── 2. Thank-you auto-reply → sender's email ──
  const thankYouMail = {
    from: `"ThinkMindLabs" <${process.env.GMAIL_USER}>`,
    to: email,
    subject: `Thanks for reaching out, ${headerSafeName.split(' ')[0]}! — ThinkMindLabs`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;background:#0a0a0a;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
          <tr><td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background:#111111;border-radius:16px;border:1px solid rgba(255,255,255,0.08);overflow:hidden;">

              <!-- Header -->
              <tr>
                <td style="background:#ff6200;padding:32px 36px;text-align:center;">
                  <table cellpadding="0" cellspacing="0" style="margin:0 auto 16px;">
                    <tr>
                      <td style="background:rgba(0,0,0,0.2);border-radius:10px;width:44px;height:44px;text-align:center;vertical-align:middle;">
                        <span style="color:#fff;font-size:22px;font-weight:bold;line-height:44px;">T</span>
                      </td>
                      <td style="padding-left:12px;">
                        <span style="color:#fff;font-size:20px;font-weight:700;letter-spacing:-0.02em;">ThinkMindLabs</span>
                      </td>
                    </tr>
                  </table>
                  <h1 style="margin:0;color:#fff;font-size:28px;font-weight:700;letter-spacing:-0.02em;line-height:1.2;">
                    We got your message!
                  </h1>
                </td>
              </tr>

              <!-- Body -->
              <tr>
                <td style="padding:40px 36px;">
                  <p style="margin:0 0 20px;font-size:16px;color:rgba(255,255,255,0.8);line-height:1.7;">
                    Hi ${safeName.split(' ')[0]},
                  </p>
                  <p style="margin:0 0 20px;font-size:16px;color:rgba(255,255,255,0.8);line-height:1.7;">
                    Thanks for reaching out — we've received your message and someone from the ThinkMindLabs team will get back to you within <strong style="color:#fff;">24 hours</strong>.
                  </p>

                  <!-- Message recap -->
                  <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-left:3px solid #ff6200;border-radius:12px;padding:20px 24px;margin:28px 0;">
                    <p style="margin:0 0 6px;font-size:11px;color:rgba(255,255,255,0.35);text-transform:uppercase;letter-spacing:0.08em;">Your message</p>
                    <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.65);line-height:1.65;white-space:pre-wrap;">${safeMessage.substring(0, 300)}${message.length > 300 ? '…' : ''}</p>
                  </div>

                  <p style="margin:0 0 32px;font-size:15px;color:rgba(255,255,255,0.6);line-height:1.7;">
                    In the meantime, feel free to explore our platform or read our engineering notes.
                  </p>

                  <!-- CTAs -->
                  <table cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding-right:12px; padding-bottom:12px;">
                        <a href="https://thinkmindlabs.com/products" style="display:inline-block;background:#ff6200;color:#fff;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:14px;font-weight:600;">
                          Explore Platform →
                        </a>
                      </td>
                      <td style="padding-bottom:12px;">
                        <a href="https://thinkmindlabs.com/notes" style="display:inline-block;background:rgba(255,255,255,0.06);color:#fff;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:14px;font-weight:600;border:1px solid rgba(255,255,255,0.12);">
                          Read our Notes
                        </a>
                      </td>
                    </tr>
                    <tr>
                      <td colspan="2">
                        <a href="https://www.thinkmindlabs.com/consult/#problem" style="display:inline-block;background:rgba(255,255,255,0.06);color:#fff;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:14px;font-weight:600;border:1px solid rgba(255,255,255,0.12);">
                          State your problem statement →
                        </a>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding:24px 36px;border-top:1px solid rgba(255,255,255,0.06);">
                  <p style="margin:0 0 6px;font-size:13px;color:rgba(255,255,255,0.4);line-height:1.6;">
                    ThinkMindLabs · Cyber City, Gurugram, Haryana 122002, India
                  </p>
                  <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.2);font-family:monospace;">
                    This is an automated confirmation. Please don't reply to this email —
                    <a href="mailto:contact@thinkmindlabs.com" style="color:#ff6200;text-decoration:none;">contact@thinkmindlabs.com</a>
                    for direct contact.
                  </p>
                </td>
              </tr>

            </table>
          </td></tr>
        </table>
      </body>
      </html>
    `,
  }

  try {
    // Send both emails in parallel
    await Promise.all([
      transporter.sendMail(notificationMail),
      transporter.sendMail(thankYouMail),
    ])

    return res.status(200).json({ success: true })

  } catch (err) {
    console.error('Email send error:', err)
    return res.status(500).json({ error: 'Failed to send email. Please try again.' })
  }
}
