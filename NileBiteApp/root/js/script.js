/* =========================================================
   Nile Bite Restaurant — Phase II Modular JavaScript
   - Zero inline handlers (all bound via DOMContentLoaded)
   - Reusable functions with parameters and return values
   - Client-side RegEx validation matching InputValidators.cs
   - XML AJAX (/api/reviews.xml) via DOMParser
   - JSON AJAX (/api/menu, /api/reservations, /api/contact)
   - Safe DOM updates (zero innerHTML, zero alert())
   ========================================================= */

"use strict";

/* --- SHARED CONFIGURATION & REGEX PATTERNS --- */
var REGEX_RULES = {
    // Letters (English or Arabic), spaces, apostrophes, dots, hyphens (2-100 chars)
    name: /^[A-Za-z\u0621-\u064A][A-Za-z\u0621-\u064A '.-]{1,99}$/,
    // 11-digit Egyptian mobile number starting with 010, 011, 012, or 015
    egyptianPhone: /^01[0125][0-9]{8}$/,
    // Standard email format
    email: /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/,
    // ISO calendar date YYYY-MM-DD
    isoDate: /^\d{4}-\d{2}-\d{2}$/,
    // Positive whole integers
    qtyRange: /^(?:[1-9]|1[0-9]|20)$/,
    guestsRange: /^(?:[1-9]|1[0-9]|2[0-5])$/
};

var ALLOWED_INQUIRY_TYPES = [
    "Table Reservation",
    "Takeaway Order Inquiry",
    "Group / Family Event"
];

var ALLOWED_BRANCHES = [
    "Nasr City Branch",
    "Maadi Branch"
];

var BRANCH_DATA = {
    nasr: {
        title: "Nasr City Branch (Main)",
        address: "45 Abbas El-Akkad Street, Nasr City, Cairo, Egypt",
        phone: "0100-555-0191 / 19842",
        hours: "Sat–Wed: 12:00 PM – 1:00 AM | Thu–Fri: 12:00 PM – 2:00 AM"
    },
    maadi: {
        title: "Maadi Branch",
        address: "18 Road 9, Maadi, Cairo, Egypt",
        phone: "0100-555-0192 / 19842",
        hours: "Sat–Wed: 1:00 PM – 12:30 AM | Thu–Fri: 1:00 PM – 1:30 AM"
    }
};

/* Fallback data used ONLY if XML AJAX is unreachable (overwritten when /api/reviews.xml loads) */
var REVIEWS_CACHE = [
    {
        id: 1,
        quote: "Best mixed grill platter in Cairo! Generous portions and very fast service.",
        author: "Ahmed Hassan",
        location: "Nasr City"
    },
    {
        id: 2,
        quote: "Their online menu made it so easy for our family to plan dinner before visiting.",
        author: "Sara Mahmoud",
        location: "Maadi"
    },
    {
        id: 3,
        quote: "Affordable student meals and fresh ingredients every single time.",
        author: "Omar Youssef",
        location: "Heliopolis"
    }
];
var VAT_RATE = 0.14;

/* --- HELPER UTILITIES (MODULAR, WITH RETURN VALUES) --- */

/**
 * Formats a numeric amount as Egyptian Pounds (e.g., "185.00 EGP").
 */
function formatEgp(amount) {
    return Number(amount).toFixed(2) + " EGP";
}

/**
 * Computes meal subtotal, VAT amount, and grand total.
 * Returns an object { subtotal, vat, total }.
 */
function calculateBillTotals(unitPrice, quantity, vatRate) {
    var subtotal = unitPrice * quantity;
    var vat = subtotal * vatRate;
    var total = subtotal + vat;
    return {
        subtotal: subtotal,
        vat: vat,
        total: total
    };
}

/**
 * Safely creates a DOM element with optional className and textContent.
 */
function createTextElement(tagName, text, className) {
    var el = document.createElement(tagName);
    if (className) {
        el.className = className;
    }
    if (text !== undefined && text !== null) {
        el.textContent = String(text);
    }
    return el;
}

/**
 * Clears all child nodes from a container element.
 */
function clearElement(element) {
    while (element && element.firstChild) {
        element.removeChild(element.firstChild);
    }
}

/**
 * Displays or clears an inline error message directly under a field.
 */
function setFieldError(inputId, errorId, message) {
    var inputEl = document.getElementById(inputId);
    var errorEl = document.getElementById(errorId);

    if (message) {
        if (inputEl) {
            inputEl.classList.add("input-error");
        }
        if (errorEl) {
            errorEl.textContent = message;
            errorEl.classList.remove("hidden");
        }
    } else {
        if (inputEl) {
            inputEl.classList.remove("input-error");
        }
        if (errorEl) {
            errorEl.textContent = "";
            errorEl.classList.add("hidden");
        }
    }
}

/**
 * Clears all errors in a form map and hides its summary error banner.
 */
function clearFormFeedback(fieldMap, errorBannerId, successBannerId) {
    var key;
    for (key in fieldMap) {
        if (Object.prototype.hasOwnProperty.call(fieldMap, key)) {
            setFieldError(fieldMap[key].inputId, fieldMap[key].errorId, "");
        }
    }
    var errBox = document.getElementById(errorBannerId);
    if (errBox) {
        clearElement(errBox);
        errBox.classList.add("hidden");
    }
    var okBox = document.getElementById(successBannerId);
    if (okBox) {
        clearElement(okBox);
        okBox.classList.add("hidden");
    }
}

/**
 * Displays a message inside a banner element (error or success).
 */
function showBannerMessage(elementId, headingText, detailText) {
    var box = document.getElementById(elementId);
    if (!box) {
        return;
    }
    clearElement(box);
    if (headingText) {
        box.appendChild(createTextElement("strong", headingText));
    }
    if (detailText) {
        box.appendChild(createTextElement("p", detailText));
    }
    box.classList.remove("hidden");
}

/* --- VALIDATION FUNCTIONS (REUSABLE REGEX, RETURN VALUES) --- */

/**
 * Returns today's date at local midnight (00:00:00).
 */
function getLocalToday() {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Parses a YYYY-MM-DD string and rejects invalid calendar dates (e.g., 2026-02-30).
 * Returns a Date object or null.
 */
function parseValidIsoDate(dateText) {
    if (!REGEX_RULES.isoDate.test(dateText)) {
        return null;
    }
    var parts = dateText.split("-");
    var year = parseInt(parts[0], 10);
    var month = parseInt(parts[1], 10);
    var day = parseInt(parts[2], 10);
    var date = new Date(year, month - 1, day);

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return null;
    }
    return date;
}

/**
 * Validates a person's name (English or Arabic letters).
 * Returns an error string, or "" when valid.
 */
function validateName(value, requiredMessage) {
    if (value === "") {
        return requiredMessage;
    }
    if (!REGEX_RULES.name.test(value)) {
        return "Enter a valid name (2-100 letters, no digits or special symbols).";
    }
    return "";
}

/**
 * Validates an 11-digit Egyptian mobile number.
 */
function validateEgyptianPhone(value) {
    if (value === "") {
        return "Egyptian mobile number is required.";
    }
    if (!REGEX_RULES.egyptianPhone.test(value)) {
        return "Enter a valid 11-digit Egyptian mobile number starting with 010, 011, 012, or 015.";
    }
    return "";
}

/**
 * Validates an email address.
 */
function validateEmail(value) {
    if (value === "") {
        return "Email address is required.";
    }
    if (value.length > 150 || !REGEX_RULES.email.test(value)) {
        return "Enter a valid email address (e.g., name@example.com).";
    }
    return "";
}

/**
 * Validates preferred reservation date (format + valid calendar day + today or future).
 */
function validateFutureDate(value) {
    if (value === "") {
        return "Preferred date is required.";
    }
    var parsed = parseValidIsoDate(value);
    if (!parsed) {
        return "Enter a valid date in YYYY-MM-DD format (e.g., 2026-12-28).";
    }
    if (parsed < getLocalToday()) {
        return "Preferred date cannot be in the past.";
    }
    return "";
}

/**
 * Validates an integer within a strict regex range.
 */
function validateIntegerWithRegex(rawValue, regex, errorMessage) {
    if (!regex.test(rawValue)) {
        return { valid: false, value: null, error: errorMessage };
    }
    return { valid: true, value: parseInt(rawValue, 10), error: "" };
}

/**
 * Validates the complete reservation payload client-side.
 * Returns { isValid, errors, parsedGuests }.
 */
function validateReservationForm(data) {
    var errors = {};
    var nameErr = validateName(data.customerName, "Full name is required.");
    var phoneErr = validateEgyptianPhone(data.phone);
    var dateErr = validateFutureDate(data.preferredDate);
    var guestsCheck = validateIntegerWithRegex(
        data.guestsRaw,
        REGEX_RULES.guestsRange,
        "Number of guests must be a whole number between 1 and 25."
    );

    if (nameErr) {
        errors.customerName = nameErr;
    }
    if (phoneErr) {
        errors.phone = phoneErr;
    }
    if (ALLOWED_INQUIRY_TYPES.indexOf(data.inquiryType) === -1) {
        errors.inquiryType = "Please select a valid inquiry type.";
    }
    if (ALLOWED_BRANCHES.indexOf(data.branchName) === -1) {
        errors.branchName = "Please select either Nasr City Branch or Maadi Branch.";
    }
    if (dateErr) {
        errors.preferredDate = dateErr;
    }
    if (!guestsCheck.valid) {
        errors.guests = guestsCheck.error;
    }
    if (data.notes.length > 500) {
        errors.notes = "Special notes cannot exceed 500 characters.";
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors: errors,
        parsedGuests: guestsCheck.value
    };
}

/**
 * Validates the complete contact payload client-side.
 * Returns { isValid, errors }.
 */
function validateContactForm(data) {
    var errors = {};
    var nameErr = validateName(data.senderName, "Your name is required.");
    var emailErr = validateEmail(data.email);

    if (nameErr) {
        errors.senderName = nameErr;
    }
    if (emailErr) {
        errors.email = emailErr;
    }
    if (data.message === "") {
        errors.message = "Please enter your message.";
    } else if (data.message.length < 5 || data.message.length > 1000) {
        errors.message = "Message must be between 5 and 1000 characters.";
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors: errors
    };
}

/**
 * Maps a dictionary of validation errors to inline field error elements.
 */
function renderFieldErrors(errors, fieldMap) {
    var key;
    for (key in errors) {
        if (Object.prototype.hasOwnProperty.call(errors, key) && fieldMap[key]) {
            setFieldError(fieldMap[key].inputId, fieldMap[key].errorId, errors[key]);
        }
    }
}

/* --- AJAX HELPERS (JSON & XML) --- */

/**
 * Serializes a JS object to JSON, sends a POST request, and safely parses JSON response.
 */
function sendJsonPost(url, payload) {
    return fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
        },
        body: JSON.stringify(payload)
    }).then(function (response) {
        return response.text().then(function (rawText) {
            var parsedBody = {};
            if (rawText) {
                try {
                    parsedBody = JSON.parse(rawText);
                } catch (err) {
                    parsedBody = { status: "error", message: "Unexpected non-JSON response from server." };
                }
            }
            return {
                ok: response.ok,
                status: response.status,
                body: parsedBody
            };
        });
    });
}

