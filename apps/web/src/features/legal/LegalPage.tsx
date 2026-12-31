// Purpose: plain-language legal pages for a simulation product — terms,
// privacy, and risk disclosure. Honest about what the app is and is not.
import { GlassCard } from "../../components/ui/GlassCard";
import { Tabs } from "../../components/ui/Tabs";
import type { Route } from "../../types";

const DOCS: Record<string, { title: string; intro: string; sections: [string, string][] }> = {
  terms: {
    title: "Terms of use",
    intro: "Northstar Invest is a simulated investing practice application by Czerny Systems. By using it you agree to these plain-language terms.",
    sections: [
      ["Simulation only", "All companies, tickers, prices, balances, orders, posts, and people in Northstar Invest are fictional or simulated. The app does not buy, sell, or hold any real security, and no real money moves through it."],
      ["Not financial advice", "Educational content is general information about investing concepts. It is not personalized financial, tax, or legal advice, and simulated results do not predict real market outcomes."],
      ["Your practice data", "Watchlists, simulated orders, schedules, alerts, posts, and preferences are stored on your device and may sync to the practice API when it is reachable. You can reset them at any time in Profile."],
      ["Acceptable use", "Do not present simulated data from this app as real market data, real performance, or a real brokerage account. Do not attempt to disrupt the practice API or other users' practice data."],
      ["Availability", "The practice API may be unavailable; the app then falls back to clearly labelled simulated demo data. Features may change as the practice product evolves."],
    ],
  },
  privacy: {
    title: "Privacy",
    intro: "Northstar Invest is built to practice with as little personal data as possible.",
    sections: [
      ["What is stored", "Your display name, preferences, simulated portfolio, watchlists, orders, recurring plans, alerts, community posts, and notifications. By default this lives in your browser's local storage on your device."],
      ["Practice API sync", "When the practice API is reachable, the same simulated practice data may sync to it so the backend can validate orders and persist state. No real financial account information is collected because there are no real accounts."],
      ["What is never collected", "No bank details, no payment cards, no government IDs, no real brokerage credentials. If anything ever asks for those in the name of this app, it is not us."],
      ["Your control", "Resetting practice data in Profile clears the locally stored simulation. Clearing your browser storage does the same."],
      ["Contact", "Questions about this practice app can go through Czerny Systems at www.czernysystems.com."],
    ],
  },
  risk: {
    title: "Risk disclosure",
    intro: "Read this before treating any practice result as a lesson about real money.",
    sections: [
      ["Simulated results are not real results", "Simulated prices are generated data. They do not include real market liquidity, spreads, slippage, fees, taxes, or the emotional pressure of real losses. A strategy that looks good here may fail with real money."],
      ["Real investing involves risk", "Real securities can lose value, including the entire amount invested. Past performance, real or simulated, does not guarantee future results."],
      ["Fictional assets", "Tickers such as NOVA, MKTX, and COIN in this app are fictional practice assets. Any resemblance to a real security is a naming coincidence, not a recommendation."],
      ["Education, not advice", "Learn content explains concepts in general terms. Decisions with real money deserve advice from a licensed professional who knows your situation, goals, and time horizon."],
      ["Practice with intent", "Use the simulation to rehearse process: sizing, reviewing before confirming, diversifying, and writing down why. Those habits transfer. Simulated numbers do not."],
    ],
  },
};
export function LegalPage({ doc, navigate }: { doc: string; navigate: (r: Route) => void }) {
  const current = DOCS[doc] ?? DOCS.terms;
  const active = DOCS[doc] ? doc : "terms";
  return (
    <div className="page">
      <h1>{current.title}</h1>
      <Tabs label="Legal documents" value={active}
        onChange={(id) => navigate({ name: "legal", param: id })}
        tabs={[{ id: "terms", label: "Terms" }, { id: "privacy", label: "Privacy" }, { id: "risk", label: "Risk disclosure" }]} />
      <GlassCard style={{ marginTop: "1rem" }}>
        <p style={{ fontSize: "1.05rem" }}>{current.intro}</p>
        {current.sections.map(([heading, body]) => (
          <section key={heading} style={{ marginTop: "1.2rem" }}>
            <h2>{heading}</h2><p className="muted">{body}</p>
          </section>
        ))}
        <p className="small muted" style={{ marginTop: "1.4rem" }}>
          Northstar Invest · simulated practice by Czerny Systems · <a href="https://www.czernysystems.com">www.czernysystems.com</a>
        </p>
      </GlassCard>
    </div>
  );
}
