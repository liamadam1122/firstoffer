export function BrandMark({
  size = "md",
  as: Tag = "div",
}: {
  size?: "sm" | "md" | "lg" | "hero";
  as?: "div" | "span" | "h1";
}) {
  const sizes = {
    sm: "text-[1.2rem]",
    md: "text-2xl",
    lg: "text-4xl sm:text-5xl",
    hero: "text-[2.9rem] leading-none sm:text-[4.2rem] lg:text-[4.8rem]",
  };

  return (
    <Tag className={`font-display font-bold lowercase tracking-[-0.04em] ${sizes[size]}`}>
      <span className="text-[var(--ink)]">first</span>
      <span className="ml-[0.12em] inline-block -rotate-2 rounded-[0.22em] border-[0.06em] border-[var(--ink)] bg-[var(--pop)] px-[0.16em] pb-[0.04em] text-[var(--ink)] shadow-[0_0.07em_0_var(--ink)]">
        offer
      </span>
    </Tag>
  );
}
