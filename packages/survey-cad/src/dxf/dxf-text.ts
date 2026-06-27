/** Minimal ASCII DXF group-code writer. */
export class DxfTextBuilder {
  private lines: string[] = [];

  pair(code: number, value: string | number): this {
    this.lines.push(String(code), String(value));
    return this;
  }

  section(name: string): this {
    return this.pair(0, "SECTION").pair(2, name);
  }

  endSection(): this {
    return this.pair(0, "ENDSEC");
  }

  table(name: string, maxEntries: number): this {
    return this.pair(0, "TABLE").pair(2, name).pair(70, maxEntries);
  }

  endTable(): this {
    return this.pair(0, "ENDTAB");
  }

  toString(): string {
    return `${this.lines.join("\n")}\n`;
  }

  toArrayBuffer(): ArrayBuffer {
    return new TextEncoder().encode(this.toString()).buffer;
  }
}

export function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const rounded = Math.round(n * 1e6) / 1e6;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}
