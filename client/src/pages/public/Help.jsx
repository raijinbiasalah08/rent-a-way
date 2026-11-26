import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  ArrowRight,
  CalendarDays,
  Handshake,
  LifeBuoy,
  Map,
  MessageCircle,
  RotateCcw,
  Search,
} from "lucide-react";
import RentalPageHero from "../../components/RentalPageHero";
import equipmentPhoto from "../../assets/rental-equipment.webp";

const steps = [
  {
    title: "Find your equipment",
    detail:
      "Browse listings or explore the Roxas map. Compare daily rates, pickup locations, and rental periods.",
    icon: Search,
  },
  {
    title: "Request your dates",
    detail:
      "Sign in as a renter and send your dates to the supplier. Check My Rentals to see whether your request was approved.",
    icon: CalendarDays,
  },
  {
    title: "Meet for pickup",
    detail:
      "Agree on a time and place in Messages. Check the equipment together before the supplier records the handover.",
    icon: Handshake,
  },
  {
    title: "Return and review",
    detail:
      "Mark the item as returned in My Rentals. Once the supplier confirms the return, you can leave a review.",
    icon: RotateCcw,
  },
];

export default function Help() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-14 pt-5 sm:px-6 sm:pt-8 lg:px-8">
      <Helmet>
        <title>How renting works | Rent-A-Way</title>
      </Helmet>
      <RentalPageHero
        variant="guide"
        title={
          <>
            How renting <span className="text-amber-300">works</span>
          </>
        }
        description="Find equipment nearby, request your dates, and arrange pickup with a local supplier."
        image={equipmentPhoto}
      >
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            to="/browse"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-amber-400 px-4 text-sm font-bold text-slate-950 hover:bg-amber-300"
          >
            Browse equipment <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link
            to="/map"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white underline-offset-4 hover:underline"
          >
            <Map size={17} aria-hidden="true" /> Explore the map
          </Link>
        </div>
      </RentalPageHero>

      <section className="mt-8 lg:mt-10" aria-labelledby="rental-steps">
        <h2
          className="mb-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          id="rental-steps"
        >
          Your rental, step by step
        </h2>
        <ol className="grid gap-px overflow-hidden rounded-2xl border border-stone-200 bg-stone-200 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ title, detail, icon: Icon }, index) => (
            <li key={title} className="bg-white p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-100 text-amber-950">
                  <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-slate-500">
                  Step 0{index + 1}
                </span>
              </div>
              <h3 className="mb-2 text-lg font-bold leading-snug tracking-tight text-slate-900">
                {title}
              </h3>
              <p className="text-sm leading-relaxed text-slate-600">{detail}</p>
            </li>
          ))}
        </ol>
      </section>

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
