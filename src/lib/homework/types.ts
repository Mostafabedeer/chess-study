export type HomeworkItemType = "exercise" | "chapter";

export interface HomeworkItemSelection {
  id?: string;
  itemType: HomeworkItemType;
  exerciseId?: string;
  chapterId?: string;
  title: string;
  subtitle?: string;
  hasActivity?: boolean;
}

export interface HomeworkSaveInput {
  homeworkId?: string | null;
  title: string;
  instructions: string;
  dueAt: string | null;
  dueTimezone: string;
  items: {
    id?: string;
    item_type: HomeworkItemType;
    exercise_id?: string;
    chapter_id?: string;
  }[];
  studentIds: string[];
  assign: boolean;
  confirmRemoveAttempted?: boolean;
}