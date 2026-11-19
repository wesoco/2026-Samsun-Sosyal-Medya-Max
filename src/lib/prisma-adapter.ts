import { PrismaPg } from "@prisma/adapter-pg";

/**
 * Prisma 7 sürücü bağdaştırıcısı (node-postgres). Her `new PrismaClient(...)` bunu almalı.
 * pg'nin varsayılan bağlantı zaman aşımı yok; Prisma 6'daki 5 sn davranışı korunuyor.
 * (tsx betikleri prisma/script-adapter.ts üzerinden .env'i de yükler.)
 */
export function createPgAdapter(connectionString = process.env.DATABASE_URL) {
  return new PrismaPg({ connectionString, connectionTimeoutMillis: 5_000 });
}
