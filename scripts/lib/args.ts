export interface Args {
  _: string[];
  flags: Record<string, string | true>;
}

/** Analizador mínimo: `--clave valor`, `--clave=valor`, `--bandera`. */
export function parseArgs(argv: string[], boolFlags: string[] = []): Args {
  const out: Args = { _: [], flags: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      if (eq > 0) {
        out.flags[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const key = a.slice(2);
        const next = argv[i + 1];
        if (boolFlags.includes(key) || next === undefined || next.startsWith("--")) out.flags[key] = true;
        else {
          out.flags[key] = next;
          i++;
        }
      }
    } else out._.push(a);
  }
  return out;
}

export function flagStr(a: Args, k: string, def?: string): string | undefined {
  const v = a.flags[k];
  return typeof v === "string" ? v : def;
}

export function flagNum(a: Args, k: string, def: number): number {
  const v = a.flags[k];
  if (typeof v !== "string") return def;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`--${k} debe ser un número`);
  return n;
}
