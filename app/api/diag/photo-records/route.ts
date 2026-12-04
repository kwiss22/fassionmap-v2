/**
 * DEV-ONLY: 진단 결과 + Gemini 웹 비교 기록을 data/photo-diag/에 JSON으로 저장/조회.
 * 사진 원본은 저장하지 않는다(파일명·해시만). 폴더는 .gitignore 대상.
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const DIR = path.join(process.cwd(), "data", "photo-diag");

function blocked() {
  return process.env.NODE_ENV === "production"
    ? new Response("Not found", { status: 404 })
    : null;
}

export async function GET() {
  const b = blocked();
  if (b) return b;
  try {
    const files = (await readdir(DIR)).filter((f) => f.endsWith(".json")).sort().reverse();
    const records = await Promise.all(
      files.slice(0, 50).map(async (f) => {
        const r = JSON.parse(await readFile(path.join(DIR, f), "utf8"));
        return {
          file: f,
          savedAt: r.savedAt,
          imageName: r.image?.name,
          model: r.diag?.modelVersion ?? r.diag?.requestedModel,
          apiMs: r.diag?.elapsedMs,
          webMs: r.web?.elapsedMs ?? null,
          verdict: r.verdict ?? null,
        };
      })
    );
    return Response.json({ records });
  } catch {
    return Response.json({ records: [] });
  }
}

export async function POST(request: Request) {
  const b = blocked();
  if (b) return b;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object" || !body.diag) {
    return Response.json({ error: "기록할 진단 결과가 없습니다." }, { status: 400 });
  }
  await mkdir(DIR, { recursive: true });
  const savedAt = new Date().toISOString();
  const file = `${savedAt.replace(/[:.]/g, "-")}.json`;
  await writeFile(path.join(DIR, file), JSON.stringify({ ...body, savedAt }, null, 2));
  return Response.json({ file: `data/photo-diag/${file}` });
}
