import { Request, Response } from "express";
import { User } from "../models/User";
import { Payment } from "../models/Payment";
import { config } from "../config";
import {
  sendMessage,
  sendPhoto,
  answerCallbackQuery,
  editMessageReplyMarkup,
  requestContactKeyboard,
  approveRejectKeyboard,
} from "./telegram";

// ─── Types ────────────────────────────────────────────────────────────────────

interface TelegramUser {
  id: number;
  first_name: string;
  username?: string;
}

interface TelegramContact {
  phone_number: string;
  user_id?: number;
}

interface PhotoSize {
  file_id: string;
  width: number;
  height: number;
}

interface TelegramMessage {
  message_id: number;
  from: TelegramUser;
  chat: { id: number };
  text?: string;
  contact?: TelegramContact;
  photo?: PhotoSize[];
}

interface CallbackQuery {
  id: string;
  from: TelegramUser;
  message: TelegramMessage;
  data: string;
}

interface Update {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: CallbackQuery;
}

// ─── Handlers ────────────────────────────────────────────────────────────────

async function handleStart(msg: TelegramMessage): Promise<void> {
  const telegramId = msg.from.id;

  let user = await User.findOne({ telegramId });
  if (!user) {
    user = await User.create({ telegramId, status: "WAITING_PHONE" });
  } else {
    user.status = "WAITING_PHONE";
    await user.save();
  }

  await sendMessage(
    msg.chat.id,
    "👋 Assalomu alaykum! To'lovni tasdiqlash uchun telefon raqamingizni yuboring.",
    { reply_markup: requestContactKeyboard() },
  );
}

async function handleContact(msg: TelegramMessage): Promise<void> {
  const telegramId = msg.from.id;
  const contact = msg.contact!;

  // Security: make sure it's the user's own contact
  if (contact.user_id && contact.user_id !== telegramId) {
    await sendMessage(
      msg.chat.id,
      "❗ Iltimos, o'z telefon raqamingizni yuboring.",
    );
    return;
  }

  const user = await User.findOne({ telegramId });
  if (!user) return;

  user.phone = contact.phone_number;
  user.status = "WAITING_CHECK";
  await user.save();

  await sendMessage(
    msg.chat.id,
    "✅ Telefon raqam qabul qilindi.\n\n💳 Endi to'lov chekini (screenshot yoki rasm) yuboring.",
    { reply_markup: { remove_keyboard: true } },
  );
}

async function handlePhoto(msg: TelegramMessage): Promise<void> {
  const telegramId = msg.from.id;
  const user = await User.findOne({ telegramId });

  if (!user) return;

  if (user.status !== "WAITING_CHECK") {
    await sendMessage(msg.chat.id, "❗ Hozir rasm kutilmayapdi.");
    return;
  }

  // Get the largest photo
  const photos = msg.photo!;
  const fileId = photos[photos.length - 1].file_id;

  // Save payment record
  const payment = await Payment.create({
    userId: user._id,
    checkFileId: fileId,
    isApproved: false,
  });

  // Update user status
  user.status = "WAITING_APPROVE";
  await user.save();

  // Forward to admin with inline buttons
  await sendPhoto(
    config.adminTelegramId,
    fileId,
    `📋 <b>Yangi to'lov cheki</b>\n\n👤 Foydalanuvchi ID: <code>${telegramId}</code>\n📱 Telefon: ${user.phone || "N/A"}`,
    {
      parse_mode: "HTML",
      reply_markup: approveRejectKeyboard(String(payment._id)),
    },
  );

  await sendMessage(
    msg.chat.id,
    "⏳ To'lov chekingiz adminga yuborildi. Tasdiqlash kutilmoqda...",
  );
}

async function handleCallbackQuery(callback: CallbackQuery): Promise<void> {
  const { data, id: callbackQueryId, message, from } = callback;

  // Only admin can use these buttons
  if (from.id !== config.adminTelegramId) {
    await answerCallbackQuery(callbackQueryId, "❌ Ruxsat yo'q.");
    return;
  }

  const [action, paymentId] = data.split(":");
  if (!action || !paymentId) return;

  const payment = await Payment.findById(paymentId).populate<{
    userId: InstanceType<typeof User>;
  }>("userId");
  if (!payment) {
    await answerCallbackQuery(callbackQueryId, "❌ To'lov topilmadi.");
    return;
  }

  const user = payment.userId as unknown as {
    telegramId: number;
    _id: unknown;
  };

  if (action === "approve") {
    payment.isApproved = true;
    await payment.save();

    await User.findByIdAndUpdate(user._id, { status: "APPROVED" });

    await sendMessage(
      user.telegramId,
      `To'lov tasdiqlandi ✅\nDoktor bilan bog'lanish:\n${config.doctorLink}`,
    );

    await answerCallbackQuery(callbackQueryId, "✅ Tasdiqlandi!");
    await editMessageReplyMarkup(message.chat.id, message.message_id);
    await sendMessage(
      config.adminTelegramId,
      `✅ <code>${user.telegramId}</code> foydalanuvchisi tasdiqlandi.`,
    );
  } else if (action === "reject") {
    await User.findByIdAndUpdate(user._id, { status: "WAITING_CHECK" });

    await sendMessage(
      user.telegramId,
      "❌ To'lov tasdiqlanmadi.\n\nIltimos, to'lov chekini qayta yuboring.",
    );

    await answerCallbackQuery(callbackQueryId, "❌ Rad etildi.");
    await editMessageReplyMarkup(message.chat.id, message.message_id);
    await sendMessage(
      config.adminTelegramId,
      `❌ <code>${user.telegramId}</code> foydalanuvchisi rad etildi.`,
    );
  }
}

// ─── Main entry ──────────────────────────────────────────────────────────────

export async function handleUpdate(req: Request, res: Response): Promise<void> {
  // Always respond 200 immediately to Telegram
  res.sendStatus(200);

  // console.log("Received update:", JSON.stringify(req.body));
  const update: Update = req.body;

  try {
    if (update.message) {
      const msg = update.message;

      if (msg.text === "/start") {
        await handleStart(msg);
      } else if (msg.contact) {
        await handleContact(msg);
      } else if (msg.photo) {
        await handlePhoto(msg);
      }
    } else if (update.callback_query) {
      await handleCallbackQuery(update.callback_query);
    }
  } catch (err) {
    console.error("Bot handler error:", err);
  }
}
