// Class-name joiner, usable from both server and client components.
export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");
