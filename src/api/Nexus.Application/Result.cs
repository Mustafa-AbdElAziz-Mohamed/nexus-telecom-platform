namespace Nexus.Application;

/// <summary>Outcome of a use case. Status is the HTTP status the API should answer with.</summary>
public sealed class Result<T>
{
    public bool Success { get; }
    public T? Value { get; }
    public int Status { get; }
    public string? Error { get; }

    private Result(bool success, T? value, int status, string? error)
    {
        Success = success;
        Value = value;
        Status = status;
        Error = error;
    }

    public static Result<T> Ok(T value) => new(true, value, 200, null);
    public static Result<T> Created(T value) => new(true, value, 201, null);
    public static Result<T> Fail(int status, string error) => new(false, default, status, error);
    public static Result<T> BadRequest(string error) => Fail(400, error);
    public static Result<T> NotFound(string error = "The requested item was not found.") => Fail(404, error);
    public static Result<T> Conflict(string error) => Fail(409, error);
}

public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Total, int Page, int PageSize)
{
    public static int NormalizePage(int page) => page < 1 ? 1 : page;
    public static int NormalizeSize(int size, int max = 100) => size < 1 ? 20 : Math.Min(size, max);
}
