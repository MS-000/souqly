import { Coffee, Footprints, Gem, Shirt, ShoppingBag, Smartphone, Sofa, Sparkles, Tag, type LucideProps } from "lucide-react";

const ICONS = {
  shirt: Shirt,
  footprints: Footprints,
  sparkles: Sparkles,
  smartphone: Smartphone,
  gem: Gem,
  "shopping-bag": ShoppingBag,
  coffee: Coffee,
  sofa: Sofa,
  tag: Tag,
};

export function CategoryIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = ICONS[name as keyof typeof ICONS] ?? Tag;
  return <Icon {...props} />;
}
