namespace NileBiteApp.Models;

public record MenuItemDto(
    int Id,
    string Slug,
    string Name,
    string Category,
    string Description,
    decimal Price,
    bool IsFeatured
);

public class ReservationRequest
{
    public string? CustomerName { get; set; }
    public string? Phone { get; set; }
    public string? InquiryType { get; set; }
    public string? BranchName { get; set; }
    public string? PreferredDate { get; set; }
    public int? Guests { get; set; }
    public string? Notes { get; set; }
}

public class ContactRequest
{
    public string? SenderName { get; set; }
    public string? Email { get; set; }
    public string? Message { get; set; }
}
