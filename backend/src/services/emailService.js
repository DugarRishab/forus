import nodemailer from 'nodemailer';

// Create transporter
let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  
  // Check if email is configured
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.warn('⚠️  Email not configured. Emails will be logged to console.');
    return null;
  }
  
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
  
  return transporter;
};

// Send email
export const sendEmail = async ({ to, subject, html, text }) => {
  const transport = getTransporter();
  
  if (!transport) {
    // Log email in development
    console.log('\n📧 Email would be sent:');
    console.log('To:', to);
    console.log('Subject:', subject);
    console.log('---\n');
    return { messageId: 'dev-mode' };
  }
  
  try {
    const result = await transport.sendMail({
      from: process.env.EMAIL_FROM || '"ForUs" <noreply@forus.app>',
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, '')
    });
    
    console.log('📧 Email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Email send failed:', error);
    throw error;
  }
};

// Send notification email
export const sendNotificationEmail = async (user, title, body) => {
  if (!user.settings?.emailNotifications) {
    return null;
  }
  
  return sendEmail({
    to: user.email,
    subject: `${title} - ForUs`,
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <h2 style="color: #d64080;">${title}</h2>
        <p style="color: #555; font-size: 16px; line-height: 1.6;">${body}</p>
        <p style="margin-top: 30px;">
          <a href="${process.env.FRONTEND_URL}" 
             style="color: #d64080; text-decoration: none;">
            Open ForUs →
          </a>
        </p>
      </div>
    `
  });
};
