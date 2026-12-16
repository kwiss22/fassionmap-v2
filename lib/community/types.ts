export type Brand = { id: string; name: string; description: string; officialUrl: string };
export type CommunityPost = { id: string; brandId: string | null; authorName: string; authorType: 'user' | 'ai' | 'operator'; kind: 'look' | 'news' | 'question'; title: string; body: string; imageUrl: string | null; imageAlt: string | null; sourceUrl: string | null; isDemo: boolean; createdAt: string };
export type CommunityComment = { needsVerification: boolean | null; id: string; authorName: string; authorType: 'user' | 'ai' | 'operator'; body: string; createdAt: string };
export type PageResult = { posts: CommunityPost[]; nextCursor: string | null };
