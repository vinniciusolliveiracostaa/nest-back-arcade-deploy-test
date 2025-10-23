const { Client } = require('pg');

const client = new Client({
  connectionString: process.env.DATABASE_URL
});

const queries = [
  `CREATE TABLE IF NOT EXISTS "public"."_prisma_migrations" (
    "id" VARCHAR(36) PRIMARY KEY,
    "checksum" VARCHAR(64) NOT NULL,
    "finished_at" TIMESTAMPTZ,
    "migration_name" VARCHAR(255) NOT NULL,
    "logs" TEXT,
    "rolled_back_at" TIMESTAMPTZ,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "applied_steps_count" INTEGER NOT NULL DEFAULT 0
  );`,
  
  `INSERT INTO "public"."_prisma_migrations" 
   ("id", "checksum", "migration_name", "started_at", "finished_at", "applied_steps_count")
   VALUES 
   (gen_random_uuid()::text, '', '20250607234538_add_invalidated_tokens', NOW(), NOW(), 1),
   (gen_random_uuid()::text, '', '20250610012726_add_password_reset_fields', NOW(), NOW(), 1),
   (gen_random_uuid()::text, '', '20250622235150_refactor_groupchatmember_pk', NOW(), NOW(), 1),
   (gen_random_uuid()::text, '', '20250706151152_add_chat_optimization_fields', NOW(), NOW(), 1)
   ON CONFLICT DO NOTHING;`
];

async function run() {
  try {
    await client.connect();
    console.log('✅ Conectado ao Neon');
    
    for (const query of queries) {
      await client.query(query);
    }
    
    console.log('✅ Tabela _prisma_migrations criada e migrations marcadas como aplicadas!');
    
    const result = await client.query('SELECT migration_name FROM "public"."_prisma_migrations" ORDER BY started_at');
    console.log('\n📋 Migrations aplicadas:');
    result.rows.forEach(row => console.log('  -', row.migration_name));
    
  } catch (err) {
    console.error('❌ Erro:', err.message);
  } finally {
    await client.end();
  }
}

run();
