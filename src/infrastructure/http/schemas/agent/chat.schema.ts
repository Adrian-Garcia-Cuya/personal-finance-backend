import z from "zod";

const chatText = z.string().trim().min(1).max(4000);

export const ChatSchema = z.strictObject({
  message: chatText,
  history: z.array(z.strictObject({
    role: z.enum(["user", "assistant"]),
    content: chatText,
  })).max(12).default([]),
});