/**
 * Parses an XML string using DOMParser and extracts <review> records.
 * Returns an array of { id, quote, author, location }, or throws on malformed XML.
 */
function parseReviewsXml(xmlText) {
    var parser = new DOMParser();
    var xmlDoc = parser.parseFromString(xmlText, "application/xml");

    if (xmlDoc.getElementsByTagName("parsererror").length > 0) {
        throw new Error("Invalid XML returned from server.");
    }

    var nodes = xmlDoc.getElementsByTagName("review");
    var parsed = [];
    var i;

    for (i = 0; i < nodes.length; i++) {
        var node = nodes[i];
        var idAttr = parseInt(node.getAttribute("id"), 10);
        var quoteEl = node.getElementsByTagName("quote")[0];
        var authorEl = node.getElementsByTagName("author")[0];
        var locEl = node.getElementsByTagName("location")[0];

        parsed.push({
            id: isNaN(idAttr) ? (i + 1) : idAttr,
            quote: quoteEl ? quoteEl.textContent.trim() : "",
            author: authorEl ? authorEl.textContent.trim() : "",
            location: locEl ? locEl.textContent.trim() : ""
        });
    }

    return parsed;
}

/* --- GLOBAL: Mobile Navigation Toggle --- */
function toggleMobileMenu() {
    var navList = document.getElementById("main-nav-list");
    if (navList) {
        navList.classList.toggle("show-nav");
    }
}

