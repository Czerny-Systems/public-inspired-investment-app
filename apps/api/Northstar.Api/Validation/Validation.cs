// Purpose: shared input validation + RFC 9457 problem-details helpers.
// One place for rules so endpoints never duplicate them.
namespace Northstar.Api.Validation;

public static class Validate
{
    public const int MaxNameLength = 80;
    public const int MaxBodyLength = 2000;
    public const int MaxCommentLength = 1000;

    public static string? RequiredText(string? value, string field, int maxLength = MaxNameLength)
    {
        if (string.IsNullOrWhiteSpace(value)) return $"{field} is required.";
        if (value.Trim().Length > maxLength) return $"{field} must be at most {maxLength} characters.";
        return null;
    }

    public static string? PositiveAmount(decimal amount, string field = "Amount")
        => amount <= 0 ? $"{field} must be greater than $0." : null;

    public static string NormalizeSymbol(string symbol) => symbol.Trim().ToUpperInvariant();

    public static string? OneOf(string? value, string field, params string[] allowed)
        => value is not null && allowed.Contains(value, StringComparer.OrdinalIgnoreCase)
            ? null
            : $"{field} must be one of: {string.Join(", ", allowed)}.";
}

public static class Problems
{
    public static IResult NotFound(string detail) =>
        Results.Problem(detail, statusCode: StatusCodes.Status404NotFound, title: "Not found");
    public static IResult Unprocessable(string detail) =>
        Results.Problem(detail, statusCode: StatusCodes.Status422UnprocessableEntity, title: "Validation failed");
    public static IResult Conflict(string detail) =>
        Results.Problem(detail, statusCode: StatusCodes.Status409Conflict, title: "Conflict");
}
