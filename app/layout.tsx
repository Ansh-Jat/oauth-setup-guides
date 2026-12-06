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
            <a href="/#all-apps">All apps</a>
            <a href="/benchmark">Benchmark</a>
            <a href="/about">How it works</a>
          </div>
        </nav>
        <main>{children}</main>
        <footer className="foot">
          Built for the Composio APM Integrations take-home. Every claim is marked <b>tested</b>, <b>documented</b>, <b>reported</b> or <b>inferred</b>. Always confirm against the provider before you plan a launch.
        </footer>
      </body>
    </html>
  );
}
