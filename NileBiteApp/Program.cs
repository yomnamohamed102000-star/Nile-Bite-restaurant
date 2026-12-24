using System.Data;
using System.Text.Json;
using Microsoft.Data.SqlClient;
using NileBiteApp.Models;
using NileBiteApp.Validation;

// Configure ASP.NET Core to serve static files from "root/" instead of default "wwwroot/"
var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    WebRootPath = "root"
});

var app = builder.Build();

// Serve static XHTML/CSS/JS/PNG files from root/
app.UseDefaultFiles();
app.UseStaticFiles();

string connectionString = app.Configuration.GetConnectionString("NileBiteDb")
    ?? throw new InvalidOperationException("Connection string 'NileBiteDb' is missing in appsettings.json.");

// ---------------------------------------------------------
// 1. GET JSON: Load all menu items from SQL Server
// ---------------------------------------------------------
app.MapGet("/api/menu", async () =>
{
    var items = new List<MenuItemDto>();

    try
    {
        await using var connection = new SqlConnection(connectionString);
        await connection.OpenAsync();

        const string sql = @"
            SELECT Id, Slug, Name, Category, Description, Price, IsFeatured
            FROM dbo.MenuItems
            ORDER BY Id;";

        await using var command = new SqlCommand(sql, connection);
        await using var reader = await command.ExecuteReaderAsync();

        while (await reader.ReadAsync())
        {
            items.Add(new MenuItemDto(
                Id: reader.GetInt32(reader.GetOrdinal("Id")),
                Slug: reader.GetString(reader.GetOrdinal("Slug")),
                Name: reader.GetString(reader.GetOrdinal("Name")),
                Category: reader.GetString(reader.GetOrdinal("Category")),
                Description: reader.GetString(reader.GetOrdinal("Description")),
                Price: reader.GetDecimal(reader.GetOrdinal("Price")),
                IsFeatured: reader.GetBoolean(reader.GetOrdinal("IsFeatured"))
            ));
        }

        return Results.Ok(new { status = "success", items });
    }
    catch (SqlException ex)
    {
        app.Logger.LogError(ex, "Database error while loading menu items.");
        return Results.Json(
            new { status = "error", message = "Could not load menu items from the database. Please try again later." },
            statusCode: StatusCodes.Status500InternalServerError);
    }
    catch (Exception ex)
    {
        app.Logger.LogError(ex, "Unexpected error while loading menu items.");
        return Results.Json(
            new { status = "error", message = "Could not load menu items right now. Please try again later." },
            statusCode: StatusCodes.Status500InternalServerError);
    }
});

// ---------------------------------------------------------
// 2. GET XML: Serve customer reviews as application/xml
// ---------------------------------------------------------
app.MapGet("/api/reviews.xml", async () =>
{
    string xmlPath = Path.Combine(app.Environment.ContentRootPath, "Data", "reviews.xml");

    if (!File.Exists(xmlPath))
    {
        return Results.NotFound(new { status = "error", message = "Reviews XML file was not found." });
    }

    try
    {
        string xmlContent = await File.ReadAllTextAsync(xmlPath);
        return Results.Content(xmlContent, "application/xml; charset=utf-8");
    }
    catch (Exception ex)
    {
        app.Logger.LogError(ex, "Error reading reviews XML file.");
        return Results.Json(
            new { status = "error", message = "Could not load guest reviews right now. Please try again later." },
            statusCode: StatusCodes.Status500InternalServerError);
    }
});

