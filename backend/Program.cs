using System.Collections.Concurrent;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy
            .WithOrigins("http://localhost:5173", "http://localhost:3000")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddSingleton<InMemoryStore>();

var app = builder.Build();

app.UseCors();

app.MapGet("/", () => Results.Ok("Crypto Exchange .NET API running"));

// Auth endpoints
app.MapPost("/api/auth/register", (RegisterRequest request, InMemoryStore store) =>
{
    if (string.IsNullOrWhiteSpace(request.Email) ||
        string.IsNullOrWhiteSpace(request.Password) ||
        string.IsNullOrWhiteSpace(request.FullName))
    {
        return Results.BadRequest(new { message = "Email, password and full name are required." });
    }

    if (store.Users.Any(u => string.Equals(u.Email, request.Email, StringComparison.OrdinalIgnoreCase)))
    {
        return Results.BadRequest(new { message = "An account with this email already exists." });
    }

    var user = new User
    {
        Id = Guid.NewGuid(),
        Email = request.Email,
        Password = request.Password, // DEMO ONLY – do not store passwords in plain text
        FullName = request.FullName,
        KycStatus = "not_submitted"
    };

    store.Users.Add(user);

    var token = store.CreateSession(user.Id);

    return Results.Ok(new AuthResponse(user.ToDto(), token));
});

app.MapPost("/api/auth/login", (LoginRequest request, InMemoryStore store) =>
{
    var user = store.Users.FirstOrDefault(u =>
        string.Equals(u.Email, request.Email, StringComparison.OrdinalIgnoreCase) &&
        u.Password == request.Password);

    if (user is null)
    {
        return Results.BadRequest(new { message = "Invalid email or password." });
    }

    var token = store.CreateSession(user.Id);
    return Results.Ok(new AuthResponse(user.ToDto(), token));
});

app.MapGet("/api/auth/me", (HttpContext http, InMemoryStore store) =>
{
    var user = store.GetUserFromRequest(http);
    return user is null
        ? Results.Unauthorized()
        : Results.Ok(user.ToDto());
});

// Placeholder Google OAuth login – returns a demo Google user
app.MapPost("/api/auth/google-demo", (InMemoryStore store) =>
{
    var email = $"demo-google-user+{Guid.NewGuid():N}@example.com";

    var user = new User
    {
        Id = Guid.NewGuid(),
        Email = email,
        Password = string.Empty,
        FullName = "Google Demo User",
        GoogleId = Guid.NewGuid().ToString("N"),
        KycStatus = "not_submitted"
    };

    store.Users.Add(user);
    var token = store.CreateSession(user.Id);
    return Results.Ok(new AuthResponse(user.ToDto(), token));
});

// KYC endpoints
app.MapGet("/api/kyc", (HttpContext http, InMemoryStore store) =>
{
    var user = store.GetUserFromRequest(http);
    if (user is null) return Results.Unauthorized();

    var profile = store.Kycs.FirstOrDefault(k => k.UserId == user.Id);
    return Results.Ok(new
    {
        status = user.KycStatus ?? "not_submitted",
        profile
    });
});

app.MapPost("/api/kyc", (HttpContext http, KycRequest request, InMemoryStore store) =>
{
    var user = store.GetUserFromRequest(http);
    if (user is null) return Results.Unauthorized();

    if (string.IsNullOrWhiteSpace(request.FullName) ||
        string.IsNullOrWhiteSpace(request.DateOfBirth) ||
        string.IsNullOrWhiteSpace(request.Address) ||
        string.IsNullOrWhiteSpace(request.IdNumber))
    {
        return Results.BadRequest(new { message = "All KYC fields are required." });
    }

    var existing = store.Kycs.FirstOrDefault(k => k.UserId == user.Id);
    if (existing is null)
    {
        existing = new KycProfile { UserId = user.Id };
        store.Kycs.Add(existing);
    }

    existing.FullName = request.FullName;
    existing.DateOfBirth = request.DateOfBirth;
    existing.Address = request.Address;
    existing.IdNumber = request.IdNumber;
    existing.Status = "pending_review";

    // Demo auto-approval
    user.KycStatus = "approved";
    existing.Status = "approved";

    return Results.Ok(new { status = user.KycStatus });
});

