import Link from "next/link";
import { Globe, Github, Twitter, Mail } from "lucide-react";

export default function Footer() {
    return (
        <footer className="bg-gray-900 text-gray-300">
            <div className="container mx-auto px-4 lg:px-8 py-16">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
                    {/* Brand */}
                    <div className="md:col-span-1">
                        <Link href="/" className="flex items-center gap-2 font-bold text-xl text-white mb-4">
                            <span className="text-2xl">🌍</span>
                            <span>EcoClean</span>
                        </Link>
                        <p className="text-sm text-gray-400 leading-relaxed">
                            Empowering communities to organize cleanup events, track impact,
                            and build a cleaner planet together.
                        </p>
                        <div className="flex gap-3 mt-6">
                            <SocialIcon icon={<Twitter size={18} />} href="#" />
                            <SocialIcon icon={<Github size={18} />} href="#" />
                            <SocialIcon icon={<Mail size={18} />} href="#" />
                            <SocialIcon icon={<Globe size={18} />} href="#" />
                        </div>
                    </div>

                    {/* Platform */}
                    <div>
                        <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">Platform</h4>
                        <ul className="space-y-3 text-sm">
                            <FooterLink href="/events" label="Browse Events" />
                            <FooterLink href="/leaderboard" label="Leaderboard" />
                            <FooterLink href="/stats" label="Impact Stats" />
                            <FooterLink href="/register" label="Join EcoClean" />
                        </ul>
                    </div>

                    {/* For Organizers */}
                    <div>
                        <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">For Organizers</h4>
                        <ul className="space-y-3 text-sm">
                            <FooterLink href="/events/create" label="Create an Event" />
                            <FooterLink href="/dashboard" label="Dashboard" />
                            <FooterLink href="#" label="Organizer Guide" />
                            <FooterLink href="#" label="Partner with Us" />
                        </ul>
                    </div>

                    {/* Legal */}
                    <div>
                        <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">Legal</h4>
                        <ul className="space-y-3 text-sm">
                            <FooterLink href="#" label="Privacy Policy" />
                            <FooterLink href="#" label="Terms of Service" />
                            <FooterLink href="#" label="Cookie Policy" />
                            <FooterLink href="#" label="Contact Us" />
                        </ul>
                    </div>
                </div>

                <div className="border-t border-gray-800 mt-12 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <p className="text-sm text-gray-500">
                        © {new Date().getFullYear()} EcoClean. All rights reserved.
                    </p>
                    <p className="text-sm text-gray-500">
                        Built with 💚 for a cleaner planet
                    </p>
                </div>
            </div>
        </footer>
    );
}

function FooterLink({ href, label }: { href: string; label: string }) {
    return (
        <li>
            <Link href={href} className="hover:text-white transition-colors">
                {label}
            </Link>
        </li>
    );
}

function SocialIcon({ icon, href }: { icon: React.ReactNode; href: string }) {
    return (
        <a
            href={href}
            className="h-9 w-9 rounded-full bg-gray-800 flex items-center justify-center hover:bg-green-600 transition-colors"
        >
            {icon}
        </a>
    );
}
