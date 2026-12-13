import { createFileRoute } from "@tanstack/react-router";
import { QrStudio } from "@/components/qr-studio";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pt-8 pb-20 sm:px-6 sm:pt-12 sm:pb-24">
      <QrStudio />
    </main>
  );
}
