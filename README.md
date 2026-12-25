# Laser Job Cost

Created and maintained by [Ritesh Dev](https://github.com/devrites) · Mechanical engineer, Nepal

[Open the calculator](https://devrites.github.io/laser-job-cost/) · [Download a release](https://github.com/devrites/laser-job-cost/releases) · [Report a problem](https://github.com/devrites/laser-job-cost/issues/new)

Price a laser cutting job in **154 currencies**. Use a price you know or measure a flat part from a DXF file. Add your workshop logo and print a PDF estimate. Save a job in your browser or export an Excel cost sheet for your team.

**[Try a sample quote for 10 plates](https://devrites.github.io/laser-job-cost/?demo=plate)** · [Offline HTML](https://github.com/devrites/laser-job-cost/releases/latest) · [Sample DXF](mounting-plate.dxf)

The sample shows a 120 × 80 mm plate with five holes. Check the estimate, then try changing the quantity. Which step was hard to follow? [Share feedback on GitHub](https://github.com/devrites/laser-job-cost/issues/new) or reply to whoever sent you the link. Keep customer details, drawings and real rates private.

## Check estimates against ten real jobs

**[Open the workshop trial](https://devrites.github.io/laser-job-cost/?trial=1)** · [How to measure and review a batch](TRIALS.md)

1. Before cutting, finish an estimate using **Workshop costs** or **From a DXF drawing** and choose **Use in workshop trial**. You can also choose **Enter a job by hand**. Save a short batch code and the original estimate.
2. After cutting, open the same code and enter the batch's recorded shop cost and machine run time. Keep setup minutes separate. Leave missing figures blank and come back later.
3. Check how far the estimate was high or low. Only jobs with both measurements and an estimate made before cutting count toward the ten. **Practice with an example** leaves the trial unchanged.

Use **Back up private data** after each session. Records stay in this browser. Keep the backup private. **Download anonymous report** saves a summary with counts and percentage errors, without job codes, prices or machine details.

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
| From a DXF drawing | One flat part, material, machine timings and rates | Cut length, starts, estimated time, sheet weight and a workshop quote |

Use one batch of identical pieces per estimate. **By time** uses total minutes for the job. Do not multiply that time by the number of pieces again. If the customer supplies the sheet, select that option to leave out material costs. If pricing by weight, enter weight and price in matching units, either kilograms or pounds.

## From drawing to quote

1. Select **From a DXF drawing** and **Try a sample part**. Check the 120 × 80 mm plate, 609.03 mm of cutting per part and six starts. The example uses fictional timings and prices.
2. For your own job, choose a flat text DXF of **one part** up to 5 MB. Choose the drawing unit if prompted. In **Cut layers**, leave only the outlines and holes that will be cut. Check the size against a known dimension. Use **Adjust the number of starts** if your CAM program reports a different count. Confirm your review.
3. Enter quantity, material and thickness. Check the suggested density against the actual grade. Choose the laser output and gas. Enter average speed in **mm/min**, seconds per start and other machine seconds per part, including travel. Use measurements from a comparable job. **Save cutting speeds** and **Use saved speeds** reuse timings locally for the selected combination. Recheck travel for each part.
4. Enter setup time once and fill in the rates. Power means the electricity drawn by the equipment. The laser output selector only identifies a setup. Choose how the sheet is charged. Where possible, substitute the actual allocated batch weight from the sheet layout.
5. Expand **Quotation details & logo** for a customer name, quote number, contact details, note and optional PNG or JPG. Check the total and use **Print / Save PDF**. Keep the internal Excel sheet private.

### What the drawing measures

- Text DXFs in the XY plane at Z = 0 can contain LINE, CIRCLE, ARC, LWPOLYLINE and ordinary 2D POLYLINE, including circular bulge segments. The reader recognizes mm, cm, m, inches and feet. All model layers are initially selected. Text, dimensions, hatches, points and paper-space items are skipped. Check for construction lines, including on hidden layers.
- Blocks, splines, ellipses and unsupported entities on selected layers block the quote. Explode or convert them in CAD, then verify the exported shape. Limits include 30,000 segments, 40,000 entity records and 150 layers. Export each part separately.
- One connected contour normally counts as one start. Endpoints within 0.01 mm are joined. The preview flags open paths and requires a manual count for branches. The reader checks for matching duplicate segments. It cannot reliably find partial overlaps, interior crossings, gaps or all duplicate paths.
- Batch minutes = total length in mm ÷ speed in mm/min + (total starts × seconds per start + pieces × other seconds per part) ÷ 60. Include any additional cutting or movement time in your timing allowance. Setup is separate.
- Blank mass in kg = quantity × (width + 2 × edge) × (height + 2 × edge) × thickness × density ÷ 1,000,000,000 using mm and kg/m³. The blank is a rectangle aligned with the drawing axes. Holes do not reduce it. Actual material use depends on part arrangement and scrap.
- This is a quoting aid. It does not generate machine instructions, arrange parts on sheets, compensate for cut width or simulate the cutting path. Verify starts, lead-ins, speeds, sheet usage and total time against CAM and completed jobs before relying on a quote.

## Currency, rounding and tax

- NPR is the starting currency. Choose another before typing prices, or clear prices when switching. You can also enter your own exchange rate in the direction shown. For example, if 1 A equals 2 B, enter 2. The calculator never looks up rates. Recheck them before sending a price.
- Conversion applies to all money inputs, even those hidden in other modes. It keeps up to eight decimal places. For multiple conversions, start from the original rates to minimize drift. Numbers use a decimal point without thousands separators, for example 1250.50.
- The engine keeps exact integer ratios for decimal calculations. It rounds the pre-tax total to the currency's standard precision, rounds tax on that subtotal, and adds the two amounts. Halfway values round up. Each displayed line is the change in the rounded running total. A rounded average may differ slightly when multiplied back, so use the job total.
- Tax is an optional single percentage on the full subtotal. No tax rate is assumed. If tax is already in the price, leave the field at zero. Use a separate process for tax invoices.

## Workshop calculation

Machine and labor costs cover setup and machine run time. Electricity and assist gas cover run time only. In drawing mode this includes piercing and between-cut delays. Use effective average consumption for that interval. Enter average measured electrical demand in kW. Count the compressor once. Do not add charges already covered by another rate.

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

Shop expenses apply to all direct costs, including material and extra charges. The profit percentage is a markup on cost. The examples illustrate the formulas. [Compare estimates with real jobs](TRIALS.md) to check their accuracy for your equipment.

## Offline use and privacy

Download the standalone HTML attachment from a release and open it in a browser. Alternatively, unzip **Source code (zip)** and open `index.html` with the other files alongside it. Use a current browser with JavaScript enabled. No external libraries or web services are needed.

The app processes drawings, logos and prices locally. **Save job** stores a copy including the drawing and customer information in this browser's IndexedDB. Saved speeds use local storage. The online and downloaded versions may have separate storage. Browser restrictions can disable saving. Anyone sharing the browser profile may see saved data. Delete copies from **Saved jobs** or clear site data to remove all local records. Keep separate backups.

**Excel · internal** exports a snapshot of the inputs and results as values, including private rates. Recalculate changes in the app. Customer copies include the job name, quantity, sheet arrangement, average price when applicable, tax information and total. **Print workshop costs** includes private cost data and is for internal use. Check print settings and disable browser headers and footers if you do not want the page address printed.

## Project and credits

Ritesh Dev defined the workshop problem and the engineering requirements for this project. He directs development and maintains the releases. OpenAI Codex assisted with writing code, tests and documentation.

Use the live app’s **Share sample** button to invite someone to try the same example without sharing your work. **Give feedback** opens options for a public GitHub issue or copying a comment into your own message. Nothing is posted automatically. The app has no visitor tracking.

For a paper, course or report, use [the software citation](CITATION.cff) and include the version you used.

## Development

Use Node.js 20 or newer and run `node --test`. The calculator has no package dependencies. The original workshop function is available as `estimate(job)`. The new `calculate(job)` interface returns rounded billing amounts plus unrounded base results. See [contribution instructions](CONTRIBUTING.md).

[MIT License](LICENSE) · Ritesh Dev
