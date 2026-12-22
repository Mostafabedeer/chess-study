"use client";

import { useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import Button, { ButtonLink } from "@/src/components/ui/Button";
import Card from "@/src/components/ui/Card";
import Dialog from "@/src/components/ui/Dialog";
import Field from "@/src/components/ui/Field";
import Pill from "@/src/components/ui/Pill";
import {
  formatHomeworkDueDate,
  getBrowserTimeZone,
  getLocalDateTime,
  localDateTimeToUtc,
} from "@/src/lib/homework/dates";
import type {
  HomeworkItemSelection,
  HomeworkSaveInput,
} from "@/src/lib/homework/types";
import { saveHomeworkAction } from "@/src/lib/data/homework-actions";

interface HomeworkEditorData {
  homework: {
    id: string;
    title: string;
    instructions: string;
    dueAt: string | null;
    dueTimezone: string;
    isDraft: boolean;
  } | null;
  items: HomeworkItemSelection[];
  exercises: {
    id: string;
    title: string;
    question: string;
    tags: string[];
    difficulty: number;
  }[];
  chapters: {
    id: string;
    title: string;
    studyId: string;
    studyTitle: string;
  }[];
  students: {
    id: string;
    name: string;
    hasStarted: boolean;
    alreadyAssigned: boolean;
  }[];
  selectedStudentIds: string[];
  isDemo: boolean;
}

type Picker = "exercises" | "chapters" | null;
type SaveIntent = "assign" | "draft";

export default function HomeworkEditor({ data }: { data: HomeworkEditorData }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const isEditing = Boolean(data.homework);
  const isAssigned = Boolean(data.homework && !data.homework.isDraft);
  const [items, setItems] = useState(data.items);
  const [selectedStudentIds, setSelectedStudentIds] = useState(
    () => new Set(data.selectedStudentIds),
  );
  const [timeZone] = useState(data.homework?.dueTimezone ?? getBrowserTimeZone());
  const initialLocalDateTime = getLocalDateTime(data.homework?.dueAt ?? null, timeZone);
  const [dueDate, setDueDate] = useState(initialLocalDateTime.date);
  const [dueTime, setDueTime] = useState(initialLocalDateTime.time);
  const [picker, setPicker] = useState<Picker>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [confirmationCount, setConfirmationCount] = useState<number | null>(null);
  const [confirmationInput, setConfirmationInput] = useState<HomeworkSaveInput | null>(null);
  const [isPending, startTransition] = useTransition();
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);


  const exerciseCount = items.filter((item) => item.itemType === "exercise").length;
  const chapterCount = items.length - exerciseCount;
  const estimatedMinutes = exerciseCount + chapterCount * 3;
  const selectedCount = selectedStudentIds.size;
  const dueAt = dueDate && dueTime
    ? localDateTimeToUtc(dueDate, dueTime, timeZone)
    : null;
  const previewDueDate = dueAt ? formatHomeworkDueDate(dueAt, timeZone) : "Choose a due date and time";
  const existingExerciseIds = useMemo(
    () => new Set(items.flatMap((item) => item.exerciseId ? [item.exerciseId] : [])),
    [items],
  );
  const existingChapterIds = useMemo(
    () => new Set(items.flatMap((item) => item.chapterId ? [item.chapterId] : [])),
    [items],
  );
  const filteredExercises = data.exercises.filter((exercise) =>
    `${exercise.title} ${exercise.question} ${exercise.tags.join(" ")}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()),
  );
  const filteredChapters = data.chapters.filter((chapter) =>
    `${chapter.studyTitle} ${chapter.title}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()),
  );
  const chaptersByStudy = new Map<string, typeof filteredChapters>();
  for (const chapter of filteredChapters) {
    chaptersByStudy.set(chapter.studyId, [
      ...(chaptersByStudy.get(chapter.studyId) ?? []),
      chapter,
    ]);
  }
  const allStudentsSelected = data.students.length > 0 &&
    data.students.every((student) => selectedStudentIds.has(student.id));

  function toggleStudent(studentId: string) {
    setSelectedStudentIds((current) => {
      const next = new Set(current);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
  }

  function toggleAllStudents() {
    setSelectedStudentIds((current) => {
      const next = new Set(current);
      const shouldSelectAll = data.students.some((student) => !next.has(student.id));
      for (const student of data.students) {
        if (shouldSelectAll) next.add(student.id);
        else if (!data.isDemo || !student.alreadyAssigned) next.delete(student.id);
      }
      return next;
    });
  }

  function addExercise(exerciseId: string) {
    const exercise = data.exercises.find((choice) => choice.id === exerciseId);
    if (!exercise || existingExerciseIds.has(exerciseId)) return;
    setItems((current) => [...current, {
      itemType: "exercise",
      exerciseId,
      title: exercise.title,
    }]);
  }

  function addChapter(chapterId: string) {
    const chapter = data.chapters.find((choice) => choice.id === chapterId);
    if (!chapter || existingChapterIds.has(chapterId)) return;
    setItems((current) => [...current, {
      itemType: "chapter",
      chapterId,
      title: chapter.title,
      subtitle: chapter.studyTitle,
    }]);
  }

  function removeItem(index: number) {
    setItems((current) => current.filter((_, currentIndex) => currentIndex !== index));
  }

  function moveItem(from: number, to: number) {
    setItems((current) => {
      if (to < 0 || to >= current.length || from < 0 || from >= current.length) return current;
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  function buildInput(intent: SaveIntent): HomeworkSaveInput | null {
    const form = formRef.current;
    if (!form) return null;
    const values = new FormData(form);
    const title = String(values.get("title") ?? "").trim();
    const instructions = String(values.get("instructions") ?? "").trim();
    const shouldAssign = intent === "assign";
    if (!title || title.length > 160) {
      setError("Enter a title of 1 to 160 characters.");
      return null;
    }
    if (instructions.length > 4000) {
      setError("Instructions must be 4000 characters or fewer.");
      return null;
    }
    if (shouldAssign && (!dueDate || !dueTime || !dueAt)) {
      setError("Choose a valid due date and time before assigning.");
      return null;
    }
    if (shouldAssign && items.length === 0) {
      setError("Add at least one exercise or chapter before assigning.");
      return null;
    }
    if (shouldAssign && selectedCount === 0) {
      setError("Choose at least one student before assigning.");
      return null;
    }

    return {
      homeworkId: data.homework?.id ?? null,
      title,
      instructions,
      dueAt,
      dueTimezone: timeZone,
      items: items.map((item) => ({
        ...(item.id ? { id: item.id } : {}),
        item_type: item.itemType,
        ...(item.exerciseId ? { exercise_id: item.exerciseId } : {}),
        ...(item.chapterId ? { chapter_id: item.chapterId } : {}),
      })),
      studentIds: [...selectedStudentIds],
      assign: shouldAssign,
    };
  }

  function saveInput(input: HomeworkSaveInput, intent: SaveIntent, confirmRemoveAttempted: boolean) {
    setConfirmationCount(null);
    setConfirmationInput(null);
    startTransition(async () => {
      const result = await saveHomeworkAction({ ...input, confirmRemoveAttempted });
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.confirmationCount) {
        setConfirmationCount(result.confirmationCount);
        setConfirmationInput(input);
        return;
      }
      if (result.id) {
        router.push(intent === "assign" ? `/homework/${result.id}` : `/homework/${result.id}/edit`);
      }
    });
  }

  function submitHomework(intent: SaveIntent) {
    setError("");
    const input = buildInput(intent);
    if (!input) return;
    saveInput(input, intent, false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    submitHomework(submitter?.value === "draft" ? "draft" : "assign");
  }

  function confirmRemoval() {
    if (!confirmationInput) return;
    saveInput(confirmationInput, confirmationInput.assign ? "assign" : "draft", true);
  }

  const timeZoneName = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone,
        timeZoneName: "short",
      }).formatToParts(new Date()).find((part) => part.type === "timeZoneName")?.value ?? timeZone;
    } catch {
      return timeZone;
    }
  }, [timeZone]);

  return (
    <main className="homework-editor-page">
      <Breadcrumbs items={[
        { label: "Homework", href: "/homework" },
        { label: isEditing ? "Edit homework" : "New homework" },
      ]} />
      <h1 className="homework-page-title">{isEditing ? "Edit homework" : "New homework"}</h1>

      <form ref={formRef} onSubmit={handleSubmit} className="homework-editor-grid">
        <div className="homework-editor-main">
          <Card className="homework-form-section">
            <h2>Details</h2>
            <Field
              label="Title"
              inputProps={{
                name: "title",
                maxLength: 160,
                required: true,
                defaultValue: data.homework?.title ?? "",
                placeholder: "e.g. Tactics for next lesson",
              }}
            />
            <Field
              label="Instructions for the student"
              as="textarea"
              textareaProps={{
                name: "instructions",
                maxLength: 4000,
                defaultValue: data.homework?.instructions ?? "",
                placeholder: "Add a note about this homework",
              }}
            />
            <div className="homework-due-fields">
              <Field
                label="Due date"
                inputProps={{
                  type: "date",
                  value: dueDate,
                  onChange: (event) => setDueDate(event.target.value),
                }}
              />
              <Field
                label="Time"
                inputProps={{
                  type: "time",
                  value: dueTime,
                  onChange: (event) => setDueTime(event.target.value),
                }}
              />
            </div>
            <p className="homework-timezone-note" suppressHydrationWarning>
              Times use {timeZone} ({timeZoneName}) and are stored in UTC.
            </p>
          </Card>

          <Card className="homework-form-section">
            <div className="homework-section-heading">
              <h2>What to do</h2>
              <div className="homework-section-actions">
                <Button type="button" variant="secondary" onClick={() => { setPicker("exercises"); setSearch(""); }}>
                  <span aria-hidden="true">＋</span> Add exercises
                </Button>
                <Button type="button" variant="secondary" onClick={() => { setPicker("chapters"); setSearch(""); }}>
                  <span aria-hidden="true">＋</span> Add chapter
                </Button>
              </div>
            </div>
            {items.length > 0 ? (
              <ol className="homework-item-list" aria-label="Homework items in order">
                {items.map((item, index) => (
                  <li
                    key={item.id ?? `${item.itemType}-${item.exerciseId ?? item.chapterId}`}
                    className="homework-item-row"
                    draggable
                    onDragStart={() => setDraggedIndex(index)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => {
                      if (draggedIndex !== null) moveItem(draggedIndex, index);
                      setDraggedIndex(null);
                    }}
                    onDragEnd={() => setDraggedIndex(null)}
                  >
                    <span className="homework-item-grip" aria-hidden="true">⠿</span>
                    <Pill>{item.itemType === "exercise" ? "Exercise" : "Chapter"}</Pill>
                    <div className="homework-item-title">
                      <strong>{item.title}</strong>
                      {item.subtitle && <span>{item.subtitle}</span>}
                    </div>
                    <div className="homework-item-controls">
                      <button
                        type="button"
                        className="homework-reorder-button"
                        disabled={index === 0}
                        aria-label={`Move ${item.title} up`}
                        onClick={() => moveItem(index, index - 1)}
                      >↑</button>
                      <button
                        type="button"
                        className="homework-reorder-button"
                        disabled={index === items.length - 1}
                        aria-label={`Move ${item.title} down`}
                        onClick={() => moveItem(index, index + 1)}
                      >↓</button>
                      {!(data.isDemo && item.id) && (
                        <button
                          type="button"
                          className="homework-remove-item"
                          aria-label={`Remove ${item.title}`}
                          onClick={() => removeItem(index)}
                        >×</button>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="homework-list-empty">Add exercises or chapters to get started.</p>
            )}
          </Card>

          <Card className="homework-form-section">
            <div className="homework-section-heading">
              <div>
                <h2>Who gets it</h2>
                <p>Choose any or all students who have joined your coach account.</p>
              </div>
            </div>
            {data.students.length ? (
              <ul className="homework-student-picker-list">
                <li>
                  <label className="homework-student-choice">
                    <input
                      type="checkbox"
                      checked={allStudentsSelected}
                      disabled={isPending}
                      onChange={toggleAllStudents}
                    />
                    <span className="homework-student-choice__name">Select all students</span>
                  </label>
                </li>
                {data.students.map((student) => {
                  const checked = selectedStudentIds.has(student.id);
                  const cannotRemove = data.isDemo && student.alreadyAssigned;
                  return (
                    <li key={student.id}>
                      <label className="homework-student-choice">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={cannotRemove || isPending}
                          onChange={() => toggleStudent(student.id)}
                        />
                        <span className="homework-student-choice__name">{student.name}</span>
                        {student.hasStarted && <span className="homework-student-choice__meta">Already started</span>}
                      </label>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="homework-list-empty">
                No students have joined your coach account yet. Invite them from Students; after they accept, they will appear here to choose for homework.{" "}
                <ButtonLink href="/students" variant="secondary" size="40">
                  Manage students
                </ButtonLink>
              </p>
            )}
          </Card>
        </div>

        <aside className="homework-editor-aside">
          <Card className="homework-summary-card">
            <h2>Summary</h2>
            <dl>
              <div><dt>Exercises</dt><dd>{exerciseCount}</dd></div>
              <div><dt>Chapters to review</dt><dd>{chapterCount}</dd></div>
              <div><dt>Estimated time</dt><dd>about {estimatedMinutes} min</dd></div>
              <div><dt>Students</dt><dd>{selectedCount}</dd></div>
              <div><dt>Due</dt><dd>{previewDueDate}</dd></div>
            </dl>
            {error && <p className="homework-error" role="alert">{error}</p>}
            {confirmationCount !== null && (
              <div className="homework-confirm-removal" role="alert">
                <p>
                  Removing these {confirmationCount} item{confirmationCount === 1 ? "" : "s"} will permanently remove related student attempts or chapter reviews.
                </p>
                <Button type="button" variant="danger" disabled={isPending} onClick={confirmRemoval}>
                  {isPending ? "Saving…" : "Confirm removal and save"}
                </Button>
                <Button type="button" variant="ghost" onClick={() => { setConfirmationCount(null); setConfirmationInput(null); }}>
                  Keep the items
                </Button>
              </div>
            )}
            <Button
              type="submit"
              name="intent"
              value="assign"
              disabled={isPending}
              className="homework-submit-button"
            >
              {isPending ? "Saving…" : isAssigned ? "Save changes" : "Assign homework"}
            </Button>
            {!isAssigned && (
              <Button
                type="submit"
                name="intent"
                value="draft"
                variant="ghost"
                disabled={isPending}
                className="homework-submit-button"
              >
                Save as draft
              </Button>
            )}
            {isAssigned && <p className="homework-summary-note">Students are notified when homework is first assigned. Reminder emails are not sent yet.</p>}
          </Card>
        </aside>
      </form>

      <Dialog
        open={picker !== null}
        onOpenChange={(open) => { if (!open) setPicker(null); }}
        title={picker === "chapters" ? "Add chapter" : "Add exercises"}
        className="homework-picker-dialog"
      >
        <div className="homework-picker-content">
          <Field
            label={picker === "chapters" ? "Search chapters" : "Search exercises"}
            inputProps={{
              type: "search",
              value: search,
              onChange: (event) => setSearch(event.target.value),
              placeholder: picker === "chapters" ? "Search study or chapter" : "Search title, question or tag",
            }}
          />
          {picker === "chapters" ? (
            <div className="homework-picker-list">
              {[...chaptersByStudy.entries()].map(([studyId, chapters]) => (
                <section key={studyId} className="homework-picker-group">
                  <h3>{chapters[0]?.studyTitle}</h3>
                  {chapters.map((chapter) => {
                    const checked = existingChapterIds.has(chapter.id);
                    return (
                      <label key={chapter.id} className="homework-picker-option">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={checked}
                          onChange={() => addChapter(chapter.id)}
                        />
                        <span>{chapter.title}</span>
                        {checked && <span className="homework-picker-added">Added</span>}
                      </label>
                    );
                  })}
                </section>
              ))}
              {filteredChapters.length === 0 && <p className="homework-list-empty">No matching chapters.</p>}
            </div>
          ) : (
            <div className="homework-picker-list">
              {filteredExercises.map((exercise) => {
                const checked = existingExerciseIds.has(exercise.id);
                return (
                  <label key={exercise.id} className="homework-picker-option">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={checked}
                      onChange={() => addExercise(exercise.id)}
                    />
                    <span className="homework-picker-exercise">
                      <strong>{exercise.title}</strong>
                      <span>{exercise.tags.length ? exercise.tags.join(" · ") : exercise.question}</span>
                    </span>
                    {checked && <span className="homework-picker-added">Added</span>}
                  </label>
                );
              })}
              {filteredExercises.length === 0 && <p className="homework-list-empty">No matching exercises.</p>}
            </div>
          )}
          <div className="homework-picker-footer">
            <Button type="button" variant="secondary" onClick={() => setPicker(null)}>Done</Button>
          </div>
        </div>
      </Dialog>
    </main>
  );
}