import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ArrowRight, LifeBuoy, Map, MessageCircle } from "lucide-react";
import pickupPhoto from "../../assets/rental-pickup.jpg";

const steps = [
  {
    title: "Find your equipment",
    detail:
      "Browse equipment in Roxas. Compare daily rates and pickup locations to find a rental that fits your plans.",
  },
  {
    title: "Request your dates",
    detail:
      "Sign in, choose your rental dates, and send a request to the supplier. Check its status in My Rentals.",
  },
  {
    title: "Meet for pickup",
    detail:
      "Once approved, agree on a pickup time and place in Messages. Check the equipment together at handover.",
  },
  {
    title: "Return and review",
    detail:
      "Return the equipment as agreed and mark it returned in My Rentals. You can leave a review after the supplier confirms.",
  },
];

export default function Help() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-14 pt-5 sm:px-6 sm:pt-8 lg:px-8">
      <Helmet>
        <title>How renting works | Rent-A-Way</title>
      </Helmet>
      <div className="grid gap-8 border-b border-stone-300 pb-8 lg:grid-cols-[0.95fr_1fr] lg:gap-12 lg:py-6">
        <header className="lg:border-r lg:border-stone-300 lg:pr-10">
          <h1 className="max-w-lg font-serif text-5xl font-bold leading-none tracking-tight text-slate-950 sm:text-7xl">
            How renting works
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-slate-700">
            A simple, local way to rent the equipment you need in Roxas,
            Oriental Mindoro.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              to="/browse"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-amber-400 px-4 text-sm font-bold text-slate-950 hover:bg-amber-300"
            >
              Browse equipment <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link
              to="/map"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-900 underline underline-offset-4"
            >
              <Map size={17} aria-hidden="true" /> Explore the map
            </Link>
          </div>
          <img
            src={pickupPhoto}
            width="687"
            height="461"
            alt="A supplier handing a camera to a renter"
            className="mt-5 aspect-[2.2] w-full object-cover sm:aspect-[1.6]"
          />
        </header>
        <section aria-label="Your rental, step by step">
          <ol className="flex h-full flex-col">
            {steps.map(({ title, detail }, index) => (
              <li
                key={title}
                className="relative flex flex-1 gap-4 pb-7 last:pb-0 sm:gap-6"
              >
                {index < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-5 top-10 border-l border-stone-400"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber-400 font-serif text-xl font-bold"
                >
                  {index + 1}
                </span>
                <div>
                  <h2 className="font-serif text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                    {title}
                  </h2>
                  <p className="mt-2 max-w-prose leading-relaxed text-slate-700">
                    {detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <aside className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-2xl border border-stone-200 bg-[#faf8f3] p-5 sm:p-6">
        <LifeBuoy
          className="hidden shrink-0 text-slate-700 sm:block"
          size={31}
          strokeWidth={1.6}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-auto sm:flex-1">
          <h2 className="font-bold text-slate-900">Need help with a rental?</h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
            Message the other person about your booking. To contact an
            administrator, open the rental and select{" "}
            <strong>Report issue</strong>.
          </p>
        </div>
        <Link
          to="/messages"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:border-slate-500"
        >
          <MessageCircle size={16} aria-hidden="true" /> Open messages
        </Link>
      </aside>
    </div>
  );
}
