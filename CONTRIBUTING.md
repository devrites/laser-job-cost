# Contributing

To report an error, open an issue with the version, browser, synthetic inputs, the displayed result and the expected calculation. Include units and specify whether figures are per piece or per batch. Exclude client details, actual rates and production drawings.

For a formula change, explain the assumption being corrected and include a failing test that reproduces the issue. Make a small focused change, run `node --test estimate.test.js`, and document any change to the worked example. Check both the default and customer-supplied-stock cases in the browser. For a visual change, also check a narrow display and print preview.

Useful field feedback includes confusing time units, charges that are easy to count twice, and overhead policies that the current formula cannot represent. A synthetic example is enough.
