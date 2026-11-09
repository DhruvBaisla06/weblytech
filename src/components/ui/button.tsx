import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "ghost" | "light" | "text";
type Size = "sm" | "md" | "lg";

const base =
  "group/btn inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-control font-semibold uppercase tracking-[0.16em] transition-[background-color,color,border-color,box-shadow,transform] duration-300 ease-cinematic active:translate-y-px disabled:pointer-events-none disabled:opacity-50";

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[0.68rem]",
  md: "h-12 px-6 text-[0.72rem]",
  lg: "h-14 px-8 text-[0.76rem]",
};

const variants: Record<Variant, string> = {
  // Electric-blue "practical light": a lit edge and soft glow rather than a drop shadow.
  primary: "bg-electric-500 text-white shadow-practical hover:bg-electric-400",
  secondary: "border border-cream-50/25 bg-navy-950/30 text-cream-50 backdrop-blur-sm hover:border-cream-50/60 hover:bg-cream-50/5",
  ghost: "text-cream-50/80 hover:text-white",
  light: "bg-cream-50 text-navy-900 hover:bg-white",
  // Inline text link with an underline that draws on hover.
  text: "h-auto! px-0! text-white bg-[linear-gradient(currentColor,currentColor)] bg-size-[0%_1px] bg-bottom-left bg-no-repeat pb-1 hover:bg-size-[100%_1px] [transition:background-size_.4s_var(--ease-cinematic)]",
};

export function buttonClasses(variant: Variant = "primary", extra = "", size: Size = "md") {
  return `${base} ${sizes[size]} ${variants[variant]} ${extra}`;
}

type LinkButtonProps = ComponentProps<typeof Link> & { variant?: Variant; size?: Size };

export function LinkButton({ variant = "primary", size = "md", className = "", ...props }: LinkButtonProps) {
  return <Link className={buttonClasses(variant, className, size)} {...props} />;
}

type ButtonProps = ComponentProps<"button"> & { variant?: Variant; size?: Size };

export function Button({ variant = "primary", size = "md", className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, className, size)} {...props} />;
}

/** Arrow that nudges forward when its parent button is hovered. */
export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className={`h-3.5 w-3.5 transition-transform duration-300 group-hover/btn:translate-x-0.5 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
    >
      <path d="M2 8h11M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
