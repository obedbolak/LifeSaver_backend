import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

export interface EmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

export const sendEmail = async (options: EmailOptions): Promise<void> => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'LifeSaver <noreply@lifesaver.com>',
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
    console.log(`✅ Email sent to ${options.to}`);
  } catch (error) {
    console.error('❌ Error sending email:', error);
    throw error;
  }
};

export const sendWelcomeEmail = async (email: string, name: string): Promise<void> => {
  await sendEmail({
    to: email,
    subject: 'Welcome to LifeSaver!',
    html: `
      <h1>Welcome to LifeSaver, ${name}!</h1>
      <p>Thank you for joining our blood donation community.</p>
      <p>Together, we save lives.</p>
    `,
  });
};

export const sendBloodRequestNotification = async (
  email: string,
  requestDetails: any
): Promise<void> => {
  await sendEmail({
    to: email,
    subject: 'Urgent: Blood Donation Needed',
    html: `
      <h1>Blood Donation Request</h1>
      <p>A patient needs ${requestDetails.bloodType} blood.</p>
      <p>Location: ${requestDetails.hospital.name}, ${requestDetails.hospital.city}</p>
      <p>Urgency: ${requestDetails.urgency.toUpperCase()}</p>
      <p>Open the LifeSaver app to respond.</p>
    `,
  });
};
