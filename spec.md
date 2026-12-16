# One-Page Spec: Lakeview Home Services website

Filled in from a five-question interview. Items marked **(assumption)** were not covered in the interview; please check them under "Open questions and assumptions."

## 1. Goal
Homeowners in the Denver area can see Lakeview Home Services' services and prices and ask for a repair online.

## 2. Audience
- Homeowners in the Denver, Colorado area looking for home repairs.
- Lakeview staff, who receive service requests by email at requests@example.com. **(assumption)**

## 3. Must-haves (day one)
- **Home** page.
- **Services** page with five service types: Plumbing, Electrical, Heating and Cooling, Appliance Repair, and Handyman.
- **Pricing** page with three Home Care Plans in US dollars and a Monthly/Annual toggle.
- **Request Service** page with a form that opens the visitor's email app with their details filled in, addressed to requests@example.com.
- Phone number (303) 555-0199 shown on the site.

## 4. Look and feel
- Friendly and trustworthy.
- Navy blue and white, with an orange accent.
- Plain, simple language.
- Must work well on a phone.

## 5. Constraints
- US English spelling and wording.
- Currency: US dollars (USD).
- Plain HTML, CSS and JavaScript, with no build step.
- All website files go in a folder called `docs`.
- No real customer details anywhere on the site or in sample content.

## 6. Sample content
- **Company:** Lakeview Home Services, home repair in Denver, Colorado.
- **Phone:** (303) 555-0199
- **Request email:** requests@example.com
- **Services:** Plumbing, Electrical, Heating and Cooling, Appliance Repair, Handyman.
- **Home Care Plans:**

  | Plan | Monthly | Annual |
  |---|---|---|
  | Basic | $19 a month | $190 a year |
  | Plus | $39 a month | $390 a year |
  | Premium | $69 a month | $690 a year |

## Not in scope (for now)
**(assumption)** Not discussed in the interview; proposed for the first version:
- Online payments or signing up for a plan online.
- Customer accounts or logins.
- An online booking calendar.
- A server or database: requests go only through the visitor's email app.

## Open questions and assumptions
- **What each Home Care Plan includes** (visits per year, services covered, repair discounts). Not answered yet; Claude will use clearly marked placeholder features until this is filled in.
- **Service descriptions:** only the five service names were given. Claude will write a short plain-language description for each. **(assumption)**
- **Staff:** assumed staff only read requests in the requests@example.com inbox and need nothing else on the site. **(assumption)**
- **Request form fields:** assumed name, phone, email, street address, service type (one of the five), preferred date, and a description of the problem. **(assumption)**
- **Email app requirement:** the form only works if the visitor has an email app set up. Assumed the page also shows the phone number and the email address as a fallback. **(assumption)**
- **Annual pricing:** each annual price equals 10 months of the monthly price (about 17% off). Assumed the toggle says "2 months free" with Annual. **(assumption)**
- **Existing page:** assumed the current `docs/index.html` is replaced by the new Home page. **(assumption)**
- **Request email address:** requests@example.com is a placeholder; a real inbox is needed before launch.
