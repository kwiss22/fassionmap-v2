/**
 * DEV-ONLY: 사진 + 짧은 요청을 Gemini(google_search)에 한 번 보내고
 * 원문·출처·응답 시간·화면 추출 결과를 그대로 돌려준다.
 * 사진 원본과 API 키는 응답/로그에 남기지 않는다(해시만).
 */
import { createHash } from "node:crypto";

import { PHOTO_FINDER_PROMPT } from "@/lib/ai/prompts/photo-finder";
import { extractForScreen } from "@/lib/photo-diag/extract";
import { DEFAULT_PHOTO_MODEL, runPhotoSearch } from "@/lib/photo-diag/gemini-photo";

const MAX_IMAGE_BYTES = 4_000_000;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return new Response("Not found", { status: 404 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "폼 데이터를 읽지 못했습니다." }, { status: 400 });
  }

  const image = form.get("image");
  if (!(image instanceof File)) {
    return Response.json({ error: "사진이 없습니다." }, { status: 400 });
  }
  if (!ALLOWED_MIME.has(image.type)) {
    return Response.json({ error: "JPEG/PNG/WebP만 지원합니다." }, { status: 400 });
  }
  if (image.size > MAX_IMAGE_BYTES) {
    return Response.json({ error: "사진은 4MB 이하만 지원합니다." }, { status: 413 });
  }

  const bytes = Buffer.from(await image.arrayBuffer());
  const prompt = String(form.get("prompt") ?? "").trim() || PHOTO_FINDER_PROMPT;
  const note = String(form.get("note") ?? "").slice(0, 500);
  const model = String(form.get("model") ?? "").trim() || DEFAULT_PHOTO_MODEL;

  const diag = await runPhotoSearch({
    imageBase64: bytes.toString("base64"),
    mimeType: image.type,
    prompt,
    note,
    model,
  });

  const screen = extractForScreen(
    diag.rawText,
    diag.groundingSources.map((s) => s.uri)
  );

  return Response.json(
    {
      image: {
        name: image.name,
        type: image.type,
        bytes: image.size,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      },
      diag,
      screen,
      checkedAt: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
