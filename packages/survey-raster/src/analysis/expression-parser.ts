export type ExprNode =
  | { kind: "number"; value: number }
  | { kind: "band"; index: number }
  | { kind: "binary"; op: "+" | "-" | "*" | "/"; left: ExprNode; right: ExprNode }
  | { kind: "unary"; op: "-"; arg: ExprNode };

const ALLOWED = /^[0-9+\-*/().band\s]+$/i;

/** Parse a sandboxed raster expression (no eval). Supports band(n), + - * / and literals. */
export function parseRasterExpression(expression: string): ExprNode {
  const trimmed = expression.trim();
  if (!trimmed) throw new Error("Empty expression");
  if (!ALLOWED.test(trimmed)) {
    throw new Error("Expression contains disallowed characters");
  }
  let pos = 0;
  const src = trimmed.replace(/\s+/g, "");

  function peek(): string {
    return src[pos] ?? "";
  }
  function consume(): string {
    return src[pos++] ?? "";
  }

  function parsePrimary(): ExprNode {
    if (peek() === "(") {
      consume();
      const inner = parseAddSub();
      if (consume() !== ")") throw new Error("Expected ')'");
      return inner;
    }
    if (src.slice(pos, pos + 4).toLowerCase() === "band") {
      pos += 4;
      if (consume() !== "(") throw new Error("band() expected");
      const digits = readNumber();
      if (consume() !== ")") throw new Error("band() expected ')'");
      return { kind: "band", index: Math.max(0, Math.floor(digits)) };
    }
    if (peek() === "-") {
      consume();
      return { kind: "unary", op: "-", arg: parsePrimary() };
    }
    const n = readNumber();
    return { kind: "number", value: n };
  }

  function readNumber(): number {
    const start = pos;
    while (/[0-9.]/.test(peek())) consume();
    const raw = src.slice(start, pos);
    const n = Number(raw);
    if (!Number.isFinite(n)) throw new Error(`Invalid number: ${raw}`);
    return n;
  }

  function parseMulDiv(): ExprNode {
    let node = parsePrimary();
    while (peek() === "*" || peek() === "/") {
      const op = consume() as "*" | "/";
      node = { kind: "binary", op, left: node, right: parsePrimary() };
    }
    return node;
  }

  function parseAddSub(): ExprNode {
    let node = parseMulDiv();
    while (peek() === "+" || peek() === "-") {
      const op = consume() as "+" | "-";
      node = { kind: "binary", op, left: node, right: parseMulDiv() };
    }
    return node;
  }

  const ast = parseAddSub();
  if (pos < src.length) throw new Error("Unexpected trailing input");
  return ast;
}

export function evaluateExpression(
  node: ExprNode,
  bands: Float32Array[],
  pixel: number,
  nodata?: number,
): number {
  switch (node.kind) {
    case "number":
      return node.value;
    case "band": {
      const v = bands[node.index]?.[pixel];
      if (v == null || !Number.isFinite(v)) return NaN;
      if (nodata != null && v === nodata) return NaN;
      return v;
    }
    case "unary":
      return -evaluateExpression(node.arg, bands, pixel, nodata);
    case "binary": {
      const a = evaluateExpression(node.left, bands, pixel, nodata);
      const b = evaluateExpression(node.right, bands, pixel, nodata);
      if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
      switch (node.op) {
        case "+":
          return a + b;
        case "-":
          return a - b;
        case "*":
          return a * b;
        case "/":
          return b === 0 ? NaN : a / b;
        default:
          return NaN;
      }
    }
    default:
      return NaN;
  }
}

export function rasterFromExpression(
  node: ExprNode,
  bands: Float32Array[],
  pixels: number,
  nodata?: number,
): Float32Array {
  const out = new Float32Array(pixels);
  for (let i = 0; i < pixels; i++) {
    out[i] = evaluateExpression(node, bands, i, nodata);
  }
  return out;
}
