using System.Globalization;
using System.Text.RegularExpressions;
using NileBiteApp.Models;

namespace NileBiteApp.Validation;

public static class InputValidators
{
    // Letters (English or Arabic), spaces, apostrophes, dots, hyphens (2-100 chars)
    // Matched identically in root/js/script.js
    private static readonly Regex NameRegex =
        new(@"^[A-Za-zء-ي][A-Za-zء-ي '.-]{1,99}$", RegexOptions.Compiled);

    // Egyptian mobile: 11 digits starting with 010, 011, 012, or 015
    private static readonly Regex EgyptianPhoneRegex =
        new(@"^01[0125][0-9]{8}$", RegexOptions.Compiled);

    // Standard email format
    private static readonly Regex EmailRegex =
        new(@"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$", RegexOptions.Compiled);

    // ISO date format: YYYY-MM-DD
    private static readonly Regex DateFormatRegex =
        new(@"^\d{4}-\d{2}-\d{2}$", RegexOptions.Compiled);

    private static readonly HashSet<string> AllowedInquiryTypes = new(StringComparer.Ordinal)
    {
        "Table Reservation",
        "Takeaway Order Inquiry",
        "Group / Family Event"
    };

    private static readonly HashSet<string> AllowedBranches = new(StringComparer.Ordinal)
    {
        "Nasr City Branch",
        "Maadi Branch"
    };

    public static Dictionary<string, string> ValidateReservation(
        ReservationRequest req, out DateTime parsedDate)
    {
        var errors = new Dictionary<string, string>();
        parsedDate = default;

        string name = req.CustomerName?.Trim() ?? string.Empty;
        string phone = req.Phone?.Trim() ?? string.Empty;
        string inquiryType = req.InquiryType?.Trim() ?? string.Empty;
        string branchName = req.BranchName?.Trim() ?? string.Empty;
        string dateText = req.PreferredDate?.Trim() ?? string.Empty;
        string notes = req.Notes?.Trim() ?? string.Empty;

        if (string.IsNullOrEmpty(name))
        {
            errors["customerName"] = "Full name is required.";
        }
        else if (!NameRegex.IsMatch(name))
        {
            errors["customerName"] = "Enter a valid name (2-100 letters, no digits or special symbols).";
        }

        if (string.IsNullOrEmpty(phone))
        {
            errors["phone"] = "Egyptian mobile number is required.";
        }
        else if (!EgyptianPhoneRegex.IsMatch(phone))
        {
            errors["phone"] = "Enter a valid 11-digit Egyptian mobile number starting with 010, 011, 012, or 015.";
        }

        if (!AllowedInquiryTypes.Contains(inquiryType))
        {
            errors["inquiryType"] = "Please select a valid inquiry type.";
        }

        if (!AllowedBranches.Contains(branchName))
        {
            errors["branchName"] = "Please select either Nasr City Branch or Maadi Branch.";
        }

        if (string.IsNullOrEmpty(dateText))
        {
            errors["preferredDate"] = "Preferred date is required.";
        }
        else if (!DateFormatRegex.IsMatch(dateText) ||
                 !DateTime.TryParseExact(dateText, "yyyy-MM-dd", CultureInfo.InvariantCulture,
                     DateTimeStyles.None, out parsedDate))
        {
            errors["preferredDate"] = "Enter a valid date in YYYY-MM-DD format (e.g., 2026-12-28).";
        }
        else if (parsedDate.Date < DateTime.Today)
        {
            errors["preferredDate"] = "Preferred date cannot be in the past.";
        }

        if (req.Guests is null || req.Guests < 1 || req.Guests > 25)
        {
            errors["guests"] = "Number of guests must be a whole number between 1 and 25.";
        }

        if (notes.Length > 500)
        {
            errors["notes"] = "Special notes cannot exceed 500 characters.";
        }

        return errors;
    }

    public static Dictionary<string, string> ValidateContact(ContactRequest req)
    {
        var errors = new Dictionary<string, string>();

        string name = req.SenderName?.Trim() ?? string.Empty;
        string email = req.Email?.Trim() ?? string.Empty;
        string message = req.Message?.Trim() ?? string.Empty;

        if (string.IsNullOrEmpty(name))
        {
            errors["senderName"] = "Your name is required.";
        }
        else if (!NameRegex.IsMatch(name))
        {
            errors["senderName"] = "Enter a valid name (2-100 letters, no digits or special symbols).";
        }

        if (string.IsNullOrEmpty(email))
        {
            errors["email"] = "Email address is required.";
        }
        else if (email.Length > 150 || !EmailRegex.IsMatch(email))
        {
            errors["email"] = "Enter a valid email address (e.g., name@example.com).";
        }

        if (string.IsNullOrEmpty(message))
        {
            errors["message"] = "Please enter your message.";
        }
        else if (message.Length < 5 || message.Length > 1000)
        {
            errors["message"] = "Message must be between 5 and 1000 characters.";
        }

        return errors;
    }
}
