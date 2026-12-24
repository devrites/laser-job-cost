# Laser Job Cost

An offline cost estimator for small CNC laser-cutting workshops. Calculate the cost of a batch of identical parts, see the amount attributable to each expense and try a markup before issuing a quote. All money values are in Nepalese rupees (NPR).

**Pilot version.** All sample inputs are fictional. The calculations have automated tests. Workshop accuracy still needs field validation.

## Try it

Download and extract the project, then open `index.html` in a modern browser. Keep `estimate.js` in the same folder. No dependencies, account, server or installation required. The app makes no network requests. Print or save a PDF before closing if you need a record. The printout includes internal costs.

1. Enter total quantities for one batch. Set mass to zero for customer-supplied stock.
2. Enter planned setup and run times. If using a CAM estimate, account for piercing and non-cutting travel where applicable.
3. Replace the rates, overhead and markup. Use an average gas cost per running hour, adjusted for gas-on time. For compressed air, avoid double counting compressor electricity.
4. Compare the batch cost against a completed job using consistent cost categories.

## Worked example

| Item | Calculation | NPR |
|---|---|---:|
| Material | 4 kg × 300 | 1,200 |
| Machine | (15 + 30) min ÷ 60 × 800 | 600 |
| Labor | 45 min ÷ 60 × 200 | 150 |
| Electricity | 0.5 h × 10 kW × 12 per kWh | 60 |
| Assist gas | 0.5 h × 180 | 90 |
| Other direct costs | Fixed per batch | 100 |
| Overhead | 10% × 2,200 | 220 |
| **Batch cost** | **Direct costs + overhead** | **2,420** |
| Markup | 20% × 2,420 | 484 |
| **Price before tax** | **10 pieces × 290.40** | **2,904** |

The engine rounds only for display. The markup percentage uses cost as the denominator. The model assumes the operator and machine are occupied during setup and running. Add any setup utilities, finishing and extra consumables as other costs if excluded elsewhere. Keep machine rates separate from other line items. Stock description is descriptive only. The tool does not calculate toolpaths, nesting, cut speeds, taxes or minimum order charges.

## Development

The calculation lives in `estimate.js`. The user interface is in `index.html`. With Node.js 20 or newer, run `node --test estimate.test.js` in the project directory. No package installation is needed.

For feedback and changes, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Workshop feedback

If you try this pilot, please [open an issue](https://github.com/devrites/laser-job-cost/issues/new) with a simple example that another workshop can reproduce. See the [trial guide](TRIALS.md) for a suggested comparison. Please exclude confidential records and identifiable job details.
