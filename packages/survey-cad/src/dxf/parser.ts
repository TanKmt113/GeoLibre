import DxfParser, { type IDxf } from "dxf-parser";

export function parseDxfString(source: string): IDxf {
  const parser = new DxfParser();
  const dxf = parser.parseSync(source);
  if (!dxf) {
    throw new Error("DXF_PARSE_FAILED");
  }
  return dxf;
}

export function parseDxfBuffer(
  buffer: ArrayBuffer,
  encoding: "utf-8" | "auto" = "utf-8",
): IDxf {
  const text = decodeDxfText(buffer, encoding);
  return parseDxfString(text);
}

function decodeDxfText(buffer: ArrayBuffer, encoding: "utf-8" | "auto"): string {
  if (encoding === "utf-8") {
    return new TextDecoder("utf-8").decode(buffer);
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder("latin1").decode(buffer);
  }
}

export function getDxfVersion(dxf: IDxf): string {
  const ver = dxf.header.$ACADVER;
  return ver != null ? String(ver) : "unknown";
}

export function getDxfUnits(dxf: IDxf): string {
  const ins = dxf.header.$INSUNITS;
  if (ins === 6) return "metric";
  if (ins === 1) return "inches";
  if (ins === 4) return "millimeters";
  return "unknown";
}
