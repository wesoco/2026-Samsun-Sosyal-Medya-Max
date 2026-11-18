import { timingSafeEqual } from "crypto";
import { revalidatePath } from "next/cache";
import { saveUpload } from "@/lib/uploads";
import { revalidateSitemapAndFeed } from "@/lib/revalidate-public";
import { createDefaultStore, normalizeAgentPostImages, type AgentPost } from "@wesoco/seo-agent";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Wesoco merkezi paneli için görsel yükleme ve önbellek tazeleme.
 * HUB_API_TOKEN (en az 32 karakter) tanımlı değilse tüm istekler reddedilir.
 */
function authorized(req: Request) {
  const expected = process.env.HUB_API_TOKEN || "";
  if (expected.length < 32) return false;
  const header = req.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

type Props = { params: Promise<{ action: string }> };

export async function GET(req: Request, { params }: Props) {
  const { action } = await params;
  if (action !== "ping" && action !== "seo-posts" && action !== "seo-post") return Response.json({ error: "Bulunamadı" }, { status: 404 });
  if (!authorized(req)) return Response.json({ ok: false }, { status: 401 });
  if (action === "seo-posts") {
    const posts = await createDefaultStore().list().catch(() => [] as AgentPost[]);
    return Response.json({ posts: posts.map((p) => normalizeAgentPostImages(p)) });
  }
  if (action === "seo-post") {
    const id = new URL(req.url).searchParams.get("id") || "";
    const post = id ? await createDefaultStore().getById(id).catch(() => null) : null;
    return Response.json({ post: post ? normalizeAgentPostImages(post) : null });
  }
  return Response.json({ ok: true });
}

export async function POST(req: Request, { params }: Props) {
  const { action } = await params;
  if (!authorized(req)) return Response.json({ error: "Yetkisiz" }, { status: 401 });

  if (action === "upload") {
    try {
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File)) return Response.json({ error: "file alanı gerekli" }, { status: 400 });
      const folder = typeof form.get("folder") === "string" ? String(form.get("folder")) : "misc";
      return Response.json(await saveUpload(file, folder));
    } catch (e) {
      return Response.json({ error: e instanceof Error ? e.message : "Yükleme başarısız" }, { status: 400 });
    }
  }

  if (action === "revalidate") {
    const body = (await req.json().catch(() => ({}))) as { paths?: unknown };
    const paths = Array.isArray(body.paths)
      ? body.paths.filter((p): p is string => typeof p === "string" && p.startsWith("/")).slice(0, 50)
      : [];
    for (const p of paths) revalidatePath(p);
    revalidatePath("/", "layout");
    revalidateSitemapAndFeed();
    return Response.json({ ok: true, revalidated: paths.length });
  }

  if (action === "seo-post") {
    const body = (await req.json().catch(() => ({}))) as { op?: string; id?: string; post?: Partial<AgentPost> & { id?: string } };
    const store = createDefaultStore();
    const refresh = (slug?: string) => {
      revalidatePath("/");
      revalidatePath("/blog");
      if (slug) revalidatePath(`/blog/${slug}`);
      revalidateSitemapAndFeed();
    };
    if (body.op === "delete" && body.id) {
      const existing = await store.getById(body.id);
      await store.deleteById(body.id);
      refresh(existing?.slug);
      return Response.json({ ok: true });
    }
    if (body.op === "save" && body.post?.id) {
      const existing = await store.getById(body.post.id);
      if (!existing) return Response.json({ error: "Yazı bulunamadı" }, { status: 404 });
      const next = normalizeAgentPostImages({ ...existing, ...body.post, id: existing.id, createdAt: existing.createdAt } as AgentPost);
      await store.upsert(next);
      refresh(next.slug);
      if (existing.slug !== next.slug) revalidatePath(`/blog/${existing.slug}`);
      return Response.json({ ok: true });
    }
    if (body.op === "fix-images") {
      let fixed = 0;
      for (const p of await store.list()) {
        const n = normalizeAgentPostImages(p);
        if (n.coverImageUrl !== p.coverImageUrl) {
          await store.upsert({ ...n, updatedAt: new Date().toISOString() });
          fixed += 1;
        }
      }
      refresh();
      return Response.json({ ok: true, fixed });
    }
    return Response.json({ error: "Geçersiz işlem" }, { status: 400 });
  }
  return Response.json({ error: "Bulunamadı" }, { status: 404 });
}
