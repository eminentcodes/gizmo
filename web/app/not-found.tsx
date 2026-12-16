import Link from "next/link";
import { ArrowLeft, Gamepad2 } from "lucide-react";

export default function NotFound() {
  return (
    <div className="wrap flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <span className="badge badge-lime">404 / cabinet missing</span>
      <h1 className="display mt-6 text-4xl text-paper sm:text-5xl">NO CREDITS HERE.</h1>
      <p className="mt-4 max-w-md text-muted">
        This route is not wired to a cabinet. Head back to the arcade floor and pick a game that exists.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-primary">
          <ArrowLeft size={16} /> Back to arcade
        </Link>
        <Link href="/play/cards" className="btn btn-secondary">
          <Gamepad2 size={16} /> Play Cards
        </Link>
      </div>
    </div>
  );
}
