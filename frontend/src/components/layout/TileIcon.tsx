import {
  Award,
  Axe,
  BookMarked,
  BookOpen,
  Calendar,
  ClipboardCheck,
  Code2,
  Dices,
  NotebookPen,
  Package,
  Settings,
  Skull,
  User,
  Users,
} from "lucide-react";
import type { TileIconKey } from "@/lib/navigation";

interface TileIconProps {
  name: TileIconKey;
  className?: string;
}

export function TileIcon({ name, className = "h-12 w-12" }: TileIconProps) {
  switch (name) {
    case "axe":
      return <Axe className={className} strokeWidth={1.9} />;
    case "user":
      return <User className={className} strokeWidth={1.9} />;
    case "chest":
      return <Package className={className} strokeWidth={1.8} />;
    case "spellbook":
      return <BookMarked className={className} strokeWidth={1.8} />;
    case "feats":
      return <Award className={className} strokeWidth={1.9} />;
    case "calendar":
      return <Calendar className={className} strokeWidth={1.8} />;
    case "sheet":
      return <ClipboardCheck className={className} strokeWidth={1.8} />;
    case "d20":
      return <Dices className={className} strokeWidth={1.8} />;
    case "rules":
      return <BookOpen className={className} strokeWidth={1.8} />;
    case "notes":
      return <NotebookPen className={className} strokeWidth={1.8} />;
    case "bestiary":
      return <Skull className={className} strokeWidth={1.8} />;
    case "users":
      return <Users className={className} strokeWidth={1.9} />;
    case "code":
      return <Code2 className={className} strokeWidth={2} />;
    case "settings":
      return <Settings className={className} strokeWidth={1.8} />;
  }
}
