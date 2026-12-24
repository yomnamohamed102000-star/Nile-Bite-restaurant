# Online Restaurant Platform (Nile Bite Restaurant) — Phase II Documentation

## Project Cover Information
| Attribute | Details |
| :--- | :--- |
| Course | CNC111 — Network and Web Programming (E-JUST) |
| Team Members | Yomna Mohamed Mahmoud (320250297), Habiba Ashraf Gomaa (320250302) |
| Section | 11 |
| Frontend Stack | XHTML 1.0 Strict (5 Pages), External CSS3 (`root/css/style.css`), Modular Vanilla JavaScript (`root/js/script.js`) |
| Data Interchange | JSON (`GET /api/menu`, `POST /api/reservations`, `POST /api/contact`) & XML (`GET /api/reviews.xml`) |
| Backend Stack | ASP.NET Core Minimal API (`Program.cs`, custom `WebRootPath = "root"`) |
| Database | Microsoft SQL Server LocalDB (`NileBiteDB` — 3 Tables) |

---

## 1. Project Description & Objectives
Nile Bite Restaurant is a centralized web platform for a Cairo-based Egyptian charcoal grill restaurant (Nasr City and Maadi branches). Phase II upgrades the Phase I static prototype into a complete full-stack web application featuring W3C-compliant XHTML 1.0 Strict pages, modular JavaScript, client-side and server-side RegEx validation, XML and JSON AJAX data interchange, an ASP.NET Core backend API, and persistent SQL Server storage.

---

## 2. Stakeholder Analysis
| Stakeholder | Role / Interest | Key Needs |
| :--- | :--- | :--- |
| Customers / Visitors | Browse live menu, calculate meal costs with 14% VAT, view deals, read reviews, submit reservations and contact inquiries | Fast responsive UI, accurate EGP prices, clear validation errors, instant booking confirmation |
| Restaurant Owner / Manager | Oversees menu items, pricing, promotions, branch details, and customer inquiries | Reliable database persistence, maintainable codebase, accurate contact and reservation records |
| Restaurant Staff | Confirms phone bookings and answers customer messages | Structured stored records (name, Egyptian mobile, inquiry type, branch, date, guests, notes) |
| Web Hosting / IT Admin | Runs and deploys the platform beyond local lab evaluation | Clean configuration (`appsettings.json`), parameterized SQL security, separated `root/` assets |
| Course Evaluators (TA / Instructor) | Grades compliance with CNC111 Phase I & II rubric | Valid XHTML, external CSS selectors, modular JS, RegEx validation, XML/JSON AJAX, ASP.NET, DB, UML docs |

---

## 3. Functional & Non-Functional Requirements

### Functional Requirements
| ID | Requirement | Description |
| :--- | :--- | :--- |
| FR-01 | Unified Navigation | Consistent 5-link header with `active-link` indicator and responsive mobile menu toggle across all pages |
| FR-02 | Featured Dish Cards | Three signature dish cards on `index.html` using local PNG assets and deep-links to `menu.html` |
| FR-03 | Live Menu via JSON AJAX | `menu.html` loads categorized dishes from SQL Server via `GET /api/menu`, updates the calculator dropdown, and highlights `#kofta`, `#shawarma`, `#molokhia` |
| FR-04 | Guest Reviews via XML AJAX | `index.html` fetches `GET /api/reviews.xml`, parses XML via `DOMParser`, and swaps guest reviews dynamically |
| FR-05 | Meal Cost & 14% VAT Calculator | Validates whole quantity `1-20` with RegEx and returns subtotal, 14% VAT, and total in EGP |
| FR-06 | Offers & Promo Reveal | Displays combo cards, weekly deal schedule, and `NILE15` promo code toggle on `offers.html` |
| FR-07 | Reservation & Inquiry Submission | Validates inputs via client & server RegEx and saves records to `dbo.Reservations` via JSON POST |
| FR-08 | About, FAQ & Branch Switcher | Displays concept/values, local dining/grill gallery, collapsible FAQ accordion, and Nasr City / Maadi branch switcher |
| FR-09 | Contact Message Submission | Validates name, email, and message via client & server RegEx and saves records to `dbo.ContactMessages` |
| FR-10 | Inline Validation Feedback | Displays field-specific messages directly below inputs (no browser `alert()` popups) and reflects server HTTP `400` errors |

