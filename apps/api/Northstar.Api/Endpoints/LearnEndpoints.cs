// Purpose: Learn library — articles and glossary (original educational
// content about investing concepts; simulated examples, no advice).
using Northstar.Api.Data;
using Northstar.Api.Dtos;
using Northstar.Api.Validation;

namespace Northstar.Api.Endpoints;

public static class LearnEndpoints
{
    public static RouteGroupBuilder MapLearn(this RouteGroupBuilder api)
    {
        api.MapGet("/learn/articles", (string? category, SimulationStore store) =>
                Results.Ok(store.Articles
                    .Where(a => string.IsNullOrWhiteSpace(category)
                        || a.Category.Equals(category, StringComparison.OrdinalIgnoreCase))
                    .Select(a => new LearnArticleSummaryDto(
                        a.Slug, a.Title, a.Category, a.Summary, a.ReadingMinutes, a.Tags))
                    .ToList()))
            .WithTags("Learn").WithSummary("Learn article summaries, optional category filter.");

        api.MapGet("/learn/articles/{slug}", (string slug, SimulationStore store) =>
            {
                var article = store.Articles.FirstOrDefault(a =>
                    a.Slug.Equals(slug, StringComparison.OrdinalIgnoreCase));
                return article is null
                    ? Problems.NotFound($"Unknown article '{slug}'.")
                    : Results.Ok(new LearnArticleDto(
                        article.Slug, article.Title, article.Category, article.Summary,
                        article.Body, article.ReadingMinutes, article.Tags));
            }).WithTags("Learn").WithSummary("One Learn article with full body.");

        api.MapGet("/learn/glossary", (string? q, SimulationStore store) =>
                Results.Ok(store.Glossary
                    .Where(t => string.IsNullOrWhiteSpace(q)
                        || t.Term.Contains(q, StringComparison.OrdinalIgnoreCase)
                        || t.Definition.Contains(q, StringComparison.OrdinalIgnoreCase))
                    .OrderBy(t => t.Term)
                    .Select(t => new GlossaryTermDto(t.Term, t.Definition, t.Category))
                    .ToList()))
            .WithTags("Learn").WithSummary("Glossary terms, optional text filter.");
        return api;
    }
}
