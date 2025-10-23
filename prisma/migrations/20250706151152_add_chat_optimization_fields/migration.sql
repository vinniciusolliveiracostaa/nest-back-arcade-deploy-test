/*
  Warnings:

  - You are about to drop the `Message` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "Message";

-- CreateTable
CREATE TABLE "messages" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "imageUrl" TEXT,
    "senderId" TEXT NOT NULL,
    "receiverId" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_unread_counters" (
    "userId" TEXT NOT NULL,
    "otherUserId" TEXT NOT NULL,
    "unreadCount" INTEGER NOT NULL DEFAULT 0,
    "lastMessageAt" TIMESTAMP(3),

    CONSTRAINT "chat_unread_counters_pkey" PRIMARY KEY ("userId","otherUserId")
);

-- CreateIndex
CREATE INDEX "idx_messages_conversation" ON "messages"("senderId", "receiverId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "idx_messages_unread" ON "messages"("receiverId", "isRead", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "idx_messages_sender" ON "messages"("senderId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "idx_messages_receiver" ON "messages"("receiverId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "idx_unread_user_count" ON "chat_unread_counters"("userId", "unreadCount");

-- CreateIndex
CREATE INDEX "idx_unread_last_message" ON "chat_unread_counters"("userId", "lastMessageAt" DESC);