/* --- PAGE 1 (HOME): XML AJAX Reviews Loader & Switcher --- */
function showReview(reviewNumber) {
    var quoteElement = document.getElementById("review-quote");
    var authorElement = document.getElementById("review-author");
    if (!quoteElement || !authorElement) {
        return false;
    }

    var selected = null;
    var i;
    for (i = 0; i < REVIEWS_CACHE.length; i++) {
        if (REVIEWS_CACHE[i].id === reviewNumber) {
            selected = REVIEWS_CACHE[i];
            break;
        }
    }

    if (!selected) {
        if (typeof console !== "undefined" && console.warn) {
            console.warn("Review #" + reviewNumber + " is unavailable.");
        }
        return false;
    }

    quoteElement.textContent = '"' + selected.quote + '"';
    authorElement.textContent = "- " + selected.author + ", " + selected.location;
    return true;
}

function loadReviewsFromXml() {
    var reviewBox = document.getElementById("review-box");
    if (!reviewBox) {
        return;
    }

    fetch("/api/reviews.xml", { headers: { "Accept": "application/xml" } })
        .then(function (response) {
            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }
            return response.text();
        })
        .then(function (xmlText) {
            var parsed = parseReviewsXml(xmlText);
            if (parsed.length > 0) {
                REVIEWS_CACHE = parsed;
                showReview(1);
            }
        })
        .catch(function (err) {
            if (typeof console !== "undefined" && console.warn) {
                console.warn("Using fallback reviews; /api/reviews.xml could not be loaded:", err);
            }
        });
}

