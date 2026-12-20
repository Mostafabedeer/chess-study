export interface ExerciseDbResult {
  data: unknown;
  error: { code?: string; message: string } | null;
}

export interface ExerciseDbQuery extends PromiseLike<ExerciseDbResult> {
  select(columns: string): ExerciseDbQuery;
  eq(column: string, value: unknown): ExerciseDbQuery;
  in(column: string, values: unknown[]): ExerciseDbQuery;
  order(column: string, options?: { ascending?: boolean }): ExerciseDbQuery;
  insert(values: Record<string, unknown>): ExerciseDbQuery;
  update(values: Record<string, unknown>): ExerciseDbQuery;
  upsert(values: Record<string, unknown>, options?: { onConflict?: string }): ExerciseDbQuery;
  delete(): ExerciseDbQuery;
  limit(count: number): ExerciseDbQuery;
  maybeSingle(): Promise<ExerciseDbResult>;
  single(): Promise<ExerciseDbResult>;
}

export interface ExerciseDbClient {
  from(table: string): ExerciseDbQuery;
}