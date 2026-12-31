// Purpose: community feed ranking. Transparent score: engagement with
// exponential recency decay, so new posts can surface and old viral
// posts fade. Deterministic given the same clock (testable).
using Northstar.Api.Domain;

namespace Northstar.Api.Services;

public sealed class FeedService
{
    public const string DefaultViewer = "practice-investor";

    public static double Score(FeedPostEntity post, DateTimeOffset now)
    {
        var ageHours = Math.Max(0, (now - post.CreatedAtUtc).TotalHours);
        var engagement = 1.0 + post.LikedBy.Count * 2.0 + post.Comments.Count * 3.0;
        return engagement * Math.Exp(-ageHours / 72.0);
    }

    public IReadOnlyList<(FeedPostEntity Post, double Score)> Rank(
        IEnumerable<FeedPostEntity> posts, DateTimeOffset now, string sort = "ranked")
    {
        var scored = posts.Select(p => (Post: p, Score: Score(p, now)));
        return sort.Equals("recent", StringComparison.OrdinalIgnoreCase)
            ? scored.OrderByDescending(x => x.Post.CreatedAtUtc).ToList()
            : scored.OrderByDescending(x => x.Score)
                    .ThenByDescending(x => x.Post.CreatedAtUtc).ToList();
    }
}
