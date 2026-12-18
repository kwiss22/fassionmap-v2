/** 예전 네이버 쇼핑 API 제약이었던 상수. 클라이언트 페이지네이션 상한으로 계속 재사용. */
export const NAVER_SHOP_DISPLAY_MAX = 100;
export const NAVER_SHOP_START_MAX = 1000;

/** 정렬 기준 — 네이버 쇼핑 API 시절 `sort` 값을 그대로 유지 (AliExpress 쪽에서 매핑). */
export type SortKey = "sim" | "date" | "asc" | "dsc";

export const SORT_KEYS: SortKey[] = ["sim", "date", "asc", "dsc"];

export function parseSortKey(value: string | null | undefined): SortKey {
  if (value && (SORT_KEYS as string[]).includes(value)) {
    return value as SortKey;
  }
  return "sim";
}

