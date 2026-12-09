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
    hero: "text-[2.9rem] leading-none sm:text-[4.2rem] lg:text-[4.8rem]",
  };

  return (
    <Tag className={`font-display font-bold lowercase tracking-[-0.04em] ${sizes[size]}`}>
      <span className="text-[var(--ink)]">first</span>
      <span className="ml-1 rounded-[0.2em] bg-[var(--pop)] px-[0.18em] text-[var(--ink)]">
        offer
      </span>
    </Tag>
  );
}
