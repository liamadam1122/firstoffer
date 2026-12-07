export function BrandMark({
  size = "md",
  as: Tag = "div",
}: {
  size?: "sm" | "md" | "lg" | "hero";
  as?: "div" | "span" | "h1";
}) {
  const sizes = {
    sm: "text-[1.05rem]",
    md: "text-2xl",
    lg: "text-4xl sm:text-5xl",
    hero: "text-[2.7rem] leading-none sm:text-[3.8rem] lg:text-[4.4rem]",
  };

  return (
    <Tag className={`font-display font-semibold lowercase tracking-[-0.03em] ${sizes[size]}`}>
      <span className="text-[var(--ink)]">first</span>
      <span className="text-[var(--pop)]">offer</span>
    </Tag>
  );
}