### Non-Functional Requirements
| ID | Requirement | Implementation |
| :--- | :--- | :--- |
| NFR-01 | Standards Compliance | All 5 pages follow XHTML 1.0 Strict syntax (closed tags, lowercase, `&#169;`, no inline styles/events) |
| NFR-02 | Separation of Concerns | Structure (`root/*.html`), Presentation (`root/css/style.css`), Behavior (`root/js/script.js`), Server API (`Program.cs`, `Models/`, `Validation/`), Data (`NileBiteDB.sql`, `Data/reviews.xml`) |
| NFR-03 | Security | Parameterized `SqlCommand` queries prevent SQL injection; safe DOM `textContent` prevents XSS; dual client/server RegEx validation |
| NFR-04 | Responsiveness | Flexible card grids, scrollable tables, and media queries at `768px` and `480px` |
| NFR-05 | Cross-Browser Compatibility | Standard XHTML, CSS3 Flexbox, `fetch()`, `DOMParser`, and standard DOM APIs tested for Chrome, Edge, Firefox, Safari |
| NFR-06 | Reliability & Maintainability | Static fallback content remains visible if the API is temporarily offline; `root/` folder and modular files simplify updates |

---

## 4. Validation Rules (Client JS & Server C# RegEx)
| Field | Rule / Pattern | Error Handling |
| :--- | :--- | :--- |
| Full Name / Sender Name | `^[A-Za-zء-ي][A-Za-zء-ي '.-]{1,99}$` | Required, 2-100 English/Arabic letters |
| Egyptian Mobile Phone | `^01[0125][0-9]{8}$` | Required, 11 digits starting with `010`, `011`, `012`, or `015` |
| Email Address | `^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$` | Required, max 150 chars |
| Preferred Date | `^\d{4}-\d{2}-\d{2}$` + valid calendar date + `>= today` | Rejects invalid dates (e.g., `2026-02-30`) and past dates |
| Guests | `^(?:[1-9]\|1[0-9]\|2[0-5])$` | Whole integer between 1 and 25 |
| Calculator Quantity | `^(?:[1-9]\|1[0-9]\|20)$` | Whole integer between 1 and 20 |
| Special Notes | Optional, max 500 chars | Friendly length message if exceeded |
| Contact Message | Required, 5-1000 chars | Friendly length message |

---

## 5. Database Schema (`NileBiteDB`)
Three independent SQL Server tables (`database/NileBiteDB.sql`):
- **`dbo.MenuItems`**: `Id` (PK), `Slug` (UNIQUE), `Name`, `Category`, `Description`, `Price` (`CHECK > 0`), `IsFeatured` (10 seeded items).
- **`dbo.Reservations`**: `Id` (PK), `CustomerName`, `Phone`, `InquiryType`, `BranchName`, `PreferredDate`, `Guests` (`CHECK 1..25`), `Notes`, `CreatedAt`.
- **`dbo.ContactMessages`**: `Id` (PK), `SenderName`, `Email`, `Message`, `CreatedAt`.

---

## 6. REST API Endpoints (ASP.NET Core)
| Method | Route | Content-Type | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/menu` | `application/json` | Returns all rows from `dbo.MenuItems` |
| `GET` | `/api/reviews.xml` | `application/xml` | Serves `Data/reviews.xml` for XML AJAX parsing |
| `POST` | `/api/reservations` | `application/json` | Validates input with RegEx, inserts into `dbo.Reservations`, returns `201` or `400` |
| `POST` | `/api/contact` | `application/json` | Validates input with RegEx, inserts into `dbo.ContactMessages`, returns `201` or `400` |

---

## 7. UML Diagrams (Mermaid Source)

> Render these directly on GitHub or at `https://mermaid.live` to export PNG/SVG images for your printed report.

