// Purpose: fictional seed catalog/content. Every company, price, article
// author and post is invented practice material, labelled simulated.
// Deterministic: same seed -> same prices on every machine and test run.
using Northstar.Api.Domain;
using Northstar.Api.Services;

namespace Northstar.Api.Data;

public static class SeedData
{
    private sealed record AssetSeed(
        string Symbol, string Name, AssetKind Kind, string Category,
        decimal Start, decimal Drift, decimal Volatility, string Blurb,
        decimal DividendYieldPct, decimal MarketCap, string Risk);

    private static readonly AssetSeed[] AssetSeeds =
    {
        new("NOVA", "Nova Semiconductor", AssetKind.Stock, "technology", 118m, 0.0018m, 0.018m, "Fictional chip designer used for practice orders.", 0.4m, 48_000_000_000m, "high"),
        new("ATLS", "Atlas Cloud Systems", AssetKind.Stock, "technology", 84m, 0.0012m, 0.014m, "Fictional cloud infrastructure company.", 0m, 22_500_000_000m, "moderate"),
        new("GRDN", "Garden Grocers", AssetKind.Stock, "consumer", 46m, 0.0006m, 0.008m, "Fictional regional grocery chain.", 2.1m, 3_800_000_000m, "low"),
        new("SOLR", "Solara Energy", AssetKind.Stock, "energy", 62m, -0.0004m, 0.020m, "Fictional solar installer and battery maker.", 0m, 6_100_000_000m, "high"),
        new("ORBT", "Orbital Dynamics", AssetKind.Stock, "aerospace", 210m, 0.0015m, 0.022m, "Fictional satellite and launch services firm.", 0m, 15_700_000_000m, "high"),
        new("WAVE", "Wavefront Health", AssetKind.Stock, "healthcare", 54m, -0.0008m, 0.016m, "Fictional digital health platform.", 0m, 4_200_000_000m, "moderate"),
        new("BRDG", "Bridgewater Railworks", AssetKind.Stock, "industrials", 132m, 0.0007m, 0.009m, "Fictional freight rail and logistics operator.", 1.6m, 18_900_000_000m, "low"),
        new("LUMN", "Lumen & Co. Lighting", AssetKind.Stock, "consumer", 38m, 0.0003m, 0.011m, "Fictional home lighting and fixtures maker.", 1.1m, 1_900_000_000m, "moderate"),
        new("FRST", "Forestline Timber", AssetKind.Stock, "materials", 71m, 0.0005m, 0.012m, "Fictional sustainable timber producer.", 2.8m, 5_400_000_000m, "moderate"),
        new("PAYM", "Paymint Financial", AssetKind.Stock, "financials", 96m, 0.0010m, 0.015m, "Fictional payments processor for small shops.", 0.6m, 11_300_000_000m, "moderate"),
        new("MKTX", "Northstar Total Market", AssetKind.Etf, "index", 240m, 0.0009m, 0.007m, "Simulated total-market index ETF.", 1.4m, 90_000_000_000m, "moderate"),
        new("DIVX", "Northstar Dividend", AssetKind.Etf, "dividend", 76m, 0.0005m, 0.006m, "Simulated dividend-focused ETF.", 3.2m, 27_000_000_000m, "low"),
        new("GRWX", "Northstar Growth", AssetKind.Etf, "growth", 164m, 0.0013m, 0.011m, "Simulated growth-stock ETF.", 0.3m, 34_000_000_000m, "high"),
        new("BNDX", "Northstar Bond Index", AssetKind.Bond, "bonds", 98m, 0.0002m, 0.002m, "Simulated broad bond index fund.", 3.6m, 55_000_000_000m, "low"),
        new("SHBX", "Northstar Short Bonds", AssetKind.Bond, "bonds", 52m, 0.00015m, 0.001m, "Simulated short-duration bond fund.", 4.0m, 19_000_000_000m, "low"),
        new("COIN", "Comet Coin", AssetKind.Crypto, "crypto", 3200m, 0.0025m, 0.035m, "Fictional crypto asset, simulated prices only.", 0m, 8_600_000_000m, "very-high"),
        new("ORB2", "Orbit Token", AssetKind.Crypto, "crypto", 145m, -0.0010m, 0.030m, "Fictional utility token, simulated prices only.", 0m, 1_200_000_000m, "very-high"),
    };

