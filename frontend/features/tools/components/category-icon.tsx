import {
  Binary,
  Braces,
  Clock,
  Coffee,
  Database,
  Globe,
  Leaf,
  Network,
  ShieldCheck,
  Type,
  type LucideIcon,
} from "lucide-react";
import type { ToolCategoryId } from "../registry";

const icons: Record<ToolCategoryId, LucideIcon> = {
  json: Braces,
  api: Globe,
  java: Coffee,
  "spring-boot": Leaf,
  sql: Database,
  microservices: Network,
  encoding: Binary,
  text: Type,
  security: ShieldCheck,
  "date-time": Clock,
};

export function CategoryIcon({ id, className }: { id: ToolCategoryId; className?: string }) {
  const Icon = icons[id];
  return <Icon className={className} aria-hidden="true" />;
}
