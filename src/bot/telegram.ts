import axios from 'axios';
import { config } from '../config';

const BASE_URL = `https://api.telegram.org/bot${config.botToken}`;

export async function sendMessage(
  chatId: number,
  text: string,
  extra?: Record<string, unknown>
): Promise<void> {
  await axios.post(`${BASE_URL}/sendMessage`, {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    ...extra,
  });
}

export async function sendPhoto(
  chatId: number,
  fileId: string,
  caption?: string,
  extra?: Record<string, unknown>
): Promise<void> {
  await axios.post(`${BASE_URL}/sendPhoto`, {
    chat_id: chatId,
    photo: fileId,
    caption,
    ...extra,
  });
}

export async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string
): Promise<void> {
  await axios.post(`${BASE_URL}/answerCallbackQuery`, {
    callback_query_id: callbackQueryId,
    text,
  });
}

export async function editMessageReplyMarkup(
  chatId: number,
  messageId: number
): Promise<void> {
  await axios.post(`${BASE_URL}/editMessageReplyMarkup`, {
    chat_id: chatId,
    message_id: messageId,
    reply_markup: { inline_keyboard: [] },
  });
}

export function requestContactKeyboard() {
  return {
    keyboard: [
      [{ text: '📱 Telefon raqamni yuborish', request_contact: true }],
    ],
    resize_keyboard: true,
    one_time_keyboard: true,
  };
}

export function approveRejectKeyboard(paymentId: string) {
  return {
    inline_keyboard: [
      [
        { text: '✅ Tasdiqlash', callback_data: `approve:${paymentId}` },
        { text: '❌ Rad etish', callback_data: `reject:${paymentId}` },
      ],
    ],
  };
}