/* --- PAGE 2 (MENU): JSON AJAX Loader, Highlighting & VAT Calculator --- */
function groupMenuItemsByCategory(items) {
    var groups = {
        "Appetizers & Starters": [],
        "Main Courses": [],
        "Desserts & Beverages": []
    };
    var i;
    for (i = 0; i < items.length; i++) {
        var cat = items[i].category;
        if (!groups[cat]) {
            groups[cat] = [];
        }
        groups[cat].push(items[i]);
    }
    return groups;
}

function renderMenuTable(tbodyId, items) {
    var tbody = document.getElementById(tbodyId);
    if (!tbody || !items || items.length === 0) {
        return;
    }
    clearElement(tbody);

    var i;
    for (i = 0; i < items.length; i++) {
        var item = items[i];
        var tr = document.createElement("tr");
        tr.id = item.slug;
        tr.appendChild(createTextElement("td", item.name));
        tr.appendChild(createTextElement("td", item.description));
        tr.appendChild(createTextElement("td", formatEgp(item.price)));
        tbody.appendChild(tr);
    }
}

function populateDishDropdown(items) {
    var select = document.getElementById("dish-select");
    if (!select || !items || items.length === 0) {
        return;
    }
    clearElement(select);

    var i;
    for (i = 0; i < items.length; i++) {
        var item = items[i];
        var option = document.createElement("option");
        option.value = String(item.price);
        option.textContent = item.name + " (" + formatEgp(item.price) + ")";
        if (item.slug === "kofta") {
            option.selected = true;
        }
        select.appendChild(option);
    }
}

