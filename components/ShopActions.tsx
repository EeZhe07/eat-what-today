"use client";

import { useRouter } from "next/navigation";
import { decide, useT, type How } from "@/lib/store";
import type { Restaurant } from "@/lib/types";

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Some browsers block the call above, and it doesn't exist on plain http pages.
    const box = document.createElement("textarea");
    box.value = text;
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.append(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    return ok;
  }
}

/** The three ways to act on a shop. Any of them counts as "decided". */
export function ShopActions({ shop }: { shop: Restaurant }) {
  const router = useRouter();
  const t = useT();
  const act = async (how: How) => {
    const ok = how !== "delivery" || (await copy(shop.name));
    decide(shop.dishId, shop.id, how);
    router.push(ok ? "/done" : "/done#type");
  };
  return (
    <div className="grid grid-cols-2 gap-3">
      <button className={`btn btn-main ${shop.phone ? "" : "col-span-2"}`} onClick={() => act("directions")}>{t.shop.directions}</button>
      {shop.phone && <button className="btn btn-quiet" onClick={() => act("call")}>{t.shop.call}</button>}
      <button className="btn btn-quiet col-span-2" onClick={() => act("delivery")}>{t.shop.copy}</button>
    </div>
  );
}
