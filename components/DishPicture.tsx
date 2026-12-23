import { photoOf } from "@/lib/photos";
import type { Dish } from "@/lib/types";
import { Plate } from "./Plate";

/**
 * A real photo where we have one, otherwise the drawing. Only for choosing food: next to
 * a shop, our photo would look like that shop's own plate. Decorative, like the drawing.
 */
export function DishPicture({ dish, size }: { dish: Dish; size: number }) {
  const photo = photoOf(dish);
  if (!photo) return <Plate dish={dish} size={size} />;
  return <img src={photo.src} alt="" width={size} height={size} loading="lazy" className="flex-none self-start rounded-xl object-cover" style={{ width: size, height: size }} />;
}
