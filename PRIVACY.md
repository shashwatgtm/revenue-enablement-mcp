# Revenue Enablement privacy policy

The published version is at https://revenue-enablement.gtmhelix.com/privacy/.

Last updated 13 November 2026

## Who we are

Revenue Enablement is built and run by Shashwat Ghosh, Helix GTM Consulting. Contact: [shashwat@gtmhelix.com](mailto:shashwat@gtmhelix.com).

## What this site receives

- **Web forms.** When you press Run on a tool page, your browser sends the fields you filled in to `https://revenue-enablement.gtmhelix.com/api/tools/<tool>`. The form also has one hidden field that people never see or fill in; it exists to catch automated spam.
- **AI assistants.** When Claude or another assistant calls a tool through `https://revenue-enablement.gtmhelix.com/mcp`, the server receives the tool name and that call's inputs. It does not receive your chat history, account details or files.

## How it is used and stored

- The inputs are used once, inside that request, to build the answer. The web form and the MCP address are two small functions that call the same tool code.
- Inputs and answers are not stored: there is no database or file storage for them. Web and MCP answers are sent with `Cache-Control: no-store`.
- **Company lookups (draft of 4 December 2026, not yet published).** Each tool looks up the company you name (the buyer, prospect, account or competitor). To do that, the server sends that company's name or website domain, and nothing else you typed, to public sources: the company's own website (robots.txt is respected), Wikidata, the GLEIF legal entity register and, for US filers, SEC EDGAR. Private and local network addresses are never fetched. The lookup result (public company facts only) is kept in the function's memory for up to 10 minutes so a second call about the same company is faster; it is never written to disk. No personal data is looked up.
- Our code does not log your inputs or the answers.
- The page does not save what you type in your browser either. It is gone when you close or reload the page.
- There are no accounts or advertising; Google Analytics runs in consent mode and sets no analytics cookies until the visitor selects Accept, Ahrefs Web Analytics sets no cookies, and the choice is kept in the browser (localStorage "helix-consent"). Visit analytics loads 1 second after the page and sends only the page path and the kind of lead (form thank-you page, Calendly click, email click or connect link click), never a form field, an email address, a tool input or a tool answer, in addition to the tool usage count below. Fonts are served from this site.

## Usage counts

Since 17 October 2026, each call to a tool adds one record to a usage count, kept in Netlify's storage for this site. It shows us which tools people use. Each record holds only:

- The day of the call (records made before 13 November 2026 also hold the time).
- This site's name and the tool's name.
- One word for the kind of app that made the call, such as `claude`, `chatgpt` or `browser`. It is read from the User-Agent header the app sends.
- Whether the call came from a web form or an AI assistant.

It never holds your inputs, the answer, your IP address or the full User-Agent. Nothing in a record says who you are. To use the tools without being counted, use the local version described below.

## Limits that protect the service

- Rate limits: 30 web form requests and 300 MCP requests per minute from one IP address. Netlify counts requests per IP address for this; we do not see or keep those counts.
- On the web forms, requests larger than 32,000 bytes, and top-level text fields longer than 6,000 characters or lists longer than 50 items, are refused before the tool runs (fields inside a list or object count toward the 32,000 bytes). MCP calls larger than 262,144 bytes, batches of several calls, document fields (`known_contacts`, `account_notes` and `deal_details`) longer than 100,000 characters and other text fields longer than 4,000 characters are refused before the tool runs.

## Who else processes data

- **Netlify** hosts the site and the functions, and stores the usage counts. Like any web host it processes each request, including your IP address, and keeps its own platform logs under its policy: [netlify.com/privacy](https://www.netlify.com/privacy/).
- If you use an AI assistant, its provider (for example Anthropic for Claude) handles your conversation under its own policy.

- **Public data sources** (company lookups only): the company's own website, Wikidata (Wikimedia Foundation), GLEIF and the US SEC receive the company name or domain in each lookup request, under their own terms.

We do not sell or share data with anyone else.

## Retention and your rights

We keep no inputs or answers, so there is nothing of yours for us to find, correct or delete. From 13 November 2026, usage count records keep only the day of the call, not the time, and every record is deleted after 90 days. They cannot be linked to you, so we cannot find or delete one person's records. Netlify's platform logs are kept by Netlify under its policy. Questions: [shashwat@gtmhelix.com](mailto:shashwat@gtmhelix.com).

## Local version

The npm package (@shashwatgtmalpha/revenue-enablement-mcp) runs on your own computer and sends nothing to us. Its company lookups go from your computer straight to the public sources listed above.

## Changes

We will update this page if the handling of data changes. The date at the top shows the latest version.