function highlightDishFromHash() {
    var previous = document.querySelectorAll("tr.highlight-dish");
    var i;
    for (i = 0; i < previous.length; i++) {
        previous[i].classList.remove("highlight-dish");
    }
    var hash = window.location.hash;
    if (hash === "") {
        return false;
    }
    var dishId = hash.substring(1);
    var dishRow = document.getElementById(dishId);
    if (!dishRow) {
        return false;
    }
    dishRow.classList.add("highlight-dish");
    if (typeof dishRow.scrollIntoView === "function") {
        dishRow.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    return true;
}

function loadMenuFromJsonApi() {
    var mainsBody = document.getElementById("menu-mains-body");
    if (!mainsBody) {
        return;
    }

    fetch("/api/menu", { headers: { "Accept": "application/json" } })
        .then(function (response) {
            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }
            return response.json();
        })
        .then(function (payload) {
            if (!payload || payload.status !== "success" || !Array.isArray(payload.items)) {
                throw new Error("Malformed JSON payload.");
            }
            var grouped = groupMenuItemsByCategory(payload.items);
            renderMenuTable("menu-appetizers-body", grouped["Appetizers & Starters"]);
            renderMenuTable("menu-mains-body", grouped["Main Courses"]);
            renderMenuTable("menu-desserts-body", grouped["Desserts & Beverages"]);
            populateDishDropdown(payload.items);
            highlightDishFromHash();
        })
        .catch(function (err) {
            highlightDishFromHash();
            if (typeof console !== "undefined" && console.warn) {
                console.warn("Using static menu snapshot; /api/menu could not be loaded:", err);
            }
        });
}

function calculateMealCost() {
    var selectEl = document.getElementById("dish-select");
    var qtyEl = document.getElementById("dish-qty");
    var resultBox = document.getElementById("calc-result");

    if (!selectEl || !qtyEl || !resultBox) {
        return false;
    }

    var price = parseFloat(selectEl.value);
    var qtyText = qtyEl.value.trim();
    var qtyCheck = validateIntegerWithRegex(
        qtyText,
        REGEX_RULES.qtyRange,
        "Please enter a whole number quantity between 1 and 20."
    );

    if (!qtyCheck.valid || isNaN(price)) {
        setFieldError("dish-qty", "err-dish-qty", qtyCheck.error || "Please select a valid dish.");
        resultBox.textContent = "";
        return false;
    }

    setFieldError("dish-qty", "err-dish-qty", "");
    var totals = calculateBillTotals(price, qtyCheck.value, VAT_RATE);

    resultBox.textContent =
        "Subtotal: " + formatEgp(totals.subtotal) + " | " +
        "14% VAT: " + formatEgp(totals.vat) + " | " +
        "Estimated Total: " + formatEgp(totals.total);
    return true;
}

/* --- PAGE 3 (OFFERS): Show / Hide Promo Code --- */
function togglePromoCode() {
    var promoBox = document.getElementById("promo-code-box");
    if (promoBox) {
        promoBox.classList.toggle("hidden");
    }
}

/* --- PAGE 4 (RESERVATIONS): RegEx Validation & JSON AJAX POST --- */
var RESERVATION_FIELD_MAP = {
    customerName: { inputId: "res-name", errorId: "err-res-name" },
    phone: { inputId: "res-phone", errorId: "err-res-phone" },
    inquiryType: { inputId: "res-type", errorId: "err-res-type" },
    branchName: { inputId: "res-branch", errorId: "err-res-branch" },
    preferredDate: { inputId: "res-date", errorId: "err-res-date" },
    guests: { inputId: "res-guests", errorId: "err-res-guests" },
    notes: { inputId: "res-notes", errorId: "err-res-notes" }
};

function renderReservationConfirmation(body) {
    var box = document.getElementById("booking-confirmation");
    if (!box) {
        return;
    }
    clearElement(box);
    var d = body.data || {};
    box.appendChild(createTextElement("h3", "Inquiry Confirmed! (Ref #" + body.reservationId + ")"));

    var p1 = document.createElement("p");
    p1.appendChild(document.createTextNode("Thank you, "));
    p1.appendChild(createTextElement("strong", d.customerName));
    p1.appendChild(document.createTextNode(". Your "));
    p1.appendChild(createTextElement("strong", d.inquiryType));
    p1.appendChild(document.createTextNode(" request has been received."));
    box.appendChild(p1);

    var p2 = createTextElement(
        "p",
        "Branch: " + d.branchName + " | Date: " + d.preferredDate + " | Guests: " + d.guests
    );
    box.appendChild(p2);

    var p3 = document.createElement("p");
    p3.appendChild(document.createTextNode("Our team will confirm shortly via phone at "));
    p3.appendChild(createTextElement("strong", d.phone));
    p3.appendChild(document.createTextNode("."));
    box.appendChild(p3);

    box.classList.remove("hidden");
}

