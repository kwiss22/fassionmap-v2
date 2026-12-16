import 'server-only';
import { Pool } from 'pg';
import { z } from 'zod';
import type { Brand, CommunityPost, CommunityComment, PageResult } from './types';
const globalDb = globalThis as typeof globalThis & { communityPool?: Pool };
export class CommunityUnavailable extends Error {}
export function communityDb() {
 if (!process.env.COMMUNITY_DATABASE_URL) throw new CommunityUnavailable('Database not configured');
 return globalDb.communityPool ??= new Pool({ connectionString: process.env.COMMUNITY_DATABASE_URL, max: 5, connectionTimeoutMillis: 4000, idleTimeoutMillis: 30000, statement_timeout: 5000 });
}
const fields = `id, brand_id AS "brandId", author_name AS "authorName", author_type AS "authorType", kind, title, body, image_url AS "imageUrl", image_alt AS "imageAlt", source_url AS "sourceUrl", is_demo AS "isDemo", created_at AS "createdAt"`;
const publicOnly = `visibility='public' AND moderation_status='published' AND deleted_at IS NULL`;
const cursorSchema = z.object({ at: z.iso.datetime({ offset: true }), id: z.uuid() });
export function decodeCursor(raw: string | null) {
 if (!raw) return null;
 if (raw.length > 300) throw new Error('invalid_cursor');
 try { return cursorSchema.parse(JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'))); } catch { throw new Error('invalid_cursor'); }
}
const normalize = (row: CommunityPost): CommunityPost => ({ ...row, createdAt: new Date(row.createdAt).toISOString() });
export async function getBrands(): Promise<Brand[]> { return (await communityDb().query<Brand>('SELECT id,name,description,official_url AS "officialUrl" FROM community_brands ORDER BY name,id')).rows; }
export async function getBrand(id: string): Promise<Brand | null> { return (await communityDb().query<Brand>('SELECT id,name,description,official_url AS "officialUrl" FROM community_brands WHERE id=$1', [id])).rows[0] ?? null; }
export async function getPosts(raw: string | null = null, brandId: string | null = null): Promise<PageResult> {
 const cursor = decodeCursor(raw);
 const rows = (await communityDb().query<CommunityPost>(`SELECT ${fields} FROM community_posts WHERE ${publicOnly} AND ($1::text IS NULL OR brand_id=$1) AND ($2::timestamptz IS NULL OR (created_at,id)<($2::timestamptz,$3::uuid)) ORDER BY created_at DESC,id DESC LIMIT 21`, [brandId, cursor?.at ?? null, cursor?.id ?? null])).rows;
 const posts = rows.slice(0,20).map(normalize), last=posts.at(-1);
 return {posts,nextCursor:rows.length>20 && last ? Buffer.from(JSON.stringify({at:last.createdAt,id:last.id})).toString('base64url'):null};
}
export async function getPost(id: string): Promise<CommunityPost | null> {
 if(!z.uuid().safeParse(id).success)return null;
 const row=(await communityDb().query<CommunityPost>(`SELECT ${fields} FROM community_posts WHERE ${publicOnly} AND id=$1`,[id])).rows[0];return row?normalize(row):null;
}
export async function getComments(postId: string): Promise<CommunityComment[]> {
 const rows=(await communityDb().query<CommunityComment>(`SELECT c.id,c.author_name AS "authorName",c.author_type AS "authorType",c.body,c.needs_verification AS "needsVerification",c.created_at AS "createdAt" FROM community_comments c JOIN community_posts p ON p.id=c.post_id WHERE c.post_id=$1 AND c.status='published' AND c.deleted_at IS NULL AND p.visibility='public' AND p.moderation_status='published' AND p.deleted_at IS NULL ORDER BY c.created_at,c.id LIMIT 100`,[postId])).rows;
 return rows.map(r=>({...r,createdAt:new Date(r.createdAt).toISOString()}));
}
