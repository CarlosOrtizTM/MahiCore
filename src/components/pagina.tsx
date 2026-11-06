import Navbar from "@/components/navbar";

export default function Pagina({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-canvas">
      <Navbar />
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">{children}</div>
    </main>
  );
}
