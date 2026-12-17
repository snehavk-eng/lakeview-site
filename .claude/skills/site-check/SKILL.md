---
name: site-check
description: Check the Lakeview website in docs/ against spec.md - pages and links, all six prices, phone and email, image descriptions and form labels - and report the results. Report only; never changes files. Use when asked to run /site-check or to check the site against the spec.
---

# Site check

Check the website in `docs/` against `spec.md` and report what you find.

## The rule: report only

- **Never change, create, move or delete any file in the repository**, even to fix a problem you find. Don't commit or push.
- If something fails, describe it in the report and stop. Offer to fix it only after the report, and wait for the user to ask.
- Put any temporary files (copies, screenshots, server logs) in your scratchpad folder, not in the repository.
- Stop any local web server you start.

## How to run it

1. Read `spec.md` for the expected pages, prices, phone number and email address. If the spec has changed, check against the new values, not the ones in the examples below.
2. Run the bundled script from the repository root. It serves `docs/` on a local port, checks the site in a headless browser, and prints the results. It doesn't write any files.

   ```bash
   node .claude/skills/site-check/scripts/check-site.js docs spec.md
   ```

   The script needs Playwright with Chromium. If it can't run, do the same checks by hand by reading the HTML, CSS and JavaScript files, and say in the report that the browser checks were done by reading the files instead.
3. Read the script's output. Look into anything marked `FAIL` before reporting it, so you can explain the cause.
4. Write the report in the format below.

## The checks

**1. Pages and links**
- Every page the spec lists (Home, Services, Pricing, Request Service) is in the menu, and each menu link opens a page that exists.
- The menu is the same on every page.
- Every link between pages works, including links to a section of a page (`page.html#section`).
- Each "Request … service" button on the Services page opens the form with that service already chosen.

**2. Prices**
- All six prices on the Pricing page match the spec's Home Care Plans table: each plan's monthly price, and its annual price after choosing Annual.
- Switching back to Monthly shows the monthly prices again.
- The "or $… a year" notes under the monthly prices match the spec.
- With JavaScript turned off, the page shows the monthly prices.
- Any price mentioned on another page (for example "plans start at $19 a month" on Home) matches the spec.

**3. Phone and email**
- The spec's phone number, (303) 555-0199, appears on every page. Every tap-to-call link dials `tel:+13035550199`, and no other phone number appears.
- The spec's email address, requests@example.com, appears on every page, and every email link uses it.
- The request form sends to that email address.

**4. Images and form labels**
- Every image has a text description. A purely decorative image or icon passes if it is hidden from screen readers (`aria-hidden="true"` or `alt=""`) and sits next to text that says the same thing.
- Every form field has a visible label linked to it.

## Report format

Write the report in your reply, in plain, non-technical language, in US English.

1. Start with **"All clear."** if every check passes. Otherwise start with a short **"Needs attention"** list: one line per problem, saying what is wrong and on which page.
2. Say which version you checked (the branch and latest commit) and that no files were changed.
3. Then a **Report** section with one heading per check, each marked **pass** or **fail**:
   - **1. Pages and links:** the pages in the menu, how many links were checked, and any broken ones.
   - **2. Prices:** a table with columns Plan, Spec monthly, Site monthly, Spec annual, Site annual. Then a line each for switching back to Monthly, the notes, the page with JavaScript off, and prices on other pages.
   - **3. Phone and email:** whether both appear on every page, whether every link is correct, and where the form sends to.
   - **4. Images and form labels:** how many images and icons there are and how they're described, and how many form fields have labels.
4. End with a short **Outside these checks** note listing any placeholders the spec still marks as open (for example placeholder plan features or the placeholder email address), without treating them as failures.
