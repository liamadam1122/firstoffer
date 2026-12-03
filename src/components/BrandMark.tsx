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
    hero: "text-[3.1rem] sm:text-[4.5rem] lg:text-[5.25rem]",
  };

  return (
    <Tag className={`font-display font-extrabold lowercase ${sizes[size]}`}>
      <span className="text-[var(--cream)]">first</span>
      <span className="text-[var(--lime)]">offer</span>
    </Tag>
  );
}
