# Workshop trial and calculation checks

[Open the ten-job trial](https://devrites.github.io/laser-job-cost/?trial=1) or select **Workshop trial** in the offline app. Version 0.3.2 starts with an empty trial. The examples below check the calculations. Field accuracy still needs to be measured for each workshop.

## Set up ten batches

Choose one machine and a start date. Take the next ten eligible cutting jobs, including difficult ones. Use one batch of identical parts per row. Decide in advance how you will handle interrupted jobs, shared sheets and rework. Log any exceptions or missing records. Number the batches J01 to J10 and keep your machine log and cost records private.

### Before cutting

1. Use **Workshop costs** or **From a DXF drawing**, then **Use in workshop trial**. For an existing written estimate, choose **Enter a job by hand**. Keep the original quote and its date separately.
2. Record the machine ID, metal grade, thickness in mm, gas, quantity and currency. Use consistent names. For a drawing, check dimensions, cut length and starts against the CAM report.
3. Enter the full batch figures below. Select **Before cutting** only if the original estimate existed before the run. Check the code and figures and choose **Save estimate**. The app locks the planned values for that entry.

| Value | Use the same basis for the estimate and measurement |
| --- | --- |
| Setup | Minutes spent preparing the batch. Enter 0 only if no setup was needed. |
| Run | Decimal minutes for the entire machine cycle, including cutting, piercing and moves. Keep setup separate. For 12 minutes 30 seconds enter 12.5. |
| Shop cost | Full batch cost with machine, labor, electricity, gas, allocated material, other direct costs and overhead. Exclude profit, markup and sales tax. Use the same currency throughout the batch. |

### After cutting

1. Open the batch code. Read the run minutes from the machine log and take costs from a separate cost record. Check sheet allocation, scrap, compressor electricity and rework. Count each expense once. A selling price or a recalculation using the original rates cannot establish actual cost.
2. Enter whichever measurement is ready. Leave unknown values blank. Actual setup is optional. Choose a likely cause if known, confirm the records match and press **Save actuals**. Return to the same code to complete or correct an entry.
3. Choose **Back up private data** after each session. This JSON file includes private costs. The app stores data in the current browser profile and has no server copy. Others using the profile may see the records. To move a trial, choose **Restore private backup** in an empty trial. The offline file and website can have separate storage.

Only batches with an original estimate made before cutting, positive actual cost and positive run time count. **Practice with an example** never occupies a slot. **Rebuilt afterwards** lets you review a past job, but uses a slot without counting toward the ten. Keep these reviews separate. If you need to correct a planned entry, save a backup and document the reason before removing it and copying the original again.

## Read the result

For cost and run time separately, percentage error = 100 × (estimate − actual) ÷ actual. A positive result means the estimate was high. In the practice example, an estimate of NPR 900 against NPR 1,000 is NPR 100 low (−10%). A planned 18 minutes against 20 minutes is 2 minutes low (−10%). Setup is shown separately, with no percentage when actual setup is zero.

- **Average error** is the mean of the absolute percentage errors. Each complete batch counts equally. It measures how far estimates missed in either direction.
- **Mean signed percentage error** in the report shows whether estimates tend to run high or low. Opposite errors may cancel. The app never adds costs across currencies.
- **Check timing by machine and material** groups jobs by machine, grade, thickness and gas. After at least three complete jobs in a group, it shows total measured run minutes divided by total planned run minutes. A factor of 1.10 means 10% more time than planned. Treat this as a prompt to check part geometry, starts, loading and delays. It does not change cutting settings or quotes.

When ten jobs are complete, review the largest misses against source records. If a pattern repeats, try a revised estimate on a separate future batch and keep the original trial intact. Ten local jobs cannot establish general accuracy. **Download anonymous report** saves the counts and percentage errors locally. Review the file before sharing. Never post a private backup, drawing, log or customer information in a public issue.

## Quick checks

Start a new job in NPR before each check. Use **Try example** after choosing a method.

| Test | Expected total |
| --- | ---: |
| By piece, 10 pieces at 120 plus 450 in material | NPR 1,650 |
| By time, 30 minutes at 2,400 per hour plus 450 in material | NPR 1,650 |
| Workshop costs example, 15 minutes setup and 30 minutes cutting | NPR 2,904 |
| Same workshop job with the customer bringing the sheet | NPR 1,320 |
| From a DXF drawing, built-in mounting plate example, 10 pieces | NPR 1,554.20 |
| Same mounting plate example with the customer bringing the sheet | NPR 572.92 |

For a currency check, start with USD, 2 pieces, 10 each and no other charges. Switch to EUR with a fictional manual rate of 0.8. The total should be EUR 16.00. Clear prices when switching again. Check that the piece count is still 2 and the total is unavailable until a new price is entered.

## Check a drawing independently

The [sample plate](mounting-plate.dxf) has two straight lengths of 100 mm and two of 60 mm, plus four quarter circles of radius 10 mm. A 40 mm diameter opening and four 8 mm diameter holes add five starts. The six contours total 320 + 92π mm per piece. Deselect **Holes** and check for one start and 382.83 mm. Restore both layers and check that the confirmation has cleared.

For ten plates at an illustrative 2,000 mm/min, 0.5 seconds per start and two seconds of moves per plate, expect about 3.878 minutes before setup. With 2 mm extra per side, the ten 124 × 84 mm blanks use 0.10416 m². With 3 mm stock at an assumed 7,930 kg/m³, that is 2.4779664 kg. Use these figures only to verify arithmetic.

## Usability check

Ask someone who has never operated a laser cutter to price five pieces at 20 each plus a single sheet charge of 15, then share the estimate. Record which step was unclear, whether they found the total of 115 and whether the customer copy omitted workshop costs. Obtain permission before quoting any feedback publicly.
