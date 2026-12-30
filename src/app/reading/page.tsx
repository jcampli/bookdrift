import { Suspense } from "react";
import { ReadingPage } from "@/components/ReadingPage";

export default function Page() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <ReadingPage />
    </Suspense>
  );
}
