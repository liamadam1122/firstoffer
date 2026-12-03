export function BrandMark({
  size = "md",
  as: Tag = "div",
}: {
  size?: "sm" | "md" | "lg" | "hero";
  as?: "div" | "span" | "h1";
}) {
  const sizes = {
    sm: "text-[1.05rem] tracking-tight",
    md: "text-2xl tracking-tight",
    lg: "text-4xl tracking-tight sm:text-5xl",
    hero: "text-[2.75rem] tracking-tight sm:text-6xl md:text-7xl",
  };

  return (
    <Tag className={`font-display font-bold ${sizes[size]}`}>
      <span className="text-[var(--cream)]">first</span>
      <span className="text-[var(--lime)]">offer</span>
    </Tag>
  );
}
