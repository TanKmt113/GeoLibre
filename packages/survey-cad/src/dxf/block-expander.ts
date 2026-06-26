import type { IBlock, IEntity, IInsertEntity, IPoint } from "dxf-parser";
import type { ImportWarning } from "../types.js";

export interface BlockExpandOptions {
  expandBlocks?: boolean;
}

/** Expand INSERT entities using block definitions (single level; nested via recursion). */
export function expandBlockInserts(
  entities: IEntity[],
  blocks: Record<string, IBlock>,
  options: BlockExpandOptions,
): { entities: IEntity[]; warnings: ImportWarning[] } {
  if (options.expandBlocks === false) {
    return { entities, warnings: [] };
  }

  const warnings: ImportWarning[] = [];
  const out: IEntity[] = [];

  for (const entity of entities) {
    if (entity.type !== "INSERT") {
      out.push(entity);
      continue;
    }
    const insert = entity as IInsertEntity;
    const block = blocks[insert.name];
    if (!block?.entities?.length) {
      warnings.push({
        code: "BLOCK_NOT_FOUND",
        entityType: "INSERT",
        message: `Block "${insert.name}" not found or empty`,
      });
      continue;
    }
    for (const child of block.entities) {
      const transformed = transformEntity(child, insert);
      if (transformed) out.push(transformed);
    }
  }

  return { entities: out, warnings };
}

function transformEntity(entity: IEntity, insert: IInsertEntity): IEntity | null {
  const cos = Math.cos(insert.rotation ?? 0);
  const sin = Math.sin(insert.rotation ?? 0);
  const sx = insert.xScale ?? 1;
  const sy = insert.yScale ?? 1;
  const ox = insert.position.x;
  const oy = insert.position.y;

  const mapPoint = (p: IPoint): IPoint => ({
    x: ox + (p.x * sx * cos - p.y * sy * sin),
    y: oy + (p.x * sx * sin + p.y * sy * cos),
    z: (p.z ?? 0) + (insert.position.z ?? 0),
  });

  const clone = { ...entity } as IEntity & Record<string, unknown>;

  if (entity.type === "LINE") {
    const line = clone as { vertices: IPoint[] };
    line.vertices = line.vertices.map(mapPoint);
    return clone;
  }
  if (entity.type === "LWPOLYLINE" || entity.type === "POLYLINE") {
    const pl = clone as { vertices: IPoint[] };
    pl.vertices = pl.vertices.map(mapPoint);
    return clone;
  }
  if (entity.type === "POINT") {
    const pt = clone as { position: IPoint };
    pt.position = mapPoint(pt.position);
    return clone;
  }
  if (entity.type === "CIRCLE") {
    const c = clone as { center: IPoint; radius: number };
    c.center = mapPoint(c.center);
    c.radius = c.radius * Math.max(Math.abs(sx), Math.abs(sy));
    return clone;
  }
  if (entity.type === "TEXT" || entity.type === "MTEXT") {
    const t = clone as { startPoint?: IPoint; position?: IPoint };
    if (t.startPoint) t.startPoint = mapPoint(t.startPoint);
    if (t.position) t.position = mapPoint(t.position);
    return clone;
  }

  return null;
}
