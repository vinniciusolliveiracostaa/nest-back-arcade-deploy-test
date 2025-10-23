CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE DATABASE devuser;
CREATE TYPE community_role AS ENUM ('ADMIN', 'CO_ADMIN', 'MODERATOR', 'MEMBER');
CREATE TYPE request_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE notification_type AS ENUM (
  'JOIN_REQUEST',
  'JOIN_APPROVED',
  'JOIN_REJECTED',
  'NEW_MESSAGE',
  'NEW_POST',
  'NEW_COMMENT',
  'NEW_LIKE',
  'NEW_FOLLOWER',
  'NEW_COMMUNITY',
  'NEW_GROUP'
);
CREATE TYPE target_type AS ENUM ('USER', 'COMMUNITY', 'GROUP_CHAT');

CREATE TABLE community (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  category TEXT DEFAULT '' NOT NULL,
  is_public BOOLEAN DEFAULT TRUE NOT NULL,
  created_by_user_id TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL,
  updated_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_community_created_by_user_id ON community (created_by_user_id);
CREATE INDEX idx_community_category ON community (category);
CREATE INDEX idx_community_is_public ON community (is_public);
CREATE INDEX idx_community_created_at ON community (created_at);

CREATE TABLE "user"(
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  is_email_confirmed BOOLEAN DEFAULT FALSE NOT NULL,
  verification_code TEXT,
  profile_image TEXT,
  profile_banner_image TEXT,
  community_role TEXT,
  description TEXT,
  tokens INTEGER DEFAULT 0 NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL,
  reset_password_code TEXT,
  reset_password_expires TIMESTAMP
);

CREATE INDEX idx_user_email ON "user" (email);
CREATE INDEX idx_user_created_at ON "user" (created_at);

CREATE TABLE post (
  id TEXT PRIMARY KEY,
  title TEXT,
  body TEXT NOT NULL,
  user_id TEXT NOT NULL,
  image TEXT,
  community_id TEXT,
  post_type TEXT,
  created_at TIMESTAMP DEFAULT now() NOT NULL,
  updated_at TIMESTAMP DEFAULT now() NOT NULL,
  text_color TEXT,
  text_align TEXT,
  is_italic BOOLEAN DEFAULT FALSE
);

CREATE INDEX idx_post_user_id ON post (user_id);
CREATE INDEX idx_post_community_id ON post (community_id);
CREATE INDEX idx_post_created_at ON post (created_at);
CREATE INDEX idx_post_post_type ON post (post_type);

CREATE TABLE "like" (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  post_id TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_like_user_id ON "like" (user_id);
CREATE INDEX idx_like_post_id ON "like" (post_id);
CREATE INDEX idx_like_created_at ON "like" (created_at);

CREATE TABLE comment (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  user_id TEXT NOT NULL,
  post_id TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL,
  updated_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_comment_user_id ON comment (user_id);
CREATE INDEX idx_comment_post_id ON comment (post_id);
CREATE INDEX idx_comment_created_at ON comment (created_at);

CREATE TABLE community_member (
  user_id TEXT NOT NULL,
  community_id TEXT NOT NULL,
  role community_role DEFAULT 'MEMBER' NOT NULL,
  joined_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_cm_user_id ON community_member (user_id);
CREATE INDEX idx_cm_community_id ON community_member (community_id);
CREATE INDEX idx_cm_role ON community_member (role);
CREATE INDEX idx_cm_joined_at ON community_member (joined_at);

CREATE TABLE community_join_request (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  community_id TEXT NOT NULL,
  status request_status DEFAULT 'PENDING' NOT NULL,
  message TEXT,
  created_at TIMESTAMP DEFAULT now() NOT NULL,
  updated_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_cjr_user_id ON community_join_request (user_id);
CREATE INDEX idx_cjr_community_id ON community_join_request (community_id);
CREATE INDEX idx_cjr_status ON community_join_request (status);
CREATE INDEX idx_cjr_created_at ON community_join_request (created_at);

CREATE TABLE follow (
  following_user_id TEXT NOT NULL,
  followed_user_id TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_follow_following_user_id ON follow (following_user_id);
CREATE INDEX idx_follow_followed_user_id ON follow (followed_user_id);
CREATE INDEX idx_follow_created_at ON follow (created_at);

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  image_url TEXT,
  sender_id TEXT NOT NULL,
  receiver_id TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL,
  updated_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_messages_conversation ON messages (sender_id, receiver_id, created_at DESC);
CREATE INDEX idx_messages_unread ON messages (receiver_id, is_read, created_at DESC);
CREATE INDEX idx_messages_sender ON messages (sender_id, created_at DESC);
CREATE INDEX idx_messages_receiver ON messages (receiver_id, created_at DESC);
CREATE INDEX idx_messages_is_read ON messages (is_read);
CREATE INDEX idx_messages_created_at ON messages (created_at);

CREATE TABLE chat_unread_counters (
  user_id TEXT NOT NULL,
  other_user_id TEXT NOT NULL,
  unread_count INTEGER DEFAULT 0 NOT NULL,
  last_message_at TIMESTAMP
);

CREATE INDEX idx_unread_user_count ON chat_unread_counters (user_id, unread_count);
CREATE INDEX idx_unread_last_message ON chat_unread_counters (user_id, last_message_at DESC);
CREATE INDEX idx_cuc_user_id ON chat_unread_counters (user_id);
CREATE INDEX idx_cuc_other_user_id ON chat_unread_counters (other_user_id);
CREATE INDEX idx_cuc_unread_count ON chat_unread_counters (unread_count);
CREATE INDEX idx_cuc_last_message_at ON chat_unread_counters (last_message_at);

CREATE TABLE group_chat (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  community_id TEXT,
  is_main BOOLEAN DEFAULT FALSE NOT NULL,
  is_public BOOLEAN DEFAULT TRUE NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL,
  updated_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_gc_community_id ON group_chat (community_id);
CREATE INDEX idx_gc_is_main ON group_chat (is_main);
CREATE INDEX idx_gc_is_public ON group_chat (is_public);
CREATE INDEX idx_gc_created_at ON group_chat (created_at);

CREATE TABLE group_chat_join_request (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  group_chat_id TEXT NOT NULL,
  status request_status DEFAULT 'PENDING' NOT NULL,
  message TEXT,
  created_at TIMESTAMP DEFAULT now() NOT NULL,
  updated_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_gcjr_user_id ON group_chat_join_request (user_id);
CREATE INDEX idx_gcjr_group_chat_id ON group_chat_join_request (group_chat_id);
CREATE INDEX idx_gcjr_status ON group_chat_join_request (status);
CREATE INDEX idx_gcjr_created_at ON group_chat_join_request (created_at);

CREATE TABLE group_chat_member (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  group_chat_id TEXT NOT NULL,
  role community_role DEFAULT 'MEMBER' NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL,
  updated_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_gcm_user_id ON group_chat_member (user_id);
CREATE INDEX idx_gcm_group_chat_id ON group_chat_member (group_chat_id);
CREATE INDEX idx_gcm_role ON group_chat_member (role);
CREATE INDEX idx_gcm_created_at ON group_chat_member (created_at);

CREATE TABLE group_message (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  user_id TEXT NOT NULL,
  group_chat_id TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL,
  updated_at TIMESTAMP DEFAULT now() NOT NULL,
  image_url TEXT
);

CREATE INDEX idx_gmsg_user_id ON group_message (user_id);
CREATE INDEX idx_gmsg_group_chat_id ON group_message (group_chat_id);
CREATE INDEX idx_gmsg_created_at ON group_message (created_at);

CREATE TABLE notification (
  id TEXT PRIMARY KEY,
  type notification_type NOT NULL,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE NOT NULL,
  target_id TEXT NOT NULL,
  target_type target_type NOT NULL,
  sender_id TEXT,
  entity_id TEXT,
  entity_type TEXT,
  created_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_notification_target ON notification (target_id, target_type);
CREATE INDEX idx_notification_sender ON notification (sender_id);
CREATE INDEX idx_notification_type ON notification (type);
CREATE INDEX idx_notification_is_read ON notification (is_read);
CREATE INDEX idx_notification_created_at ON notification (created_at);

CREATE TABLE transaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  type TEXT NOT NULL,
  amount INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_transaction_user_id ON transaction (user_id);
CREATE INDEX idx_transaction_type ON transaction (type);
CREATE INDEX idx_transaction_created_at ON transaction (created_at);

CREATE TABLE item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  type TEXT NOT NULL,
  image_ref TEXT,
  price INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_item_type ON item (type);
CREATE INDEX idx_item_price ON item (price);
CREATE INDEX idx_item_created_at ON item (created_at);

CREATE TABLE user_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_useritem_user_id ON user_item (user_id);
CREATE INDEX idx_useritem_item_id ON user_item (item_id);
CREATE INDEX idx_useritem_created_at ON user_item (created_at);

CREATE TABLE invalidated_token (
  id TEXT PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  user_id TEXT NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_invalidated_token ON invalidated_token (token);
CREATE INDEX idx_invalidated_expires_at ON invalidated_token (expires_at);
CREATE INDEX idx_invalidated_user_id ON invalidated_token (user_id);

CREATE TABLE refresh_token (
  id TEXT PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  user_id TEXT NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL,
  updated_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX idx_refresh_token ON refresh_token (token);
CREATE INDEX idx_refresh_user_id ON refresh_token (user_id);
CREATE INDEX idx_refresh_expires_at ON refresh_token (expires_at);


-- Community constraints
ALTER TABLE community ADD CONSTRAINT fk_community_user 
  FOREIGN KEY (created_by_user_id) REFERENCES "user"(id);

-- Post constraints
ALTER TABLE post ADD CONSTRAINT fk_post_user
  FOREIGN KEY (user_id) REFERENCES "user"(id);
ALTER TABLE post ADD CONSTRAINT fk_post_community
  FOREIGN KEY (community_id) REFERENCES community(id);

-- Like constraints
ALTER TABLE "like" ADD CONSTRAINT fk_like_user
  FOREIGN KEY (user_id) REFERENCES "user"(id);
ALTER TABLE "like" ADD CONSTRAINT fk_like_post
  FOREIGN KEY (post_id) REFERENCES post(id);

-- Comment constraints
ALTER TABLE comment ADD CONSTRAINT fk_comment_user
  FOREIGN KEY (user_id) REFERENCES "user"(id);
ALTER TABLE comment ADD CONSTRAINT fk_comment_post
  FOREIGN KEY (post_id) REFERENCES post(id);

-- Community Member constraints
ALTER TABLE community_member ADD CONSTRAINT fk_cm_user
  FOREIGN KEY (user_id) REFERENCES "user"(id);
ALTER TABLE community_member ADD CONSTRAINT fk_cm_community
  FOREIGN KEY (community_id) REFERENCES community(id) ON DELETE CASCADE;

-- Community Join Request constraints
ALTER TABLE community_join_request ADD CONSTRAINT fk_cjr_user
  FOREIGN KEY (user_id) REFERENCES "user"(id);
ALTER TABLE community_join_request ADD CONSTRAINT fk_cjr_community
  FOREIGN KEY (community_id) REFERENCES community(id) ON DELETE CASCADE;
ALTER TABLE community_join_request ADD CONSTRAINT uc_cjr_user_community
  UNIQUE (user_id, community_id);

-- Follow constraints
ALTER TABLE follow ADD CONSTRAINT pk_follow
  PRIMARY KEY (following_user_id, followed_user_id);
ALTER TABLE follow ADD CONSTRAINT fk_follow_following
  FOREIGN KEY (following_user_id) REFERENCES "user"(id);
ALTER TABLE follow ADD CONSTRAINT fk_follow_followed
  FOREIGN KEY (followed_user_id) REFERENCES "user"(id);

-- Messages constraints
ALTER TABLE messages ADD CONSTRAINT fk_messages_sender
  FOREIGN KEY (sender_id) REFERENCES "user"(id);
ALTER TABLE messages ADD CONSTRAINT fk_messages_receiver
  FOREIGN KEY (receiver_id) REFERENCES "user"(id);

-- Chat Unread Counters constraints
ALTER TABLE chat_unread_counters ADD CONSTRAINT pk_cuc
  PRIMARY KEY (user_id, other_user_id);
ALTER TABLE chat_unread_counters ADD CONSTRAINT fk_cuc_user
  FOREIGN KEY (user_id) REFERENCES "user"(id);
ALTER TABLE chat_unread_counters ADD CONSTRAINT fk_cuc_other_user
  FOREIGN KEY (other_user_id) REFERENCES "user"(id);

-- Group Chat constraints
ALTER TABLE group_chat ADD CONSTRAINT fk_gc_community
  FOREIGN KEY (community_id) REFERENCES community(id) ON DELETE CASCADE;

-- Group Chat Join Request constraints
ALTER TABLE group_chat_join_request ADD CONSTRAINT fk_gcjr_user
  FOREIGN KEY (user_id) REFERENCES "user"(id);
ALTER TABLE group_chat_join_request ADD CONSTRAINT fk_gcjr_group_chat
  FOREIGN KEY (group_chat_id) REFERENCES group_chat(id) ON DELETE CASCADE;
ALTER TABLE group_chat_join_request ADD CONSTRAINT uc_gcjr_user_group
  UNIQUE (user_id, group_chat_id);

-- Group Chat Member constraints
ALTER TABLE group_chat_member ADD CONSTRAINT fk_gcm_user
  FOREIGN KEY (user_id) REFERENCES "user"(id);
ALTER TABLE group_chat_member ADD CONSTRAINT fk_gcm_group_chat
  FOREIGN KEY (group_chat_id) REFERENCES group_chat(id) ON DELETE CASCADE;
ALTER TABLE group_chat_member ADD CONSTRAINT uc_gcm_user_group
  UNIQUE (user_id, group_chat_id);

-- Group Message constraints
ALTER TABLE group_message ADD CONSTRAINT fk_gm_user
  FOREIGN KEY (user_id) REFERENCES "user"(id);
ALTER TABLE group_message ADD CONSTRAINT fk_gm_group_chat
  FOREIGN KEY (group_chat_id) REFERENCES group_chat(id) ON DELETE CASCADE;

-- Notification constraints
ALTER TABLE notification ADD CONSTRAINT fk_notification_sender
  FOREIGN KEY (sender_id) REFERENCES "user"(id);

-- Transaction constraints
ALTER TABLE transaction ADD CONSTRAINT fk_transaction_user
  FOREIGN KEY (user_id) REFERENCES "user"(id);

-- User Item constraints
ALTER TABLE user_item ADD CONSTRAINT fk_ui_user
  FOREIGN KEY (user_id) REFERENCES "user"(id);
ALTER TABLE user_item ADD CONSTRAINT fk_ui_item
  FOREIGN KEY (item_id) REFERENCES item(id);

-- ============================================
-- TABELAS ADICIONAIS (Poll, Payment, etc)
-- ============================================

-- Poll (Enquetes)
CREATE TABLE poll (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  multi_choice BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  post_id TEXT UNIQUE NOT NULL
);

CREATE INDEX idx_poll_post_id ON poll(post_id);

-- Option (Opções de Enquete)
CREATE TABLE option (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL,
  name TEXT NOT NULL,
  votes INTEGER DEFAULT 0 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_option_poll_id ON option(poll_id);

-- Votes (Votos nas Enquetes)
CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  post_id TEXT NOT NULL,
  option_id UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  poll_id TEXT NOT NULL
);

CREATE INDEX idx_votes_poll_id ON votes(poll_id);
CREATE INDEX idx_votes_user_id ON votes(user_id);
CREATE INDEX idx_votes_post_id ON votes(post_id);

-- Device Tokens (Notificações Push)
CREATE TABLE device_tokens (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId" TEXT NOT NULL,
  "fcmToken" TEXT UNIQUE NOT NULL,
  platform TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_device_tokens_userId ON device_tokens("userId");

-- Payment (Pagamentos)
CREATE TABLE payment (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  amount FLOAT NOT NULL,
  currency TEXT DEFAULT 'BRL' NOT NULL,
  description TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  status TEXT DEFAULT 'PENDING' NOT NULL,
  external_payment_id TEXT,
  metadata JSONB,
  expires_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_payment_user_id ON payment(user_id);
CREATE INDEX idx_payment_status ON payment(status);
CREATE INDEX idx_payment_created_at ON payment(created_at);
CREATE INDEX idx_payment_external_id ON payment(external_payment_id);
CREATE INDEX idx_payment_expires_at ON payment(expires_at);

-- ============================================
-- CONSTRAINTS ADICIONAIS
-- ============================================

-- Poll constraints
ALTER TABLE poll ADD CONSTRAINT fk_poll_post
  FOREIGN KEY (post_id) REFERENCES post(id) ON DELETE CASCADE;

-- Option constraints
ALTER TABLE option ADD CONSTRAINT fk_option_poll
  FOREIGN KEY (poll_id) REFERENCES poll(id) ON DELETE CASCADE;

-- Votes constraints
ALTER TABLE votes ADD CONSTRAINT fk_votes_poll
  FOREIGN KEY (poll_id) REFERENCES poll(id) ON DELETE CASCADE;
ALTER TABLE votes ADD CONSTRAINT fk_votes_user
  FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE;

-- Device Tokens constraints
ALTER TABLE device_tokens ADD CONSTRAINT fk_device_tokens_user
  FOREIGN KEY ("userId") REFERENCES "user"(id) ON DELETE CASCADE;

-- Payment constraints
ALTER TABLE payment ADD CONSTRAINT fk_payment_user
  FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE;
