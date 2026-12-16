/** Non-uniform stagger delays (ms) for children of a reveal: 0, 50, 110, 160, 230... */
export const stagger = (i: number) =>
  ({
    ["--i" as string]: [0, 50, 110, 160, 230, 280, 340, 390][Math.min(i, 7)],
  }) as React.CSSProperties;
