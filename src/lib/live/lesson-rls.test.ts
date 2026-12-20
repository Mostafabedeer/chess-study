import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const initialSchema = readFileSync(
  new URL("../../../supabase/migrations/0001_init.sql", import.meta.url),
  "utf8",
);

test("student study and chapter reads are restricted to the authenticated assignee", () => {
  const assignmentPredicate = initialSchema.match(
    /create or replace function public\.is_assigned\(p_study uuid\)([\s\S]*?)\$\$;/i,
  );

  assert.ok(assignmentPredicate);
  assert.match(
    assignmentPredicate[1],
    /where study_id = p_study and student_id = auth\.uid\(\)/i,
  );
  assert.match(
    initialSchema,
    /create policy studies_student on public\.studies for select to authenticated using \(public\.is_assigned\(id\)\)/i,
  );
  assert.match(
    initialSchema,
    /create policy chapters_student on public\.chapters for select to authenticated using \(public\.is_assigned\(study_id\)\)/i,
  );
});