    public static List<AssetEntity> Assets(PricingService pricing) =>
        AssetSeeds.Select(seed =>
        {
            var history = pricing.GenerateHistory(seed.Symbol, seed.Start, seed.Drift, seed.Volatility);
            return new AssetEntity(
                seed.Symbol, seed.Name, seed.Kind, seed.Category,
                history[^1], PricingService.DayChangePct(history), history,
                seed.Blurb, seed.DividendYieldPct, seed.MarketCap, seed.Risk,
                history.Min(), history.Max());
        }).ToList();

    public static List<HoldingEntity> Holdings() => new()
    {
        new("MKTX", 4.25m, 221.40m),
        new("NOVA", 6.50m, 104.20m),
        new("BNDX", 8.00m, 97.10m),
        new("DIVX", 3.75m, 71.90m),
    };

    public static List<LearnArticleEntity> Articles() => new()
    {
        Article("what-is-a-stock", "What is a stock, really?", "basics",
            "A share is a slice of ownership in a company, with all the upside and risk that implies.",
            new[] { "basics", "stocks" },
            "When you buy a share of stock, you own a small piece of a real business: its factories, its brand, its future profits, and its problems. The price moves because buyers and sellers keep re-estimating what that piece is worth.",
            "Shareholders are last in line. Lenders and suppliers get paid before owners see anything, which is why stocks can fall hard when a company struggles, and why they have historically rewarded patient owners when companies grow.",
            "In Northstar Invest every company is fictional and every price is simulated, so you can practice the mechanics of buying, holding, and selling without risking real money."),
        Article("etfs-and-index-funds", "ETFs and index funds, explained simply", "basics",
            "One purchase, hundreds of companies: how pooled funds spread risk.",
            new[] { "etfs", "diversification" },
            "An exchange-traded fund (ETF) is a basket of investments you can buy as a single share. An index ETF tracks a published list, such as the whole stock market, instead of picking winners.",
            "Because the basket holds many companies, one bad earnings report rarely sinks the fund. Fees are usually far lower than actively managed funds, and low fees compound in your favor just as returns do.",
            "Try comparing a single simulated stock with the simulated total-market ETF in this app: watch how their price histories differ in smoothness."),
        Article("diversification", "Diversification: the only free lunch", "strategy",
            "Spreading money across assets that do not move together reduces risk without necessarily reducing return.",
            new[] { "strategy", "risk" },
            "Diversification means not depending on one company, one sector, or one asset type. Stocks, bonds, and cash tend to behave differently in a crisis, so a mix usually falls less than stocks alone.",
            "It does not guarantee profit or protect against loss. It does make outcomes less dependent on a single guess, which is the closest thing investing has to a free lunch.",
            "Use the portfolio allocation view to see how concentrated your simulated holdings are."),
        Article("dollar-cost-averaging", "Dollar-cost averaging and recurring buys", "strategy",
            "Investing a fixed amount on a schedule removes timing guesswork.",
            new[] { "recurring", "habits" },
            "Dollar-cost averaging means investing the same dollar amount at regular intervals, whatever the price. You automatically buy more shares when prices are low and fewer when they are high.",
            "It will not beat perfect timing, but nobody times perfectly. Its real power is behavioral: the decision is made once, then the schedule does the work.",
            "Set up a simulated recurring investment in this app and watch the execution history build."),
        Article("risk-and-volatility", "Risk, volatility, and your time horizon", "risk",
            "Short-term swings are the price of long-term growth; your horizon decides how much you can afford.",
            new[] { "risk", "volatility" },
            "Volatility is how much a price swings. Risk is the chance you do not meet your goal. They are related but not identical: a volatile asset held for decades can be less risky than a stable one that never grows.",
            "Money needed next year belongs somewhere stable. Money for a goal decades away can usually ride out swings. Matching the investment to the horizon is the core decision.",
            "Each simulated asset here carries a risk label so you can practice that matching."),
        Article("dividends-and-yield", "Dividends and yield", "income",
            "Some companies share profits in cash; yield compares that cash to price.",
            new[] { "dividends", "income" },
            "A dividend is a cash payment a company makes to shareholders, usually quarterly. Dividend yield is the annual dividend divided by the share price, expressed as a percentage.",
            "A very high yield can be a warning sign: the price may have fallen because investors expect the dividend to be cut. Yield is a clue, not a promise.",
            "The simulated dividend ETF and bond funds here show yield so you can compare income styles."),
        Article("reading-a-price-chart", "Reading a price chart without fooling yourself", "analysis",
            "Charts show the past clearly and the future not at all. Here is what they are actually good for.",
            new[] { "charts", "analysis" },
            "A price chart is a record of past trades. It can show volatility, trends, and how an asset behaved in stress, which helps you size positions and set alerts.",
            "Patterns that look obvious in hindsight were rarely obvious in advance. Treat chart reading as risk description, not fortune telling.",
            "Switch the simulated history ranges in this app and notice how the story changes with the window."),
        Article("order-types-and-fractional-shares", "Fractional shares and how orders fill", "basics",
            "You do not need the full share price to start; fractional investing buys a dollar amount.",
            new[] { "orders", "fractional" },
            "A fractional share is a slice of one share, bought by dollar amount instead of share count. Ten dollars of a two-hundred-dollar stock buys one twentieth of a share, and gains and losses scale proportionally.",
            "In this simulated app every order fills instantly at the simulated price, with no fees, spreads, or market hours. Real markets add all of those, plus taxes, which is why practice here is mechanics, not a forecast.",
            "Place a small simulated buy and a partial sell to see average cost and remaining shares update."),
    };

