import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  ArrowRight,
  CalendarDays,
  Handshake,
  LifeBuoy,
  Map,
  MessageCircle,
  Search,
  Sparkles,
  Star,
} from "lucide-react";
import pickupPhoto from "../../assets/rental-pickup.jpg";

const steps = [
  {
    number: "01",
    icon: Search,
    title: "Find your equipment",
    detail:
      "Browse equipment in Roxas. Compare daily rates and pickup locations to find a rental that fits your plans.",
  },
  {
    number: "02",
    icon: CalendarDays,
    title: "Request your dates",
    detail:
      "Sign in, choose your rental dates, and send a request to the supplier. Check its status in My Rentals.",
  },
  {
    number: "03",
    icon: Handshake,
    title: "Meet for pickup",
    detail:
      "Once approved, agree on a pickup time and place in Messages. Check the equipment together at handover.",
  },
  {
    number: "04",
    icon: Star,
    title: "Return and review",
    detail:
      "Return the equipment as agreed and mark it returned in My Rentals. You can leave a review after the supplier confirms.",
  },
];

export default function Help() {
  return (
    <div className="rw-studio-page">
      <Helmet>
        <title>How renting works | Rent-A-Way</title>
      </Helmet>

      <div className="rw-rise rw-studio-wrap">
        <header className="rw-studio-hero">
          <div>
            <span className="rw-studio-eyebrow">
              Local Rental Guide · Roxas
            </span>
            <h1>How renting works</h1>
            <p className="rw-studio-hero-copy">
              A simple, local way to rent the equipment you need in Roxas,
              Oriental Mindoro — compare verified listings, book your dates, and
              pick up directly from nearby suppliers.
            </p>
            <div className="rw-studio-actions">
              <Link to="/browse" className="rw-pill-gold">
                Browse equipment <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/map" className="rw-pill-outline">
                <Map size={16} aria-hidden="true" /> Explore Roxas map
              </Link>
            </div>
          </div>

          <div className="rw-studio-photo-card">
            <img
              src={pickupPhoto}
              width="1280"
              height="720"
              alt="A local supplier in Roxas handing a DSLR camera and protective gear case to a renter"
            />
            <span className="rw-studio-photo-chip">
              <Sparkles size={13} aria-hidden="true" />
              Direct local pickup in Roxas
            </span>
          </div>
        </header>

        <section aria-label="Your rental, step by step">
          <ol className="rw-studio-steps-grid">
            {steps.map(({ number, icon: Icon, title, detail }) => (
              <li key={title} className="rw-studio-card rw-studio-step-card">
                <div className="rw-studio-step-top">
                  <span className="rw-studio-step-icon" aria-hidden="true">
                    <Icon size={20} strokeWidth={2} />
                  </span>
                  <span className="rw-studio-step-num" aria-hidden="true">
                    {number}
                  </span>
                </div>
                <h2>{title}</h2>
                <p>{detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <aside className="rw-studio-card rw-studio-support">
          <div className="rw-studio-support-lead">
            <span className="rw-studio-support-icon" aria-hidden="true">
              <LifeBuoy size={22} strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold tracking-tight text-[#101b30]">
                Need help with a rental?
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
                Message the other person about your booking. To contact an
                administrator, open the rental and select{" "}
                <strong className="text-[#101b30]">Report issue</strong>.
              </p>
            </div>
          </div>
          <Link to="/messages" className="rw-pill-navy">
            <MessageCircle size={16} aria-hidden="true" /> Open messages
          </Link>
        </aside>
      </div>
    </div>
  );
}
