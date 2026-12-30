import type { ReactNode } from "react";
import { photoOf } from "@/lib/photos";
import type { Dish } from "@/lib/types";
import { Cover, PeekingDish } from "./PeekingDish";
import { Plate } from "./Plate";

/**
 * The answer, brought to the table: big words, the dish on a plate, and its slip tucked underneath.
 * With no dish yet, the covered dish waits in the same spot. `uncover` lifts the cover off the plate.
 */
export function Served({ title, dish, uncover = false, children }: { title: string; dish?: Dish; uncover?: boolean; children?: ReactNode }) {
  const photo = dish && photoOf(dish);
  return (
    <section className="served">
      <div className="flex items-start justify-between">
        {dish
          ? <h1 className={`served-title ${uncover ? "" : "served-long"}`}>{title}</h1>
          : <h1 className="mt-3"><span role="status">{title}</span></h1>}
        <div className="served-spot" key={dish?.id}>
          {!dish && <PeekingDish className="peek-wait" />}
          {dish && (
            <div className={`enamel ${uncover ? "plate-up" : ""}`}>
              {photo ? <img src={photo.src} alt="" width={400} height={400} /> : <Plate dish={dish} size="100%" />}
            </div>
          )}
          {dish && uncover && <Cover className="cover-off" />}
        </div>
      </div>
      {children}
    </section>
  );
}