    private static LearnArticleEntity Article(
        string slug, string title, string category, string summary,
        string[] tags, params string[] body) =>
        new(slug, title, category, summary, body,
            Math.Max(2, body.Sum(p => p.Split(' ').Length) / 180), tags);

    public static List<GlossaryTermEntity> Glossary() => new()
    {
        new("Asset allocation", "How money is divided among stocks, bonds, cash, and other categories.", "strategy"),
        new("Average cost", "Total dollars spent on a holding divided by shares owned; used to measure gain or loss.", "portfolio"),
        new("Bond", "A loan to a company or government that pays interest and returns principal at maturity.", "basics"),
        new("Day change", "Percentage move in price since the previous close.", "markets"),
        new("Diversification", "Spreading investments so one failure cannot sink the whole portfolio.", "strategy"),
        new("Dividend", "Cash a company pays shareholders from profits.", "income"),
        new("Dividend yield", "Annual dividend divided by share price, as a percentage.", "income"),
        new("Dollar-cost averaging", "Investing a fixed amount on a schedule regardless of price.", "strategy"),
        new("ETF", "Exchange-traded fund: a basket of investments traded as one share.", "basics"),
        new("Fractional share", "A slice of one share bought by dollar amount.", "basics"),
        new("Idempotency key", "A unique ID sent with a request so retries never execute twice.", "technology"),
        new("Index fund", "A fund tracking a published market list instead of picking winners.", "basics"),
        new("Liquidity", "How easily an asset can be bought or sold without moving its price.", "markets"),
        new("Market cap", "Share price multiplied by shares outstanding; the market's value for a company.", "markets"),
        new("Portfolio", "Everything you hold: cash plus all investments.", "portfolio"),
        new("Price alert", "A notification triggered when a price crosses a level you choose.", "tools"),
        new("Recurring investment", "An automatic scheduled purchase of a fixed amount.", "tools"),
        new("Rebalancing", "Buying and selling to return a portfolio to its target allocation.", "strategy"),
        new("Risk tolerance", "How much loss and volatility you can withstand without abandoning your plan.", "risk"),
        new("Share", "One unit of ownership in a company.", "basics"),
        new("Simulated trading", "Practicing with fictional money and prices; results do not predict real markets.", "basics"),
        new("Unrealized gain/loss", "Profit or loss on a holding you still own, based on current price.", "portfolio"),
        new("Volatility", "How much and how fast a price swings.", "risk"),
        new("Watchlist", "A saved list of assets you are following without necessarily owning them.", "tools"),
    };

