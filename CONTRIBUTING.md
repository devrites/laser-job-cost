# Contributing to Laser Job Cost

Describe the version, browser, pricing method, currency and units. Give steps with fictional data and show both the expected calculation and the displayed result. Leave out customer details, actual rates and drawings.

Add a regression test to `estimate.test.js` for pricing, `dxf.test.js` for geometry and timing or `trial.test.js` for workshop comparisons. Run `node --test` with Node.js 20 or newer. Document changes to rounding or the worked examples. For any interface change check the following in a current browser.

- Use each pricing method on desktop and a narrow screen. Try tab navigation and an empty required field.
- Switch from a price per hour to a price per minute. The old rate must clear. Switching kg to lb must clear both weight and unit price.
- Test a currency with zero, two and three decimal places. Test canceling, clearing and manually converting entered prices.
- Confirm that a customer print or copied message hides costs and markup, including after printing an internal worksheet.
- Load the sample DXF. Check preview, layer selection, unit changes and a missing or unsupported entity. Confirm that invalid drawings clear the quote.
- Save and reopen a job, compare the Excel totals and delete the test copy. Check the customer PDF with and without a logo.
- In a fresh test profile, check that practice leaves the count at zero. Save a fictional plan with markup and tax and confirm the trial copies only the underlying cost. Test partial measurements, reload, a completed comparison, private backup and restore. Confirm the summary omits all entered identifiers and amounts.
- Follow the [trial guide](TRIALS.md) and confirm the local build works without network access.

Keep the application dependency-free. The price engine is in `estimate.js`, geometry and batch math in `dxf.js`, drawing controls in `drawing.js`, saved jobs and Excel export in `export.js`, workshop comparisons in `trial.js`, trial entry and backup in `workshop.js`, general interaction in `app.js` and the screen and print styles in `style.css`. No build step is required.
