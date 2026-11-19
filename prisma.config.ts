/**
 * Prisma 7 CLI ayarı (generate, db push, studio, db seed).
 * Konteynerde CLI global kurulu ve /app/node_modules içinde `prisma` paketi yok; bu yüzden
 * burada `prisma/config` import edilmez, düz nesne dışa aktarılır (CLI aynı şemayla doğrular).
 * Prisma 7 .env dosyasını kendisi okumaz: yerelde DATABASE_URL yoksa .env yüklenir.
 */
if (!process.env.DATABASE_URL) {
  try {
    process.loadEnvFile();
  } catch {
    // .env yok (CI/Docker): ortam değişkenleri kullanılır
  }
}

const config = {
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx tsx prisma/seed.ts",
  },
  datasource: {
    // generate için URL gerekmez; db push/studio DATABASE_URL olmadan bağlanamaz
    url: process.env.DATABASE_URL ?? "",
  },
};

export default config;