### 7.1 Use Case Diagram (Architectural View)
```mermaid
flowchart LR
    Customer([Customer / Visitor])
    Staff([Restaurant Staff])

    subgraph NileBite[Online Restaurant Platform - Phase II]
        UC1((Browse Home & XML Reviews))
        UC2((View Live JSON Menu & Highlight Dish))
        UC3((Calculate Meal Cost & 14% VAT))
        UC4((View Offers & Promo Code))
        UC5((Submit Reservation Inquiry))
        UC6((Submit Contact Message))
        UC7((Validate Inputs via RegEx))
        UC8((Persist to SQL Server DB))
    end

    Customer --- UC1
    Customer --- UC2
    Customer --- UC3
    Customer --- UC4
    Customer --- UC5
    Customer --- UC6

    UC5 -. include .-> UC7
    UC6 -. include .-> UC7
    UC5 -. include .-> UC8
    UC6 -. include .-> UC8

    UC5 --- Staff
    UC6 --- Staff
```

### 7.2 Database Schema / Class Overview (ERD)
```mermaid
erDiagram
    MENU_ITEMS {
        int Id PK
        nvarchar Slug UK
        nvarchar Name
        nvarchar Category
        nvarchar Description
        decimal Price
        bit IsFeatured
    }

    RESERVATIONS {
        int Id PK
        nvarchar CustomerName
        nvarchar Phone
        nvarchar InquiryType
        nvarchar BranchName
        date PreferredDate
        int Guests
        nvarchar Notes
        datetime CreatedAt
    }

    CONTACT_MESSAGES {
        int Id PK
        nvarchar SenderName
        nvarchar Email
        nvarchar Message
        datetime CreatedAt
    }
```

### 7.3 Sequence Diagram — Reservation Submission (JSON AJAX + RegEx + SQL Server)
```mermaid
sequenceDiagram
    actor Customer
    participant Browser as reservations.html + script.js
    participant API as ASP.NET Core (Program.cs)
    participant Validator as InputValidators.cs
    participant DB as SQL Server (NileBiteDB)

    Customer->>Browser: Fill form & click Submit Inquiry
    Browser->>Browser: Client-side RegEx validation
    alt Invalid client input
        Browser-->>Customer: Show inline field errors
    else Valid client input
        Browser->>API: POST /api/reservations (JSON)
        API->>Validator: ValidateReservation(req)
        alt Server validation fails
            Validator-->>API: Dictionary of field errors
            API-->>Browser: 400 Bad Request (JSON errors)
            Browser-->>Customer: Highlight fields inline
        else Server validation passes
            API->>DB: INSERT INTO dbo.Reservations (parameterized)
            DB-->>API: New Reservation Id
            API-->>Browser: 201 Created (JSON confirmation + Id)
            Browser-->>Customer: Display confirmation card & reset form
        end
    end
```

### 7.4 Sequence Diagram — XML Reviews & JSON Menu Loading
```mermaid
sequenceDiagram
    actor Customer
    participant Browser as index.html / menu.html (script.js)
    participant API as ASP.NET Core
    participant XML as Data/reviews.xml
    participant DB as SQL Server (dbo.MenuItems)

    Customer->>Browser: Open Home page (index.html)
    Browser->>API: GET /api/reviews.xml
    API->>XML: Read XML file
    API-->>Browser: 200 OK (application/xml)
    Browser->>Browser: DOMParser parses XML nodes

    Customer->>Browser: Open Menu page (menu.html)
    Browser->>API: GET /api/menu
    API->>DB: SELECT * FROM dbo.MenuItems
    DB-->>API: 10 rows
    API-->>Browser: 200 OK (application/json)
    Browser->>Browser: Render tables, dropdown & highlight #hash row
```

---

## 8. Final Lab Submission Checklist
- [ ] Print 1 copy of the CNC111 Phase I & II Cover Sheet with typed English names ordered by ID (`320250297`, `320250302`).
- [ ] Print this updated documentation (export Mermaid diagrams as images first) and attach behind the Cover Sheet.
- [ ] Push `nile-bite/` (without `.vs/`, `bin/`, `obj/`) to GitHub and place the repository QR code on page 1 of the printed report (or burn to CD).
- [ ] Verify W3C XHTML validation on all 5 files inside `NileBiteApp/root/`.
- [ ] Test live SQL Server persistence for both Reservations and Contact forms right before your lab discussion.
