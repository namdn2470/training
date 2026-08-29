export type QueryKeySegment = string | number | boolean | null | QueryKeyRecord;
export interface QueryKeyRecord {
  readonly [key: string]: QueryKeySegment | undefined;
}
export type QueryKey = readonly QueryKeySegment[];
