import axios from "axios";
import mongoose from "mongoose";
import app from "./app";
import { config } from "./config";
import { handleUpdate } from "./bot/handler";

// Polling function (faqat local test uchun)
async function startPolling() {
  let offset = 0;
  console.log("🤖 Polling started...");

  while (true) {
    try {
      const res = await axios.get(
        `https://api.telegram.org/bot${config.botToken}/getUpdates`,
        { params: { offset, timeout: 30 }, timeout: 35000 },
      );

      const updates = res.data.result;
      for (const update of updates) {
        offset = update.update_id + 1;
        // handleUpdate req/res mock
        const mockReq = { body: update } as any;
        const mockRes = { sendStatus: () => {} } as any;
        await handleUpdate(mockReq, mockRes);
      }
    } catch (err: any) {
      console.error("Polling error:", err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}
async function bootstrap(): Promise<void> {
  try {
    await mongoose.connect(config.mongoUri);
    console.log("✅ MongoDB connected");
    startPolling(); // Pollingni ishga tushurish (faqat local test uchun)
    app.listen(config.port, () => {
      console.log(`🚀 Server running on port ${config.port}`);
      console.log(`📡 Webhook endpoint: POST /webhook`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err);
    process.exit(1);
  }
}

bootstrap();
