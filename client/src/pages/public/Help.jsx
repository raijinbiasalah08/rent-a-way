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
    <div className="rw-page">
      <Helmet>
        <title>How renting works | Rent-A-Way</title>
      </Helmet>
      <div className="rw-rise mx-auto grid max-w-7xl gap-5 px-4 pb-16 pt-5 sm:px-6 sm:pt-8 lg:gap-6 lg:px-8">
        <header className="rw-hero">
          <div className="rw-hero-copy">
            <h1>How renting works</h1>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-slate-200">
              A simple, local way to rent the equipment you need in Roxas,
              Oriental Mindoro.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/browse" className="rw-gold-action">
                Browse equipment <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/map" className="rw-ghost-action">
                <Map size={17} aria-hidden="true" /> Explore the map
              </Link>
            </div>
          </div>
          <img
            src={pickupPhoto}
            width="687"
            height="461"
            alt="A supplier handing a camera to a renter"
            className="rw-hero-photo"
          />
        </header>

        <section
          aria-label="Your rental, step by step"
          className="rw-surface p-6 sm:p-8 lg:p-10"
        >
          <ol className="rw-steps">
            {steps.map(({ title, detail }, index) => (
              <li key={title} className="rw-step">
                <span aria-hidden="true" className="rw-step-number">
                  {index + 1}
                </span>
                <div>
                  <h2 className="text-xl font-bold tracking-tight">{title}</h2>
                  <p className="mt-2 max-w-prose leading-relaxed text-slate-600">
                    {detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <aside className="rw-surface flex flex-wrap items-center gap-x-5 gap-y-4 p-5 sm:p-6">
          <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#f8f1e1] text-[#8a5a0b] sm:grid">
            <LifeBuoy size={24} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-auto sm:flex-1">
            <h2 className="font-bold">Need help with a rental?</h2>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
              Message the other person about your booking. To contact an
              administrator, open the rental and select{" "}
              <strong>Report issue</strong>.
            </p>
          </div>
          <Link
            to="/messages"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#14263f] px-4 text-sm font-semibold text-white hover:bg-[#233f74]"
          >
            <MessageCircle size={16} aria-hidden="true" /> Open messages
          </Link>
        </aside>
      </div>
    </div>
  );
}