    public static List<FeedPostEntity> FeedPosts(DateTimeOffset now)
    {
        FeedPostEntity Post(string id, string author, string body, string? symbol,
            double hoursAgo, string[] likers, (string Author, string Body)[] comments)
        {
            var post = new FeedPostEntity
            {
                Id = id, Author = author, Body = body, Symbol = symbol,
                CreatedAtUtc = now.AddHours(-hoursAgo), IsSimulatedSeed = true,
            };
            foreach (var liker in likers) post.LikedBy.Add(liker);
            var i = 0;
            foreach (var (commentAuthor, commentBody) in comments)
                post.Comments.Add(new FeedCommentEntity(
                    $"{id}-c{++i}", commentAuthor, commentBody, now.AddHours(-hoursAgo + i)));
            return post;
        }

        return new List<FeedPostEntity>
        {
            Post("seed-post-1", "Maya (simulated member)",
                "Started a simulated weekly recurring buy into the total-market ETF instead of trying to time dips. The schedule removes my worst impulses.",
                "MKTX", 5, new[] { "practice-investor", "sam", "lee" },
                new[] { ("Sam (simulated member)", "Same here. Boring on purpose is the point.") }),
            Post("seed-post-2", "Devon (simulated member)",
                "Compared my single-stock simulated holding against the dividend ETF history. The ETF line is so much calmer. Diversification lesson learned cheaply.",
                "DIVX", 11, new[] { "maya", "practice-investor" },
                Array.Empty<(string, string)>()),
            Post("seed-post-3", "Priya (simulated member)",
                "Set a price alert below my average cost on a simulated stock so I review the thesis instead of panic-checking the app all day.",
                "NOVA", 26, new[] { "lee" },
                new[] { ("Lee (simulated member)", "Alerts as a review trigger, not a sell trigger. Good framing.") }),
            Post("seed-post-4", "Sam (simulated member)",
                "Bond fund yield looks tempting but I am reading the dividends-and-yield article first. High yield can be a warning, apparently.",
                "BNDX", 49, Array.Empty<string>(), Array.Empty<(string, string)>()),
            Post("seed-post-5", "Lee (simulated member)",
                "Fractional shares finally clicked: I practiced with a $10 simulated buy and watched average cost update on the second buy.",
                "ATLS", 73, new[] { "maya", "devon", "priya", "sam" },
                new[] { ("Maya (simulated member)", "That second-buy average cost math is the whole game.") }),
            Post("seed-post-6", "Northstar Learn (simulated)",
                "New lesson: risk and volatility are not the same thing, and your time horizon decides how much swing you can afford.",
                null, 96, new[] { "practice-investor" }, Array.Empty<(string, string)>()),
        };
    }

    public static List<NotificationEntity> Notifications(DateTimeOffset now) => new()
    {
        new("seed-note-1", NotificationKind.System, "Welcome to Northstar Invest",
            "This is a simulated practice account. Prices and companies are fictional; no real money moves.", false, now.AddDays(-2), null),
        new("seed-note-2", NotificationKind.Learn, "Start with the basics",
            "The Learn library explains stocks, ETFs, diversification, and recurring buys in plain language.", false, now.AddDays(-2).AddHours(1), null),
        new("seed-note-3", NotificationKind.Community, "Community is simulated",
            "Seed posts are labelled simulated members so you can practice posting, liking, and commenting safely.", true, now.AddDays(-1), null),
    };
}