function submitReservation(event) {
    if (event) {
        event.preventDefault();
    }

    var form = document.getElementById("reservation-form");
    var submitBtn = document.getElementById("res-submit-btn");
    clearFormFeedback(RESERVATION_FIELD_MAP, "booking-error", "booking-confirmation");

    var rawData = {
        customerName: document.getElementById("res-name").value.trim(),
        phone: document.getElementById("res-phone").value.trim(),
        inquiryType: document.getElementById("res-type").value,
        branchName: document.getElementById("res-branch").value,
        preferredDate: document.getElementById("res-date").value.trim(),
        guestsRaw: document.getElementById("res-guests").value.trim(),
        notes: document.getElementById("res-notes").value.trim()
    };

    var check = validateReservationForm(rawData);
    if (!check.isValid) {
        renderFieldErrors(check.errors, RESERVATION_FIELD_MAP);
        showBannerMessage(
            "booking-error",
            "Please fix the highlighted fields above.",
            "Check your name, 11-digit Egyptian mobile number, future date (YYYY-MM-DD), and guest count."
        );
        return false;
    }

    var payload = {
        customerName: rawData.customerName,
        phone: rawData.phone,
        inquiryType: rawData.inquiryType,
        branchName: rawData.branchName,
        preferredDate: rawData.preferredDate,
        guests: check.parsedGuests,
        notes: rawData.notes
    };

    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting...";

    sendJsonPost("/api/reservations", payload)
        .then(function (res) {
            if (res.ok && res.body.status === "success") {
                renderReservationConfirmation(res.body);
                if (form) {
                    form.reset();
                }
            } else {
                if (res.body && res.body.errors) {
                    renderFieldErrors(res.body.errors, RESERVATION_FIELD_MAP);
                }
                showBannerMessage(
                    "booking-error",
                    "Submission failed.",
                    (res.body && res.body.message) ? res.body.message : "Please review your details and try again."
                );
            }
        })
        .catch(function () {
            showBannerMessage(
                "booking-error",
                "Could not reach the server.",
                "Please check your connection and try again, or call our hotline at 19842."
            );
        })
        .then(function () {
            submitBtn.disabled = false;
            submitBtn.textContent = "Submit Inquiry";
        });

    return true;
}

/* --- PAGE 5 (ABOUT & CONTACT): FAQ, Branch Switcher & Contact AJAX POST --- */
function toggleFaq(answerId) {
    var answer = document.getElementById(answerId);
    if (answer) {
        answer.classList.toggle("hidden");
    }
}

function switchBranch(branchKey) {
    var branch = BRANCH_DATA[branchKey];
    if (!branch) {
        return false;
    }
    document.getElementById("branch-title").textContent = branch.title;
    document.getElementById("branch-address").textContent = branch.address;
    document.getElementById("branch-phone").textContent = branch.phone;
    document.getElementById("branch-hours").textContent = branch.hours;

    var nasrBtn = document.getElementById("branch-btn-nasr");
    var maadiBtn = document.getElementById("branch-btn-maadi");
    if (nasrBtn && maadiBtn) {
        nasrBtn.classList.toggle("btn-secondary", branchKey !== "nasr");
        maadiBtn.classList.toggle("btn-secondary", branchKey !== "maadi");
    }
    return true;
}

var CONTACT_FIELD_MAP = {
    senderName: { inputId: "contact-name", errorId: "err-contact-name" },
    email: { inputId: "contact-email", errorId: "err-contact-email" },
    message: { inputId: "contact-message", errorId: "err-contact-message" }
};

function renderContactConfirmation(body) {
    var box = document.getElementById("contact-status");
    if (!box) {
        return;
    }
    clearElement(box);
    var d = body.data || {};
    var p = document.createElement("p");
    p.appendChild(createTextElement("strong", "Message Sent! (Ref #" + body.messageId + ") "));
    p.appendChild(document.createTextNode("Thank you, " + d.senderName + ". Our manager will reply to "));
    p.appendChild(createTextElement("em", d.email));
    p.appendChild(document.createTextNode(" soon."));
    box.appendChild(p);
    box.classList.remove("hidden");
}