// Markets & orders
app.MapGet("/api/markets", (HttpContext http, InMemoryStore store) =>
{
    var user = store.GetUserFromRequest(http);
    if (user is null) return Results.Unauthorized();

    return Results.Ok(store.Markets);
});

app.MapGet("/api/orders", (HttpContext http, InMemoryStore store) =>
{
    var user = store.GetUserFromRequest(http);
    if (user is null) return Results.Unauthorized();

    var orders = store.Orders.Where(o => o.UserId == user.Id).ToList();
    return Results.Ok(orders);
});

app.MapPost("/api/orders", (HttpContext http, OrderRequest request, InMemoryStore store) =>
{
    var user = store.GetUserFromRequest(http);
    if (user is null) return Results.Unauthorized();

    if (!string.Equals(user.KycStatus, "approved", StringComparison.OrdinalIgnoreCase))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    var market = store.Markets.FirstOrDefault(m =>
        string.Equals(m.Symbol, request.Symbol, StringComparison.OrdinalIgnoreCase));

    if (market is null)
    {
        return Results.BadRequest(new { message = "Unknown market symbol." });
    }

    if (request.Quantity <= 0)
    {
        return Results.BadRequest(new { message = "Quantity must be positive." });
    }

    var side = string.Equals(request.Side, "sell", StringComparison.OrdinalIgnoreCase)
        ? "sell"
        : "buy";

    var order = new Order
    {
        Id = Guid.NewGuid(),
        UserId = user.Id,
        Symbol = market.Symbol,
        Side = side,
        Quantity = request.Quantity,
        Price = market.Price,
        CreatedAt = DateTime.UtcNow
    };

    store.Orders.Add(order);
    return Results.Ok(order);
});

app.Run();

// Models and in-memory store

record RegisterRequest(string Email, string Password, string FullName);
record LoginRequest(string Email, string Password);
record KycRequest(string FullName, string DateOfBirth, string Address, string IdNumber);
record OrderRequest(string Symbol, string Side, decimal Quantity);

record UserDto(Guid Id, string Email, string FullName, string KycStatus);
record AuthResponse(UserDto User, string Token);

class User
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty; // DEMO ONLY
    public string FullName { get; set; } = string.Empty;
    public string? GoogleId { get; set; }
    public string KycStatus { get; set; } = "not_submitted";
}

class KycProfile
{
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string DateOfBirth { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string IdNumber { get; set; } = string.Empty;
    public string Status { get; set; } = "not_submitted";
}

class Market
{
    public string Symbol { get; set; } = string.Empty;
    public string Base { get; set; } = string.Empty;
    public string Quote { get; set; } = string.Empty;
    public decimal Price { get; set; }
}

class Order
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string Symbol { get; set; } = string.Empty;
    public string Side { get; set; } = string.Empty;
    public decimal Quantity { get; set; }
    public decimal Price { get; set; }
    public DateTime CreatedAt { get; set; }
}

class InMemoryStore
{
    public List<User> Users { get; } = new();
    public List<KycProfile> Kycs { get; } = new();
    public List<Order> Orders { get; } = new();
    public List<Market> Markets { get; } =
    [
        new Market { Symbol = "BTC-USD", Base = "BTC", Quote = "USD", Price = 45000m },
        new Market { Symbol = "ETH-USD", Base = "ETH", Quote = "USD", Price = 3200m },
        new Market { Symbol = "SOL-USD", Base = "SOL", Quote = "USD", Price = 110m }
    ];

    private readonly ConcurrentDictionary<string, Guid> _sessions = new();

    public string CreateSession(Guid userId)
    {
        var token = Convert.ToBase64String(Guid.NewGuid().ToByteArray());
        _sessions[token] = userId;
        return token;
    }

    public User? GetUserFromRequest(HttpContext httpContext)
    {
        var authHeader = httpContext.Request.Headers.Authorization.ToString();
        if (string.IsNullOrWhiteSpace(authHeader) || !authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        var token = authHeader["Bearer ".Length..].Trim();
        if (string.IsNullOrWhiteSpace(token)) return null;

        if (!_sessions.TryGetValue(token, out var userId))
        {
            return null;
        }

        return Users.FirstOrDefault(u => u.Id == userId);
    }
}

static class UserExtensions
{
    public static UserDto ToDto(this User user) =>
        new(user.Id, user.Email, user.FullName, user.KycStatus);
}

