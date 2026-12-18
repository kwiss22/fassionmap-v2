import type {StylingLook} from "@/lib/styling-looks";
export function looksHaveProducts(looks: StylingLook[]): boolean {
  return looks.some((look) => look.pieces.some((p) => p.product?.imageUrl));
}
