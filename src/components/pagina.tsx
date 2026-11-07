import Navbar from "@/components/navbar";

function FondoVivo() {
  return (
    <div className="fondo-vivo" aria-hidden>
      <div className="luz animate-flotar -left-24 top-10 h-96 w-96 bg-mahiBlue" />
      <div className="luz animate-flotar right-0 top-72 h-80 w-80 bg-mahiRed" style={{ animationDelay: "-12s" }} />
    </div>
  );
}

export default function Pagina({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative min-h-screen bg-canvas">
      <FondoVivo />
      <div className="relative z-10">
        <Navbar />
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 animate-rise">{children}</div>
      </div>
    </main>
  );
}
