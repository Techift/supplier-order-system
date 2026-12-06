import { useState } from "react";
import {
  Activity,
  ArrowRight,
  Boxes,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  CircleDollarSign,
  ClipboardList,
  Menu,
  ShieldCheck,
  Truck,
  UsersRound,
  X,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const features = [
  {
    icon: UsersRound,
    title: "Supplier management",
    detail: "Keep contacts, product ranges, and partner records organized.",
  },
  {
    icon: ClipboardList,
    title: "Purchase orders",
    detail: "Build itemized orders with clear totals, dates, and status.",
  },
  {
    icon: Truck,
    title: "Delivery tracking",
    detail: "See what is on its way and flag shipments running late.",
  },
  {
    icon: CircleDollarSign,
    title: "Payment records",
    detail: "Record supplier payments and know what remains outstanding.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Reports and analytics",
    detail: "Filter procurement activity and export useful reports.",
  },
  {
    icon: ShieldCheck,
    title: "Protected records",
    detail: "Use Supabase authentication and role-based database policies.",
  },
];

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const notice = location.state?.notice;
  return (
    <main className="landing-page">
      <header className="landing-nav">
        <Link to="/" className="landing-brand">
          <span className="brand-mark">
            <Boxes size={21} />
          </span>
          <span>
            <strong>Northstar</strong>
            <small>SUPPLIER OPERATIONS</small>
          </span>
        </Link>
        <button
          className="landing-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav className={menuOpen ? "landing-links open" : "landing-links"}>
          <a href="#home" onClick={() => setMenuOpen(false)}>
            Home
          </a>
          <a href="#features" onClick={() => setMenuOpen(false)}>
            Features
          </a>
          <a href="#about" onClick={() => setMenuOpen(false)}>
            About
          </a>
          <a href="#contact" onClick={() => setMenuOpen(false)}>
            Contact
          </a>
          <div className="landing-nav-actions">
            <Link className="nav-login button secondary" to="/login">
              Log in
            </Link>
            <Link className="button primary" to="/signup">
              Get started <ArrowRight size={15} />
            </Link>
          </div>
        </nav>
      </header>
      {notice && (
        <div className="landing-notice">
          <Check size={15} />
          {notice}
        </div>
      )}
      <section className="landing-hero" id="home">
        <div className="hero-copy">
          <span className="hero-kicker">
            <span /> PROCUREMENT, IN CLEAR VIEW
          </span>
          <h1>
            Manage Your Suppliers and Orders <em>Smarter.</em>
          </h1>
          <p>
            An efficient supplier and purchase order management platform
            designed to simplify supplier records, track orders, monitor
            deliveries, and manage payments in one place.
          </p>
          <div className="hero-actions">
            <Link className="button primary hero-primary" to="/signup">
              Get started <ArrowRight size={16} />
            </Link>
            <Link className="hero-login" to="/login">
              Log in to your workspace <ArrowRight size={15} />
            </Link>
          </div>
          <div className="hero-footnote">
            <ShieldCheck size={15} /> Structured for teams. Connected to your
            Supabase project.
          </div>
        </div>
        <div className="hero-visual">
          <div className="preview-window">
            <div className="preview-top">
              <div className="preview-brand">
                <span className="brand-mark">
                  <Boxes size={15} />
                </span>
                <strong>Overview</strong>
              </div>
              <span className="preview-period">
                Last 30 days <ChevronDown size={12} />
              </span>
            </div>
            <div className="preview-stats">
              <div>
                <small>Suppliers</small>
                <strong>248</strong>
                <span>↗ 12 this month</span>
              </div>
              <div>
                <small>Open orders</small>
                <strong>36</strong>
                <span className="preview-warn">8 need attention</span>
              </div>
              <div>
                <small>Purchase value</small>
                <strong>$84.2k</strong>
                <span>↗ 8.4% this month</span>
              </div>
            </div>
            <div className="preview-content">
              <div className="preview-chart">
                <div className="preview-chart-label">
                  <strong>Order activity</strong>
                  <small>Monthly overview</small>
                </div>
                <div className="chart-bars" aria-hidden="true">
                  <i style={{ height: "32%" }} />
                  <i style={{ height: "46%" }} />
                  <i style={{ height: "37%" }} />
                  <i style={{ height: "66%" }} />
                  <i style={{ height: "51%" }} />
                  <i style={{ height: "79%" }} />
                  <i style={{ height: "62%" }} />
                  <i style={{ height: "93%" }} />
                </div>
                <div className="chart-months">
                  <span>Jan</span>
                  <span>Feb</span>
                  <span>Mar</span>
                  <span>Apr</span>
                  <span>May</span>
                  <span>Jun</span>
                  <span>Jul</span>
                  <span>Aug</span>
                </div>
              </div>
              <div className="preview-orders">
                <div className="preview-chart-label">
                  <strong>Recent orders</strong>
                  <small>View all</small>
                </div>
                <div className="preview-order">
                  <span className="preview-order-icon blue">
                    <ClipboardList size={13} />
                  </span>
                  <span>
                    <strong>PO-2026-0048</strong>
                    <small>Meridian Office Co.</small>
                  </span>
                  <b>$4,850</b>
                  <i className="preview-status processing">Processing</i>
                </div>
                <div className="preview-order">
                  <span className="preview-order-icon green">
                    <Truck size={13} />
                  </span>
                  <span>
                    <strong>PO-2026-0047</strong>
                    <small>Greenline Technologies</small>
                  </span>
                  <b>$2,360</b>
                  <i className="preview-status shipped">Shipped</i>
                </div>
              </div>
            </div>
          </div>
          <div className="hero-note">
            <Activity size={14} /> A clearer view of every moving part
          </div>
        </div>
      </section>
      <section className="trust-strip">
        <span>BUILT FOR THE WORK BEHIND THE WORK</span>
        <div>
          <span>
            <UsersRound size={15} /> Supplier records
          </span>
          <span>
            <ClipboardList size={15} /> Purchase orders
          </span>
          <span>
            <CircleDollarSign size={15} /> Payables
          </span>
        </div>
      </section>
      <section className="features-section" id="features">
        <div className="section-intro">
          <p className="eyebrow">ONE CONNECTED WORKSPACE</p>
          <h2>Procurement, without the loose ends.</h2>
          <p>
            Keep the supplier relationship and every order detail in one place,
            from the first request through final payment.
          </p>
        </div>
        <div className="feature-grid">
          {features.map(({ icon: Icon, title, detail }, index) => (
            <article className="feature-item" key={title}>
              <span className={`feature-icon feature-tone-${index}`}>
                <Icon size={19} />
              </span>
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="about-section" id="about">
        <div className="about-mark">
          <div className="about-ring">
            <Boxes size={38} />
          </div>
          <span className="about-chip chip-one">
            <Check size={14} /> Order approved
          </span>
          <span className="about-chip chip-two">
            <CircleDollarSign size={14} /> Payment tracked
          </span>
        </div>
        <div>
          <p className="eyebrow">PURCHASING, CONNECTED</p>
          <h2>One reliable record for every supplier relationship.</h2>
          <p>
            Supplier Order Record System gives teams a shared view of the
            records that keep purchasing moving. Supplier details, order items,
            delivery updates, and payment history stay connected, making it
            easier to follow through and see what needs attention.
          </p>
          <p>
            Connect your Supabase project for authenticated access and shared,
            role-aware records. Explore the demo workspace to try the workflows
            locally.
          </p>
          <Link className="text-link" to="/signup">
            Explore the workspace <ArrowRight size={15} />
          </Link>
        </div>
      </section>
      <section className="landing-cta">
        <div>
          <p className="eyebrow">A BETTER WAY TO STAY IN CONTROL</p>
          <h2>Ready to Simplify Your Supplier Management?</h2>
          <p>
            Bring your suppliers, orders, deliveries, and payment records
            together.
          </p>
        </div>
        <Link className="button cta-button" to="/signup">
          Get started <ArrowRight size={16} />
        </Link>
      </section>
      <footer className="landing-footer" id="contact">
        <div className="footer-main">
          <div className="footer-brand-block">
            <Link to="/" className="landing-brand">
              <span className="brand-mark">
                <Boxes size={20} />
              </span>
              <span>
                <strong>Northstar</strong>
                <small>SUPPLIER OPERATIONS</small>
              </span>
            </Link>
            <p>Clearer records for the people who keep business moving.</p>
          </div>
          <div className="footer-column">
            <strong>Explore</strong>
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <a href="#about">About</a>
          </div>
          <div className="footer-column">
            <strong>Workspace</strong>
            <Link to="/login">Log in</Link>
            <Link to="/signup">Get started</Link>
            <a href="mailto:hello@example.com">Contact support</a>
          </div>
          <div className="footer-column">
            <strong>Contact</strong>
            <a href="mailto:hello@example.com">hello@example.com</a>
            <span>Business hours: Mon–Fri</span>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Northstar Supplier Operations
          </span>
          <span>Supplier Order Record System</span>
        </div>
      </footer>
    </main>
  );
}
