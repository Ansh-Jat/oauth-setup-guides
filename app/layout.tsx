import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "OAuth Runway — how long until your users can connect?",
  description: "Setup and approval guides for provider OAuth apps, with a live research agent for any app.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="nav">
          <a href="/" className="brand">OAuth <span>Runway</span></a>
          <div>
            <a href="/#library">Library</a>
            <a href="/about">How it works</a>
            <a href="/about#verification">What we verified</a>
          </div>
        </nav>
        <main>{children}</main>
        <footer className="foot">
          Built for the Composio APM Integrations take-home. Guides show what was <b>tested</b>, what is <b>sourced</b>, and what is <b>uncertain</b>. Always confirm against the provider before you plan a launch.
        </footer>
      </body>
    </html>
  );
}
