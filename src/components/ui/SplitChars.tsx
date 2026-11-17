import { cn } from "@/lib/math";

interface SplitCharsProps {
  text: string;
  className?: string;
  charClassName?: string;
}

/**
 * Renders text as word masks + individual characters for GSAP split reveals.
 * Pure markup (SSR-friendly, no DOM mutation): the readable string is exposed
 * once through a visually-hidden span, the animated glyphs are aria-hidden.
 */
export function SplitChars({ text, className, charClassName }: SplitCharsProps) {
  const words = text.split(" ");
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wi) => (
          <span key={`${word}-${wi}`}>
            <span className="split-word">
              {Array.from(word).map((char, ci) => (
                <span key={ci} className={cn("split-char", charClassName)}>
                  {char}
                </span>
              ))}
            </span>
            {wi < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </span>
  );
}
