import dotenv from 'dotenv';
dotenv.config();

const required = (key: string): string => {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required env variable: ${key}`);
  return value;
};

export const config = {
  botToken: required('BOT_TOKEN'),
  adminTelegramId: Number(required('ADMIN_TELEGRAM_ID')),
  mongoUri: required('MONGO_URI'),
  webhookUrl: required('WEBHOOK_URL'),
  port: Number(process.env.PORT || 3000),
  doctorLink: process.env.DOCTOR_LINK || 'https://t.me/doktor_username',
};
