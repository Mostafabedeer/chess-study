"use client";

import { useState, type ReactNode } from "react";
import {
  Alert,
  Breadcrumbs,
  Button,
  ButtonLink,
  Card,
  ChapterList,
  Dialog,
  EmptyState,
  Field,
  MoveChip,
  PageHeader,
  Pill,
  ProgressBar,
  ProgressRing,
  SegmentedControl,
  Skeleton,
  Switch,
} from "@/src/components/ui";

const sampleChapters = [
  { number: 1, title: "The open Sicilian", meta: "28 moves", href: "/dev/ui", active: true },
  { number: 2, title: "Kingside plans and typical tactics", meta: "34 moves", href: "/dev/ui" },
  { number: 3, title: "Endgame themes", meta: "19 moves", href: "/dev/ui" },
];

export default function UiShowcase() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [engineEnabled, setEngineEnabled] = useState(false);
  const [selectedView, setSelectedView] = useState("Coach");

  return (
    <div className="ui-showcase">
      <PageHeader
        title="UI foundation"
        subtitle="Shared components and design tokens for the ChessStudy app."
      />

      <ShowcaseSection title="Buttons">
        <div className="ui-showcase__row">
          <Button size="40" leadingIcon={<span aria-hidden="true">＋</span>}>
            Primary · 40
          </Button>
          <Button variant="secondary" size="44">Secondary · 44</Button>
          <Button variant="ghost" size="46">Ghost · 46</Button>
          <Button variant="danger">Danger</Button>
          <ButtonLink href="/studies" variant="secondary">Link button</ButtonLink>
        </div>
      </ShowcaseSection>

      <ShowcaseSection title="Cards and category pills">
        <Card>
          <h2 className="text-card-title">A study card</h2>
          <p className="text-text-soft">Card surfaces use the shared midnight tokens.</p>
          <div className="ui-showcase__row">
            <Pill category="opening">Opening</Pill>
            <Pill category="middlegame">Middlegame</Pill>
            <Pill category="endgame">Endgame</Pill>
            <Pill category="strategy">Strategy</Pill>
            <Pill category="tactics">Tactics</Pill>
          </div>
        </Card>
      </ShowcaseSection>

      <ShowcaseSection title="Fields">
        <div className="grid gap-4 md:grid-cols-3">
          <Field
            label="Study title"
            inputProps={{ placeholder: "e.g. Sicilian Defence", type: "text" }}
          />
          <Field
            label="Category"
            as="select"
            selectProps={{ defaultValue: "opening" }}
          >
            <option value="opening">Opening</option>
            <option value="middlegame">Middlegame</option>
            <option value="endgame">Endgame</option>
          </Field>
          <Field
            label="Coach note"
            as="textarea"
            textareaProps={{ placeholder: "Add an explanation…", rows: 3 }}
          />
        </div>
      </ShowcaseSection>

      <ShowcaseSection title="Switch and segmented control">
        <div className="ui-showcase__row">
          <Switch
            checked={engineEnabled}
            onChange={(event) => setEngineEnabled(event.currentTarget.checked)}
            label={engineEnabled ? "On · Coach only" : "Off · Enable"}
          />
          <SegmentedControl
            label="Preview role"
            options={[
              { label: "Coach", value: "Coach" },
              { label: "Student", value: "Student" },
            ]}
            value={selectedView}
            onChange={setSelectedView}
          />
        </div>
      </ShowcaseSection>

      <ShowcaseSection title="Breadcrumbs and chapter lists">
        <Breadcrumbs
          items={[
            { label: "Studies", href: "/studies" },
            { label: "Sicilian Defence", href: "/dev/ui" },
            { label: "The open Sicilian" },
          ]}
        />
        <div className="grid gap-6 md:grid-cols-2">
          <ChapterList items={sampleChapters} variant="sidebar" />
          <ChapterList items={sampleChapters} variant="list" />
        </div>
      </ShowcaseSection>

      <ShowcaseSection title="Dialog">
        <div className="ui-showcase__row">
          <Button onClick={() => setDialogOpen(true)}>Open dialog</Button>
          <Dialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            title="Share this study"
          >
            <p className="text-text-soft">
              Native dialog with Escape handling, focus trapping and focus return.
            </p>
            <Button onClick={() => setDialogOpen(false)}>Done</Button>
          </Dialog>
        </div>
      </ShowcaseSection>

      <ShowcaseSection title="States and progress">
        <EmptyState
          title="No studies yet"
          description="Create your first study and add a chapter to get started."
          action={<ButtonLink href="/studies">Create a study</ButtonLink>}
        />
        <div className="grid max-w-xl gap-4">
          <Skeleton width="72%" height="18px" />
          <Skeleton width="100%" height="64px" />
          <Alert
            title="Could not save changes"
            message="Check your connection and try again."
            action={<Button variant="secondary" size="40">Try again</Button>}
          />
          <div className="ui-showcase__row">
            <div className="min-w-60 flex-1">
              <ProgressBar value={68} label="Study completion" />
            </div>
            <ProgressRing value={68} label="Study completion" />
          </div>
        </div>
      </ShowcaseSection>

      <ShowcaseSection title="Move chips">
        <div className="ui-showcase__row">
          <MoveChip>e4</MoveChip>
          <MoveChip quality="blunder">??</MoveChip>
          <MoveChip quality="mistake">?</MoveChip>
          <MoveChip quality="inaccuracy">?!</MoveChip>
          <MoveChip quality="dubious">!?</MoveChip>
          <MoveChip quality="good">!</MoveChip>
          <MoveChip quality="brilliant">!!</MoveChip>
        </div>
      </ShowcaseSection>
    </div>
  );
}

function ShowcaseSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="ui-showcase__section">
      <h2 className="ui-showcase__heading">{title}</h2>
      {children}
    </section>
  );
}