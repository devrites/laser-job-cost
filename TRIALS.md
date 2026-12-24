# Checking an estimate

Use synthetic examples for public feedback. Take care to keep workshop records private.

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

## Compare with a completed job

1. Choose a batch of identical parts. Use original planned inputs, if available.
2. Verify drawing dimensions, length and starts against the CAM report. Compare predicted minutes against actual run minutes, excluding setup. Record actual sheet allocation and material grade.
3. In Workshop costs or From a DXF drawing, compare **Your cost** to independently recorded costs for the same batch. Match the categories and exclude profit and tax from both.
4. If recorded cost is positive, compute the percentage difference as 100 × (estimated cost − recorded cost) ÷ recorded cost. A positive value means the estimate was high.
5. Replace planned minutes with logged minutes and check the remaining difference. Look at sheet allocation, setup, gas and compressor power. Label a check made with actual inputs only as retrospective.

## Usability check

Ask someone who has never operated a laser cutter to price five pieces at 20 each plus a single sheet charge of 15, then share the estimate. Record which step was unclear, whether they found the total of 115 and whether the customer copy omitted workshop costs. Obtain permission before quoting any feedback publicly.