// ---------------------------------------------------------
// 3. POST JSON: Validate & save reservation inquiry
// ---------------------------------------------------------
app.MapPost("/api/reservations", async (HttpRequest httpRequest) =>
{
    if (!httpRequest.HasJsonContentType())
    {
        return Results.BadRequest(new { status = "error", message = "Request Content-Type must be application/json." });
    }

    ReservationRequest? req;
    try
    {
        req = await httpRequest.ReadFromJsonAsync<ReservationRequest>();
    }
    catch (JsonException)
    {
        return Results.BadRequest(new
        {
            status = "error",
            message = "Invalid request format. Make sure guests is sent as a whole number."
        });
    }

    if (req is null)
    {
        return Results.BadRequest(new { status = "error", message = "Request body cannot be empty." });
    }

    var errors = InputValidators.ValidateReservation(req, out DateTime parsedDate);
    if (errors.Count > 0)
    {
        return Results.BadRequest(new
        {
            status = "error",
            message = "Please fix the highlighted fields and try again.",
            errors
        });
    }

    string customerName = req.CustomerName!.Trim();
    string phone = req.Phone!.Trim();
    string inquiryType = req.InquiryType!.Trim();
    string branchName = req.BranchName!.Trim();
    int guests = req.Guests!.Value;
    string notes = req.Notes?.Trim() ?? string.Empty;

    try
    {
        await using var connection = new SqlConnection(connectionString);
        await connection.OpenAsync();

        const string sql = @"
            INSERT INTO dbo.Reservations
                (CustomerName, Phone, InquiryType, BranchName, PreferredDate, Guests, Notes)
            OUTPUT INSERTED.Id
            VALUES
                (@CustomerName, @Phone, @InquiryType, @BranchName, @PreferredDate, @Guests, @Notes);";

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@CustomerName", SqlDbType.NVarChar, 100).Value = customerName;
        command.Parameters.Add("@Phone", SqlDbType.NVarChar, 11).Value = phone;
        command.Parameters.Add("@InquiryType", SqlDbType.NVarChar, 50).Value = inquiryType;
        command.Parameters.Add("@BranchName", SqlDbType.NVarChar, 50).Value = branchName;
        command.Parameters.Add("@PreferredDate", SqlDbType.Date).Value = parsedDate.Date;
        command.Parameters.Add("@Guests", SqlDbType.Int).Value = guests;
        command.Parameters.Add("@Notes", SqlDbType.NVarChar, 500).Value =
            string.IsNullOrEmpty(notes) ? DBNull.Value : notes;

        int newId = Convert.ToInt32(await command.ExecuteScalarAsync());

        return Results.Created($"/api/reservations/{newId}", new
        {
            status = "success",
            message = "Inquiry received and saved successfully!",
            reservationId = newId,
            data = new
            {
                customerName,
                phone,
                inquiryType,
                branchName,
                preferredDate = parsedDate.ToString("yyyy-MM-dd"),
                guests
            }
        });
    }
    catch (SqlException ex)
    {
        app.Logger.LogError(ex, "Database error while saving reservation.");
        return Results.Json(
            new { status = "error", message = "Could not save your reservation right now. Please try again later." },
            statusCode: StatusCodes.Status500InternalServerError);
    }
    catch (Exception ex)
    {
        app.Logger.LogError(ex, "Unexpected error while saving reservation.");
        return Results.Json(
            new { status = "error", message = "Could not save your reservation right now. Please try again later." },
            statusCode: StatusCodes.Status500InternalServerError);
    }
});

// ---------------------------------------------------------
// 4. POST JSON: Validate & save contact message
// ---------------------------------------------------------
app.MapPost("/api/contact", async (HttpRequest httpRequest) =>
{
    if (!httpRequest.HasJsonContentType())
    {
        return Results.BadRequest(new { status = "error", message = "Request Content-Type must be application/json." });
    }

    ContactRequest? req;
    try
    {
        req = await httpRequest.ReadFromJsonAsync<ContactRequest>();
    }
    catch (JsonException)
    {
        return Results.BadRequest(new { status = "error", message = "Invalid JSON payload." });
    }

    if (req is null)
    {
        return Results.BadRequest(new { status = "error", message = "Request body cannot be empty." });
    }

    var errors = InputValidators.ValidateContact(req);
    if (errors.Count > 0)
    {
        return Results.BadRequest(new
        {
            status = "error",
            message = "Please fix the highlighted fields and try again.",
            errors
        });
    }

    string senderName = req.SenderName!.Trim();
    string email = req.Email!.Trim();
    string message = req.Message!.Trim();

    try
    {
        await using var connection = new SqlConnection(connectionString);
        await connection.OpenAsync();

        const string sql = @"
            INSERT INTO dbo.ContactMessages (SenderName, Email, Message)
            OUTPUT INSERTED.Id
            VALUES (@SenderName, @Email, @Message);";

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@SenderName", SqlDbType.NVarChar, 100).Value = senderName;
        command.Parameters.Add("@Email", SqlDbType.NVarChar, 150).Value = email;
        command.Parameters.Add("@Message", SqlDbType.NVarChar, 1000).Value = message;

        int newId = Convert.ToInt32(await command.ExecuteScalarAsync());

        return Results.Created($"/api/contact/{newId}", new
        {
            status = "success",
            message = "Your message has been sent and saved!",
            messageId = newId,
            data = new { senderName, email }
        });
    }
    catch (SqlException ex)
    {
        app.Logger.LogError(ex, "Database error while saving contact message.");
        return Results.Json(
            new { status = "error", message = "Could not save your message right now. Please try again later." },
            statusCode: StatusCodes.Status500InternalServerError);
    }
    catch (Exception ex)
    {
        app.Logger.LogError(ex, "Unexpected error while saving contact message.");
        return Results.Json(
            new { status = "error", message = "Could not save your message right now. Please try again later." },
            statusCode: StatusCodes.Status500InternalServerError);
    }
});

app.Run();
