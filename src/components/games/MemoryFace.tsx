import type { ComponentType, SVGProps } from "react";

import { CategoryArt } from "@/components/CategoryArt";
import {
  BookmarkIcon,
  ClockIcon,
  FlameIcon,
  FlowerIcon,
  SparklesIcon,
} from "@/components/Icons";
import type { MemoryFaceId } from "@/lib/games/memory";
import type { Category } from "@/types/activity";

type FaceArt =
  | { tone: Category; icon?: undefined }
  | { tone: Category; icon: ComponentType<SVGProps<SVGSVGElement>> };

/** Faces without an icon use the drawing that belongs to their tone. */
const FACES: Record<MemoryFaceId, FaceArt> = {
  pencil: { tone: "create" },
  book: { tone: "learn" },
  ball: { tone: "move" },
  chat: { tone: "connect" },
  plane: { tone: "explore" },
  cup: { tone: "relax" },
  heart: { tone: "help" },
  flower: { tone: "relax", icon: FlowerIcon },
  flame: { tone: "learn", icon: FlameIcon },
  clock: { tone: "connect", icon: ClockIcon },
  bookmark: { tone: "move", icon: BookmarkIcon },
  sparkles: { tone: "explore", icon: SparklesIcon },
};

export function memoryFaceTone(face: MemoryFaceId): Category {
  return FACES[face].tone;
}

/** Decorative; the card's label always names the picture. */
export function MemoryFace({ face }: { face: MemoryFaceId }) {
  const { tone, icon: Icon } = FACES[face];
  return Icon ? (
    <Icon className="h-3/4 w-3/4 fill-action text-tone-ink" />
  ) : (
    <CategoryArt category={tone} className="h-2/3 w-2/3" />
  );
}
