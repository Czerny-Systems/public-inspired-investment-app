// Purpose: simulated community feed. Seed posts are labelled simulated
// members; user posts are practice content in the same store.
using Northstar.Api.Data;
using Northstar.Api.Domain;
using Northstar.Api.Dtos;
using Northstar.Api.Services;
using Northstar.Api.Validation;

namespace Northstar.Api.Endpoints;

public static class FeedEndpoints
{
    public static RouteGroupBuilder MapFeed(this RouteGroupBuilder api)
    {
        api.MapGet("/feed", (string? sort, SimulationStore store, FeedService feed) =>
            {
                var normalized = (sort ?? "ranked").ToLowerInvariant();
                if (normalized is not ("ranked" or "recent"))
                    return Problems.Unprocessable("sort must be 'ranked' or 'recent'.");
                lock (store.SyncRoot)
                {
                    var ranked = feed.Rank(store.Posts, DateTimeOffset.UtcNow, normalized);
                    return Results.Ok(ranked
                        .Select(x => Mapping.Post(x.Post, FeedService.DefaultViewer, x.Score))
                        .ToList());
                }
            }).WithTags("Feed").WithSummary("Simulated community feed (ranked or recent).");

        api.MapPost("/feed/posts", (CreatePostRequest? request, SimulationStore store) =>
            {
                if (request is null) return Problems.Unprocessable("Post body is required.");
                if (Validate.RequiredText(request.Body, "Body", Validate.MaxBodyLength) is { } error)
                    return Problems.Unprocessable(error);
                string? symbol = null;
                if (!string.IsNullOrWhiteSpace(request.Symbol))
                {
                    var asset = store.FindAsset(request.Symbol);
                    if (asset is null)
                        return Problems.Unprocessable($"Unknown simulated asset '{request.Symbol}'.");
                    symbol = asset.Symbol;
                }
                var post = new FeedPostEntity
                {
                    Id = $"post-{Guid.NewGuid():N}"[..20],
                    Author = string.IsNullOrWhiteSpace(request.Author)
                        ? "Practice Investor" : request.Author.Trim(),
                    Body = request.Body!.Trim(), Symbol = symbol,
                    CreatedAtUtc = DateTimeOffset.UtcNow, IsSimulatedSeed = false,
                };
                lock (store.SyncRoot) store.Posts.Insert(0, post);
                return Results.Created($"/api/v1/feed/posts/{post.Id}",
                    Mapping.Post(post, FeedService.DefaultViewer,
                        FeedService.Score(post, DateTimeOffset.UtcNow)));
            }).WithTags("Feed").WithSummary("Create a community post (simulated account).");

        api.MapPost("/feed/posts/{id}/like", (string id, SimulationStore store) =>
            {
                lock (store.SyncRoot)
                {
                    var post = store.Posts.FirstOrDefault(p => p.Id == id);
                    if (post is null) return Problems.NotFound($"Unknown post '{id}'.");
                    // Toggle semantics: liking again unlikes.
                    if (!post.LikedBy.Add(FeedService.DefaultViewer))
                        post.LikedBy.Remove(FeedService.DefaultViewer);
                    return Results.Ok(Mapping.Post(post, FeedService.DefaultViewer,
                        FeedService.Score(post, DateTimeOffset.UtcNow)));
                }
            }).WithTags("Feed").WithSummary("Toggle like on a post.");

        api.MapPost("/feed/posts/{id}/comments",
            (string id, CreateCommentRequest? request, SimulationStore store) =>
            {
                if (request is null) return Problems.Unprocessable("Comment body is required.");
                if (Validate.RequiredText(request.Body, "Body", Validate.MaxCommentLength) is { } error)
                    return Problems.Unprocessable(error);
                lock (store.SyncRoot)
                {
                    var post = store.Posts.FirstOrDefault(p => p.Id == id);
                    if (post is null) return Problems.NotFound($"Unknown post '{id}'.");
                    post.Comments.Add(new FeedCommentEntity(
                        $"comment-{Guid.NewGuid():N}"[..24],
                        string.IsNullOrWhiteSpace(request.Author)
                            ? "Practice Investor" : request.Author.Trim(),
                        request.Body!.Trim(), DateTimeOffset.UtcNow));
                    return Results.Ok(Mapping.Post(post, FeedService.DefaultViewer,
                        FeedService.Score(post, DateTimeOffset.UtcNow)));
                }
            }).WithTags("Feed").WithSummary("Comment on a post.");
        return api;
    }
}
