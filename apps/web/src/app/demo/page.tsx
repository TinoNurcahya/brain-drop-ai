"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useNotesStore } from "@/stores/notes-store";
import { useFlashcardStore } from "@/stores/flashcards-store";
import { useTourStore } from "@/stores/tour-store";

export default function DemoEntryPage() {
  const router = useRouter();
  const enterNotesDemo = useNotesStore((state) => state.enterDemoSandbox);
  const enterCardsDemo = useFlashcardStore((state) => state.enterDemoSandbox);
  const startTourIfUnseen = useTourStore((state) => state.startTourIfUnseen);

  useEffect(() => {
    enterNotesDemo();
    enterCardsDemo();
    startTourIfUnseen();
    toast.success("Demo Sandbox activated", {
      description:
        "Loaded 15 evaluation notes and 12 Leitner study cards. Exit anytime from the top ribbon.",
    });
    router.replace("/notes");
  }, [enterNotesDemo, enterCardsDemo, startTourIfUnseen, router]);

  return (
    <div className="flex-1 flex items-center justify-center px-6 py-24 text-center">
      <div className="max-w-md space-y-3">
        <h1 className="font-serif text-2xl sm:text-3xl font-normal text-[var(--text-primary)]">
          Preparing Demo Sandbox
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Backing up your local vault and mounting the 15-note hybrid evaluation corpus...
        </p>
      </div>
    </div>
  );
}
