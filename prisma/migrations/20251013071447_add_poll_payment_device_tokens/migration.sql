-- CreateTable: Poll (Enquetes)
CREATE TABLE IF NOT EXISTS "poll" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "multi_choice" BOOLEAN NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "post_id" TEXT NOT NULL,

    CONSTRAINT "poll_pkey" PRIMARY KEY ("id")
);

-- CreateTable: Option (Opções de Enquete)
CREATE TABLE IF NOT EXISTS "option" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "poll_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "votes" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "option_pkey" PRIMARY KEY ("id")
);

-- CreateTable: Votes (Votos nas Enquetes)
CREATE TABLE IF NOT EXISTS "votes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "post_id" TEXT NOT NULL,
    "option_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "poll_id" TEXT NOT NULL,

    CONSTRAINT "votes_pkey" PRIMARY KEY ("id")
);

-- CreateTable: DeviceToken (Tokens de Notificação Push)
CREATE TABLE IF NOT EXISTS "device_tokens" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "userId" TEXT NOT NULL,
    "fcmToken" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "device_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable: Payment (Pagamentos)
CREATE TABLE IF NOT EXISTS "payment" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'BRL',
    "description" TEXT NOT NULL,
    "payment_method" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "external_payment_id" TEXT,
    "metadata" JSONB,
    "expires_at" TIMESTAMP(3),
    "paid_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "poll_post_id_key" ON "poll"("post_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_poll_post_id" ON "poll"("post_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_option_poll_id" ON "option"("poll_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_votes_poll_id" ON "votes"("poll_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_votes_user_id" ON "votes"("user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_votes_post_id" ON "votes"("post_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "device_tokens_fcmToken_key" ON "device_tokens"("fcmToken");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_device_tokens_userId" ON "device_tokens"("userId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_payment_user_id" ON "payment"("user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_payment_status" ON "payment"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_payment_created_at" ON "payment"("created_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_payment_external_id" ON "payment"("external_payment_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_payment_expires_at" ON "payment"("expires_at");

-- AddForeignKey (com verificação se já existe)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'poll_post_id_fkey') THEN
        ALTER TABLE "poll" ADD CONSTRAINT "poll_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'option_poll_id_fkey') THEN
        ALTER TABLE "option" ADD CONSTRAINT "option_poll_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "poll"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'votes_poll_id_fkey') THEN
        ALTER TABLE "votes" ADD CONSTRAINT "votes_poll_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "poll"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'votes_user_id_fkey') THEN
        ALTER TABLE "votes" ADD CONSTRAINT "votes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'device_tokens_userId_fkey') THEN
        ALTER TABLE "device_tokens" ADD CONSTRAINT "device_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_user_id_fkey') THEN
        ALTER TABLE "payment" ADD CONSTRAINT "payment_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

