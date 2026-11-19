/**
 * tsx ile çalışan prisma/ ve scripts/ betikleri için Prisma 7 bağdaştırıcısı.
 * Prisma 7 .env'i artık kendisi okumuyor: DATABASE_URL tanımlı değilse yereldeki .env yüklenir.
 */
import { createPgAdapter as createAdapter } from "../src/lib/prisma-adapter";

export function createPgAdapter() {
  if (!process.env.DATABASE_URL) {
    try {
      process.loadEnvFile();
    } catch {
      // .env yok: ortam değişkeni bekleniyor
    }
  }
  return createAdapter();
}
