import type { ProjectionDefinition } from "./types.js";

const STANDARD: ProjectionDefinition[] = [
  {
    id: "wgs84",
    label: "WGS 84",
    epsg: 4326,
    proj4: "+proj=longlat +datum=WGS84 +no_defs",
    ellipsoid: "WGS84",
    datum: "WGS84",
    zoneType: null,
  },
  {
    id: "web-mercator",
    label: "Web Mercator",
    epsg: 3857,
    proj4: "+proj=merc +a=6378137 +b=6378137 +lat_ts=0.0 +lon_0=0.0 +x_0=0.0 +y_0=0 +k=1.0 +units=m +nadgrids=@null +wktext +no_defs",
    ellipsoid: "WGS84",
    datum: "WGS84",
    zoneType: null,
  },
  {
    id: "utm-48n",
    label: "UTM zone 48N",
    epsg: 32648,
    proj4: "+proj=utm +zone=48 +datum=WGS84 +units=m +no_defs",
    ellipsoid: "WGS84",
    datum: "WGS84",
    zoneType: null,
  },
  {
    id: "utm-49n",
    label: "UTM zone 49N",
    epsg: 32649,
    proj4: "+proj=utm +zone=49 +datum=WGS84 +units=m +no_defs",
    ellipsoid: "WGS84",
    datum: "WGS84",
    zoneType: null,
  },
];

/** In-memory projection catalog (VN-2000 + standard CRS). */
export class ProjectionRegistry {
  private defs = new Map<string, ProjectionDefinition>();

  constructor() {
    for (const def of STANDARD) this.register(def);
  }

  register(def: ProjectionDefinition): void {
    this.defs.set(def.id, def);
  }

  get(id: string): ProjectionDefinition | undefined {
    return this.defs.get(id);
  }

  list(filter?: {
    provinceCode?: string;
    zoneType?: "3" | "6";
  }): ProjectionDefinition[] {
    let rows = [...this.defs.values()];
    if (filter?.provinceCode) {
      rows = rows.filter((d) => d.provinceCode === filter.provinceCode);
    }
    if (filter?.zoneType) {
      rows = rows.filter((d) => d.zoneType === filter.zoneType);
    }
    return rows.sort((a, b) => a.label.localeCompare(b.label));
  }

  lookupFromEpsg(epsg: number): ProjectionDefinition | undefined {
    return [...this.defs.values()].find((d) => d.epsg === epsg);
  }

  lookupFromWkt(wkt: string): ProjectionDefinition | undefined {
    const norm = wkt.trim().toLowerCase();
    return [...this.defs.values()].find(
      (d) => d.wkt?.trim().toLowerCase() === norm,
    );
  }

  async loadBundle(zones: ProjectionDefinition[]): Promise<void> {
    for (const def of zones) this.register(def);
  }

  loadFromJson(zones: ProjectionDefinition[]): void {
    for (const def of zones) this.register(def);
  }

  /** Proj4 definition strings keyed by projection id (for workers). */
  getProj4Defs(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [id, def] of this.defs) {
      if (def.proj4) out[id] = def.proj4;
    }
    return out;
  }
}
