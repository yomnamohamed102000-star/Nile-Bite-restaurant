# Nile Bite Restaurant — Phase II (CNC111)

Full-stack web project for **E-JUST — Network and Web Programming (CNC111)** using **XHTML 1.0 Strict**, **CSS3**, **Modular JavaScript (Client RegEx + JSON & XML AJAX)**, **ASP.NET Core Minimal API**, and **SQL Server LocalDB**.

## Team Members (Section 11)
| ID | Full Name |
| :--- | :--- |
| 320250297 | Yomna Mohamed Mahmoud |
| 320250302 | Habiba Ashraf Gomaa |

## Project Layout
```text
nile-bite/
├── .gitignore
├── README.md
├── database/
│   └── NileBiteDB.sql            # 3-table SQL Server schema & seed data
├── docs/
│   └── NileBite_Phase2_Documentation.md
└── NileBiteApp/
    ├── NileBiteApp.csproj
    ├── Program.cs                # Uses WebRootPath = "root"
    ├── appsettings.json          # LocalDB connection string
    ├── Properties/
    │   └── launchSettings.json   # Local port http://localhost:5050
    ├── Data/
    │   └── reviews.xml           # XML data source for AJAX reviews
    ├── Models/
    │   └── ApiModels.cs          # DTOs & request models
    ├── Validation/
    │   └── InputValidators.cs    # Server-side RegEx validation
    └── root/                     # Static web root (renamed from wwwroot)
        ├── index.html
        ├── menu.html
        ├── offers.html
        ├── reservations.html
        ├── about.html
        ├── css/style.css
        ├── js/script.js
        └── images/               # Local PNG assets
```

## How to Run in VS Code

### 1. Start SQL Server LocalDB & Run the Database Script
Open a terminal in VS Code:
```powershell
sqllocaldb start MSSQLLocalDB
```
Connect the **SQL Server (mssql)** extension to `(localdb)\MSSQLLocalDB` using **Windows Authentication**, open `database/NileBiteDB.sql`, and press `Ctrl + Shift + E` to create `NileBiteDB` (`MenuItems`, `Reservations`, `ContactMessages`) and seed the 10 menu items.

### 2. Run the ASP.NET Core Server
```powershell
cd NileBiteApp
dotnet restore
dotnet run
```
> **SDK Version Note:** `NileBiteApp.csproj` targets `net10.0`. If `dotnet run` reports a .NET runtime/SDK mismatch, check `dotnet --list-sdks` and update `<TargetFramework>` in `NileBiteApp/NileBiteApp.csproj` to match your installed major version (e.g., `net8.0` or `net9.0`).

### 3. Open and Test
- **Website Home:** `http://localhost:5050/` (serves `root/index.html`)
- **JSON Menu Endpoint:** `http://localhost:5050/api/menu`
- **XML Reviews Endpoint:** `http://localhost:5050/api/reviews.xml`
- **Submit Reservation (JSON POST):** `http://localhost:5050/reservations.html`
- **Submit Contact Message (JSON POST):** `http://localhost:5050/about.html`

> Check saved rows inside VS Code SQL Server sidebar -> `NileBiteDB` -> `Tables` -> right-click `dbo.Reservations` or `dbo.ContactMessages` -> **Select Top 1000**.

## Key Features Mapped to CNC111 Rubric (25 Marks)
- **HTML / XHTML (2):** All 5 pages pass XHTML 1.0 Strict syntax rules (closed tags, lowercase, `&#169;`, no inline CSS/JS, no HTML5-only attributes).
- **CSS (2):** External `root/css/style.css` organized into Element, Combinator, Class, ID, and Responsive Media Query sections.
- **JavaScript (2):** Modular `root/js/script.js` with `addEventListener`, reusable parameterized functions with `return` values, and safe DOM manipulation (zero `alert()`, zero `innerHTML`).
- **Validation (2):** Matching client-side (JS) and server-side (C#) RegEx validation with inline user-friendly messages.
- **XML & JSON AJAX (1):** Reviews fetched and parsed from `/api/reviews.xml` via `DOMParser`; Menu loaded and forms submitted via JSON `fetch()`.
- **ASP.NET Core Backend (5):** Minimal API serving static files from `root/` and parameterized SQL endpoints.
- **SQL Server Database (5):** `MenuItems`, `Reservations`, and `ContactMessages` tables in `NileBiteDB`.
- **Functionality & UX (4):** Live menu highlighting (`#kofta`, `#shawarma`, `#molokhia`), 14% VAT bill calculator, local offline PNG assets, loading states, responsive layout.
- **Documentation (2):** See `docs/NileBite_Phase2_Documentation.md`.
