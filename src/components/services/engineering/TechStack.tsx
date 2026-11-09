import { techStack } from "@/content/services";
import { Reveal } from "@/components/motion/Reveal";

/** Technology stack grid. Lists the tools we build with; it does not imply partnerships. */
export function TechStack() {
  return (
    <Reveal className="grid gap-px overflow-hidden rounded-card border border-electric-400/20 bg-electric-400/20 sm:grid-cols-2 lg:grid-cols-3">
      {techStack.map((g) => (
        <div key={g.group} data-reveal className="bg-navy-900 p-6">
          <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-electric-300">{g.group}</h3>
          <ul className="mt-4 flex flex-wrap gap-2">
            {g.items.map((item) => (
              <li key={item} className="rounded-control border border-white/10 bg-white/3 px-2.5 py-1 font-mono text-[0.72rem] text-cream-100/85">
                {item}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Reveal>
  );
}
