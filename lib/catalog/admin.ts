import 'server-only';
import {timingSafeEqual} from 'node:crypto';
export function catalogAdminAuthorized(header:string|null){const secret=process.env.CATALOG_ADMIN_TOKEN?.trim();if(!secret||secret.length<32||!header?.startsWith('Bearer '))return false;const provided=Buffer.from(header.slice(7)),expected=Buffer.from(secret);return provided.length===expected.length&&timingSafeEqual(provided,expected);}
