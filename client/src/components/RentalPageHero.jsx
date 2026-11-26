import { MapPin } from "lucide-react";
import "./RentalPageHero.css";

export default function RentalPageHero({
  variant,
  title,
  description,
  image,
  children,
}) {
  return (
    <header className={`rental-page-hero rental-page-hero--${variant}`}>
      <img
        className="rental-hero-image"
        src={image}
        alt=""
        width="960"
        height="640"
        fetchPriority="high"
      />
      <div className="rental-hero-copy">
        <p className="rental-hero-location">
          <MapPin size={15} aria-hidden="true" /> Roxas, Oriental Mindoro
        </p>
        <h1>{title}</h1>
        <p className="rental-hero-description">{description}</p>
        {children}
      </div>
    </header>
  );
}
