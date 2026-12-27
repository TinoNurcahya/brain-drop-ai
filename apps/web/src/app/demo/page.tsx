"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useNotesStore } from "@/stores/notes-store";
import { useFlashcardStore } from "@/stores/flashcards-store";
import { useTourStore } from "@/stores/tour-store";
import { useLocale } from "@/components/layout/LocaleProvider";
import { getWorkspaceCopy } from "@/lib/workspace-i18n";

export default function DemoEntryPage() {
  const router = useRouter();
  const { locale } = useLocale();
  const td = getWorkspaceCopy(locale).shell.demoEntry;
  const enterNotesDemo = useNotesStore((state) => state.enterDemoSandbox);
  const enterCardsDemo = useFlashcardStore((state) => state.enterDemoSandbox);
  const startTourIfUnseen = useTourStore((state) => state.startTourIfUnseen);

  useEffect(() => {
    enterNotesDemo();
    enterCardsDemo();
    startTourIfUnseen();
    toast.success(td.toastTitle, {
      description: td.toastDesc,
    });
    router.replace("/notes");
  }, [enterNotesDemo, enterCardsDemo, startTourIfUnseen, router, td]);

  return (
    <div className="flex-1 flex items-center justify-center px-6 py-24 text-center">
      <div className="max-w-md space-y-3">
        <h1 className="font-serif text-2xl sm:text-3xl font-normal text-[var(--text-primary)]">
          {td.heading}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {td.sub}
        </p>
      </div>
    </div>
  );
}
