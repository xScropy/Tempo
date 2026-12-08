import { useEffect, useRef, useState } from "react";
import { cx } from "./ui";

type Size = "xl" | "md";

/** Card size in px: [width, height, font size]. Long clocks ("1:05:00") get narrower cards so they still fit. */
function dims(size: Size, chars: number): [number, number, number] {
  if (size === "md") return chars > 5 ? [22, 34, 24] : [28, 42, 30];
  return chars > 5 ? [36, 56, 40] : [48, 72, 52];
}

function Half({ pos, value, className }: { pos: "top" | "bottom"; value: string; className?: string }) {
  return (
    <div className={cx("flip-half", pos, className)}>
      <span>{value}</span>
    </div>
  );
}

/** One digit card. When the digit changes, the old top half folds down to reveal the new one, like a paper flip clock. */
function FlipDigit({ value }: { value: string }) {
  const [cur, setCur] = useState(value);
  const [prev, setPrev] = useState<string | null>(null);
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    if (value === cur) return;
    setPrev(cur);
    setCur(value);
    setTurn((n) => n + 1);
  }, [value, cur]);

  return (
    <div className="flip-card" aria-hidden>
      <Half pos="top" value={cur} />
      <Half pos="bottom" value={prev ?? cur} />
      {prev != null && (
        <>
          <Half key={`t${turn}`} pos="top" value={prev} className="flip-flap-top" />
          <Half key={`b${turn}`} pos="bottom" value={cur} className="flip-flap-bottom" />
          <FlapDone turn={turn} onDone={() => setPrev(null)} />
        </>
      )}
    </div>
  );
}

/** Clears the animation state once both flaps have run (600 ms; instant under reduced motion). */
function FlapDone({ turn, onDone }: { turn: number; onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const id = setTimeout(() => done.current(), 620);
    return () => clearTimeout(id);
  }, [turn]);
  return null;
}

/** A "25:00"-style clock drawn as flip cards. */
export function FlipClock({ value, size = "xl", dim, className }: { value: string; size?: Size; dim?: boolean; className?: string }) {
  const chars = value.split("");
  const [w, h, fs] = dims(size, chars.length);
  return (
    <div
      dir="ltr"
      className={cx("flip-clock tabular inline-flex items-center", dim && "opacity-55", className)}
      style={{ ["--fw" as string]: `${w}px`, ["--fh" as string]: `${h}px`, ["--fs" as string]: `${fs}px`, gap: size === "md" ? 3 : 5 }}
    >
      <span className="sr-only">{value}</span>
      {chars.map((c, i) =>
        /\d/.test(c) ? <FlipDigit key={chars.length - i} value={c} /> : <span key={`s${i}`} className="flip-sep" aria-hidden>{c}</span>,
      )}
    </div>
  );
}
