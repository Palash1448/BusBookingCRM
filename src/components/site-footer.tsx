import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  const today = new Date().toISOString().slice(0, 10);

  return (
    <footer className="border-t border-border/60 bg-muted/10">
      <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4 lg:gap-12">
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-1.5">
              <span className="font-sans text-xl font-black tracking-tighter select-none">
                <span className="text-[#d84e55]">red</span>
                <span className="text-gray-800">bus</span>
              </span>
            </Link>
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
              Smarter bus travel across India. Compare, choose, and book tickets instantly with zero hassle.
            </p>
          </div>
          
          <div>
            <h3 className="text-sm font-semibold text-foreground">Top Routes</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
              <li><Link to="/search" search={{ from: "Bengaluru", to: "Mumbai", date: today }} className="hover:text-primary transition-colors">Bengaluru to Mumbai</Link></li>
              <li><Link to="/search" search={{ from: "Delhi", to: "Jaipur", date: today }} className="hover:text-primary transition-colors">Delhi to Jaipur</Link></li>
              <li><Link to="/search" search={{ from: "Pune", to: "Goa", date: today }} className="hover:text-primary transition-colors">Pune to Goa</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">Company</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
              <li><Link to="/" className="hover:text-primary transition-colors">About Us</Link></li>
              <li><Link to="/" className="hover:text-primary transition-colors">Contact Us</Link></li>
              <li><Link to="/" className="hover:text-primary transition-colors">Careers</Link></li>
              <li><Link to="/" className="hover:text-primary transition-colors">Offers</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">Legal</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
              <li><Link to="/" className="hover:text-primary transition-colors">Terms of Service</Link></li>
              <li><Link to="/" className="hover:text-primary transition-colors">Privacy Policy</Link></li>
              <li><Link to="/" className="hover:text-primary transition-colors">Refund Policy</Link></li>
            </ul>
          </div>
        </div>
        
        <div className="mt-12 border-t border-border/40 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} redbus. All rights reserved.
          </p>
          <div className="flex items-center space-x-4 text-muted-foreground">
            <span className="text-xs hover:text-primary cursor-pointer transition-colors">Twitter</span>
            <span className="text-xs hover:text-primary cursor-pointer transition-colors">Instagram</span>
            <span className="text-xs hover:text-primary cursor-pointer transition-colors">Facebook</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
