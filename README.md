# Laser Job Cost

[Open the calculator](https://devrites.github.io/laser-job-cost/) · [Download a release](https://github.com/devrites/laser-job-cost/releases) · [Report a problem](https://github.com/devrites/laser-job-cost/issues/new)

Estimate the price of a laser cutting job in **154 currencies**. Start with the number of pieces and a price from your workshop. Print a customer estimate or copy it into a message. No account, installation or live exchange service needed.

## Try your first estimate

1. Choose a currency at the top. Search for its name or code, such as USD or INR.
2. Choose **By piece**. Enter **5** pieces and **20** for the price of one piece.
3. If the sheet is already included, the total is **100**. If the shop also charges **15** for the sheet, select **Add a sheet price** and enter **15**. The total is **115**, or **23** per piece.
4. Add any extra charge and tax once. Use **Print / Save PDF** or **Copy estimate**.

Use **Try example** to fill in a made-up job in the selected mode. Those estimates stay marked as examples until you start a new job. On a phone, tap **View total** to jump to the result.

## Which option should I use?

| Choose | What to enter | What it calculates |
| --- | --- | --- |
| By piece | Number of pieces and price for one | Pieces × price |
| By time | Total minutes for the whole job and a rate | Minutes × price per minute, or minutes ÷ 60 × price per hour |
| Workshop costs | Setup time, cutting time and operating costs | Itemized cost plus your chosen profit |

Use one batch of identical pieces per estimate. **By time** uses total minutes for the job. Do not multiply that time by the number of pieces again. If the customer supplies the sheet, select that option to leave out material costs. If pricing by weight, enter weight and price in matching units, either kilograms or pounds.

## Currency, rounding and tax

- NPR is the starting currency. Choose another before typing prices, or clear prices when switching. You can also enter your own exchange rate in the direction shown. For example, if 1 A equals 2 B, enter 2. The calculator never looks up rates. Recheck them before sending a price.
- Conversion applies to all money inputs, even those hidden in other modes. It keeps up to eight decimal places. For multiple conversions, start from the original rates to minimize drift. Numbers use a decimal point without thousands separators, for example 1250.50.
- The engine keeps exact integer ratios for decimal calculations. It rounds the pre-tax total to the currency's standard precision, rounds tax on that subtotal, and adds the two amounts. Halfway values round up. Each displayed line is the change in the rounded running total. A rounded average may differ slightly when multiplied back, so use the job total.
- Tax is an optional single percentage on the full subtotal. No tax rate is assumed. If tax is already in the price, leave the field at zero. This is an estimate, not a tax invoice.

## Workshop calculation

Machine and labor costs cover setup and cutting. Electricity and assist gas cover cutting only. Enter average measured electrical demand in kW. Count the compressor once. Do not add charges already covered by another rate.

| Worked example for 10 pieces | Calculation | NPR |
| --- | --- | ---: |
| Machine | 45 min ÷ 60 × 800 | 600 |
| Labor | 45 min ÷ 60 × 200 | 150 |
| Electricity | 0.5 h × 10 kW × 12 per kWh | 60 |
| Gas | 0.5 h × 180 | 90 |
| Material | 4 kg × 300 | 1,200 |
| Extra direct costs | Once per job | 100 |
| Shop expenses | 10% of 2,200 | 220 |
| **Workshop cost** | **Direct costs plus expenses** | **2,420** |
| Added profit | 20% of 2,420 | 484 |
| **Total before tax** | **10 × 290.40** | **2,904** |

Shop expenses apply to all direct costs, including material and extra charges. The profit percentage is a markup on cost. No cutting speed, toolpath, nesting or actual workshop rate is inferred. These sample values still require [local validation](TRIALS.md).

## Offline use and privacy

Open the standalone HTML attachment from a release, or unzip **Source code (zip)** and open `index.html` with `app.js`, `estimate.js` and `style.css` alongside it. Use a current browser with JavaScript enabled. No external libraries or web services are needed.

Job inputs stay in the tab. Save or copy before refreshing. Customer copies include the job name, quantity, sheet arrangement, average price when applicable, tax information and total. **Print workshop costs** includes private cost data and is for internal use. Check print settings and disable browser headers and footers if you do not want the page address printed.

## Development

Use Node.js 20 or newer and run `node --test estimate.test.js`. The calculator has no package dependencies. The original workshop function is available as `estimate(job)`. The new `calculate(job)` interface returns rounded billing amounts plus unrounded base results. See [contribution instructions](CONTRIBUTING.md).

[MIT License](LICENSE) · Ritesh Dev
