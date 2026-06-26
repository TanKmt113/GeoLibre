/** Future engine interfaces — Phase 1 stubs only. */

export interface DuckDBEngine {
  query(sql: string): Promise<unknown>;
}

export interface ProjEngine {
  transform(input: unknown): Promise<unknown>;
}

export interface GeometryEngine {
  buffer(geom: unknown, distance: number): Promise<unknown>;
}

export interface Vn2000Engine extends ProjEngine {
  toWgs84(coords: [number, number]): Promise<[number, number]>;
}

export class NotImplementedStub {
  constructor(private readonly name: string) {}

  private reject(): Promise<never> {
    return Promise.reject(
      new Error(`${this.name} is not implemented in Phase 1`),
    );
  }

  query = () => this.reject();
  transform = () => this.reject();
  buffer = () => this.reject();
  toWgs84 = () => this.reject();
}

export const engines = {
  duckdb: new NotImplementedStub("DuckDBEngine"),
  proj: new NotImplementedStub("ProjEngine"),
  geometry: new NotImplementedStub("GeometryEngine"),
  vn2000: new NotImplementedStub("Vn2000Engine"),
};
