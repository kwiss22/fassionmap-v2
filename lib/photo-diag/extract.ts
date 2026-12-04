/**
 * reference/photo-finder(server/finder.js singleSearchResult)의 화면 추출 로직을 그대로 옮긴 것.
 * "원문에는 있는데 화면에서 사라지는 정보"를 찾기 위해, 추출 결과와 함께
 * 원문에서 발견되는 모든 링크와 각 링크가 화면에 남았는지/왜 빠졌는지를 돌려준다.
 */

export type ExtractedProduct = {
  title: string;
  reason: string;
  url: string;
  grounded: boolean;
};

export type RawLink = {
  label: string | null;
  url: string;
  /** markdown 링크인지, 맨 URL인지 */
  form: "markdown" | "bare";
  shownOnScreen: boolean;
  dropReason: string | null;
};

export type ScreenExtraction = {
  brand: string | null;
  model: string | null;
  description: string | null;
  products: ExtractedProduct[];
  rawLinks: RawLink[];
  /** ### 제목 중 화면 카드 제목으로 쓰이지 않은 것 */
  unusedHeadings: string[];
};

const MAX_PRODUCTS = 6;

function safeHttpsUrl(value: string): string | null {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
    if (/^(localhost|\[|\d+\.)/.test(u.hostname)) return null;
    if (u.hostname.endsWith(".local") || u.hostname.endsWith(".internal")) return null;
    return u.href;
  } catch {
    return null;
  }
}

function reportField(text: string, label: string): string | null {
  const line = text
    .replaceAll("**", "")
    .split("\n")
    .map((l) => l.replace(/^\s*[-*]\s*/, "").trim())
    .find((l) => l.startsWith(`${label}:`) || l.startsWith(`${label}：`));
  return line ? line.replace(/^[^:：]+[:：]\s*/, "").slice(0, 200) : null;
}

export function extractForScreen(
  rawText: string,
  groundingUris: string[]
): ScreenExtraction {
  const brand = reportField(rawText, "브랜드");
  const model = reportField(rawText, "제품명");
  const description = reportField(rawText, "설명");
  const identity = [brand, model].filter(Boolean).join(" · ");
  const grounded = new Set(groundingUris);

  const products: ExtractedProduct[] = [];
  const shown = new Map<string, string | null>(); // url → drop reason(null=shown)
  const seen = new Set<string>();
  const usedHeadings = new Set<string>();

  const linkRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(rawText))) {
    const original = m[2];
    if (shown.has(original)) continue;
    if (products.length >= MAX_PRODUCTS) {
      shown.set(original, `최대 ${MAX_PRODUCTS}개 초과`);
      continue;
    }
    const url = safeHttpsUrl(original);
    if (!url) {
      shown.set(original, "https 아님/허용 안 되는 주소");
      continue;
    }
    if (seen.has(url)) {
      shown.set(original, "중복");
      continue;
    }
    const u = new URL(url);
    if (!u.pathname || u.pathname === "/") {
      shown.set(original, "홈페이지(경로 없음)");
      continue;
    }
    seen.add(url);
    shown.set(original, null);

    const before = rawText.slice(0, m.index);
    const headings = [...before.matchAll(/^#{2,4}\s+(.+)$/gm)];
    const heading = headings
      .at(-1)?.[1]
      ?.replaceAll("**", "")
      .replace(/^\d+[.)]\s*/, "")
      .trim();
    const useful = heading && !/^(구매|판매|참고|출처|링크|구입)/.test(heading);
    if (useful && heading) usedHeadings.add(heading);
    const title = useful && heading ? heading : identity || m[1];

    const section = before.slice(
      Math.max(before.lastIndexOf("\n###"), before.lastIndexOf("\n##"), 0)
    );
    const reason = section
      .split("\n")
      .map((s) => s.replaceAll("**", "").replace(/^[-*]\s*/, "").trim())
      .filter(
        (s) =>
          s &&
          !s.startsWith("#") &&
          !s.includes("https://") &&
          !/^(브랜드|제품명|구매|판매|출처)/.test(s)
      )
      .slice(-2)
      .join(" ")
      .slice(0, 700);

    products.push({
      title: title.slice(0, 200),
      reason: reason || description || "",
      url,
      grounded: grounded.has(url),
    });
  }

  // 원문 전체 링크 목록 (markdown + 맨 URL)
  const rawLinks: RawLink[] = [];
  const listed = new Set<string>();
  for (const mm of rawText.matchAll(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g)) {
    if (listed.has(mm[2])) continue;
    listed.add(mm[2]);
    const reason = shown.get(mm[2]);
    rawLinks.push({
      label: mm[1],
      url: mm[2],
      form: "markdown",
      shownOnScreen: reason === null,
      dropReason: reason ?? null,
    });
  }
  const withoutMd = rawText.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, " ");
  for (const mm of withoutMd.matchAll(/https?:\/\/[^\s)\]>"']+/g)) {
    const url = mm[0].replace(/[.,;:]+$/, "");
    if (listed.has(url)) continue;
    listed.add(url);
    rawLinks.push({
      label: null,
      url,
      form: "bare",
      shownOnScreen: false,
      dropReason: "markdown 링크 형식이 아니라 추출 안 됨",
    });
  }

  const unusedHeadings = [...rawText.matchAll(/^#{2,4}\s+(.+)$/gm)]
    .map((h) => h[1].replaceAll("**", "").replace(/^\d+[.)]\s*/, "").trim())
    .filter((h) => !usedHeadings.has(h));

  return { brand, model, description, products, rawLinks, unusedHeadings };
}
