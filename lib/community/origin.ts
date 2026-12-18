/** Next may normalize request.url to an internal hostname; browsers send the public Host. */
export function sameOrigin(request:Request){const url=new URL(request.url),host=request.headers.get('host')||url.host,protocol=process.env.VERCEL?'https:':url.protocol;return request.headers.get('origin')===`${protocol}//${host}`;}
