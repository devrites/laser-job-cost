# Contributing to Laser Job Cost

Describe the version, browser, pricing method, currency and units. Give steps with fictional data and show both the expected calculation and the displayed result. Leave out customer details, actual rates and drawings.

For formula changes add a regression test in `estimate.test.js`. Run `node --test estimate.test.js` with Node.js 20 or newer. Document changes to rounding or the worked examples. For any interface change check the following in a current browser.

- Use each pricing method on desktop and a narrow screen. Try tab navigation and an empty required field.
- Switch from a price per hour to a price per minute. The old rate must clear. Switching kg to lb must clear both weight and unit price.
- Test a currency with zero, two and three decimal places. Test canceling, clearing and manually converting entered prices.
- Confirm that a customer print or copied message hides costs and markup, including after printing an internal worksheet.
- Follow the [trial guide](TRIALS.md) and confirm the local build works without network access.

Keep the application dependency-free. The price engine is in `estimate.js`, the interaction logic in `app.js` and the screen and print styles in `style.css`. No build step is required.
