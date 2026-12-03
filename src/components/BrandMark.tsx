export function BrandMark({
  size = "md",
  as: Tag = "div",
}: {
  size?: "sm" | "md" | "lg" | "hero";
  as?: "div" | "span" | "h1";
}) {
  const sizes = {
    sm: "text-lg tracking-tight",
    md: "text-2xl tracking-tight",
    lg: "text-4xl tracking-tighter sm:text-5xl",
    hero: "text-5xl tracking-tighter sm:text-7xl md:text-8xl",
  };

  return (
    <Tag className={`font-display font-bold ${sizes[size]}`}>
      <span className="text-[var(--cream)]">first</span>
      <span className="text-[var(--lime)]">offer</span>
    </Tag>
  );
}