function submitContactForm(event) {
    if (event) {
        event.preventDefault();
    }

    var form = document.getElementById("contact-form");
    var submitBtn = document.getElementById("contact-submit-btn");
    clearFormFeedback(CONTACT_FIELD_MAP, "contact-error", "contact-status");

    var payload = {
        senderName: document.getElementById("contact-name").value.trim(),
        email: document.getElementById("contact-email").value.trim(),
        message: document.getElementById("contact-message").value.trim()
    };

    var check = validateContactForm(payload);
    if (!check.isValid) {
        renderFieldErrors(check.errors, CONTACT_FIELD_MAP);
        showBannerMessage(
            "contact-error",
            "Please fix the highlighted fields above.",
            "Enter a valid name, email address, and a message between 5 and 1000 characters."
        );
        return false;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";

    sendJsonPost("/api/contact", payload)
        .then(function (res) {
            if (res.ok && res.body.status === "success") {
                renderContactConfirmation(res.body);
                if (form) {
                    form.reset();
                }
            } else {
                if (res.body && res.body.errors) {
                    renderFieldErrors(res.body.errors, CONTACT_FIELD_MAP);
                }
                showBannerMessage(
                    "contact-error",
                    "Could not send message.",
                    (res.body && res.body.message) ? res.body.message : "Please review your inputs and try again."
                );
            }
        })
        .catch(function () {
            showBannerMessage(
                "contact-error",
                "Could not reach the server.",
                "Please check your connection and try again, or email us at info@nilebite-eg.com."
            );
        })
        .then(function () {
            submitBtn.disabled = false;
            submitBtn.textContent = "Send Message";
        });

    return true;
}

/* --- EVENT BINDING ON PAGE LOAD --- */
function initNileBite() {
    // Global mobile menu toggle
    var menuBtn = document.getElementById("menu-toggle-btn");
    if (menuBtn) {
        menuBtn.addEventListener("click", toggleMobileMenu);
    }

    // Home page reviews (XML AJAX)
    var rev1 = document.getElementById("review-btn-1");
    var rev2 = document.getElementById("review-btn-2");
    var rev3 = document.getElementById("review-btn-3");
    if (rev1) {
        rev1.addEventListener("click", function () { showReview(1); });
    }
    if (rev2) {
        rev2.addEventListener("click", function () { showReview(2); });
    }
    if (rev3) {
        rev3.addEventListener("click", function () { showReview(3); });
    }
    loadReviewsFromXml();

    // Menu page (JSON AJAX + calculator + hash highlight)
    var calcBtn = document.getElementById("calc-btn");
    if (calcBtn) {
        calcBtn.addEventListener("click", calculateMealCost);
    }
    if (document.getElementById("menu-mains-body")) {
        window.addEventListener("hashchange", highlightDishFromHash);
    }
    loadMenuFromJsonApi();

    // Offers page promo toggle
    var promoBtn = document.getElementById("promo-toggle-btn");
    if (promoBtn) {
        promoBtn.addEventListener("click", togglePromoCode);
    }

    // Reservations form submit
    var resForm = document.getElementById("reservation-form");
    if (resForm) {
        resForm.addEventListener("submit", submitReservation);
    }

    // About page FAQ, branch switcher & contact form submit
    var faqPairs = [
        ["faq-btn-1", "faq1"],
        ["faq-btn-2", "faq2"],
        ["faq-btn-3", "faq3"]
    ];
    faqPairs.forEach(function (pair) {
        var btn = document.getElementById(pair[0]);
        if (btn) {
            btn.addEventListener("click", function () { toggleFaq(pair[1]); });
        }
    });

    var nasrBtn = document.getElementById("branch-btn-nasr");
    var maadiBtn = document.getElementById("branch-btn-maadi");
    if (nasrBtn) {
        nasrBtn.addEventListener("click", function () { switchBranch("nasr"); });
    }
    if (maadiBtn) {
        maadiBtn.addEventListener("click", function () { switchBranch("maadi"); });
    }

    var contactForm = document.getElementById("contact-form");
    if (contactForm) {
        contactForm.addEventListener("submit", submitContactForm);
    }
}

document.addEventListener("DOMContentLoaded", initNileBite);
