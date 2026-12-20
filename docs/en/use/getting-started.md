# Walk the sample deal

Go through all three steps with the built-in Senzu Labs round. It has 4 investors and 8 bank lines, in pounds.

## What you need

- A modern browser. The hosted copy is at https://vegeta-goten.vercel.app.
- Nothing else. The sample needs no files.

Loading the sample replaces whatever is on the page and clears the activity log. If there is anything to lose, Goten asks first: click **Replace with sample** to go ahead or **Cancel** to stop. This cannot be undone, so [export what you need](exports-and-records.md) first.

## Steps

### 1. Open Goten and load the sample

1. Open the page. A card headed **Before you start** appears.
2. Click **I understand**. (**I understand — take the 3-minute tour** starts a guided version of this page instead; see [The guided tour](#the-guided-tour).)
3. Click **Load sample deal** at the top of the page. On a phone it is next to **Take the tour** and **Clear all data**, under the page tabs.

You land on **1. Reconciliation**. The **Summary** shows:

| Label               | Value      |
| ------------------- | ---------- |
| Receipts in scope   | £52,240.00 |
| Booked to investors | £35,700.00 |
| Not booked          | £16,540.00 |
| Waiting for review  | 1          |
| Cash due            | £56,100.00 |

Three receipts were booked automatically, because their bank reference contains exactly one investor's payment reference. Krillin wrote BUV68WUZ SENZU instead of BU-V68WUZ, and it still matches. Everything else waits for you.

### 2. Review the suggestion

Under **Needs your review · 1**, the receipt lists its suggested investor with a score and the reasons for it. Click **Confirm Son Goku** for £10,200.00 with no reference (score 0.55). In a real deal, check that the paying account is the investor's own first.

**Booked to investors** rises to £45,900.00 and **Waiting for review** falls to 0.

### 3. Mark the two payments that are not part of the deal

Under **Bank lines**, find WESTBRIDGE SUPPLIES (£2,340.00, reference INV 4471) and PILAF (£4,000.00, reference BU-QUEKC79). Click **Not part of this deal** on each.

- WESTBRIDGE SUPPLIES looks like a misdirected supplier payment. It was flagged as long unmatched: a warning, not a decision.
- BU-QUEKC79 contains Tien's reference BU-QUEKC7, but it is a different reference, so it was never booked to Tien.

**Not booked** is now £6,340.00. Those two lines count for nobody. Sending the money back is your call, outside Goten.

Two more lines are out of scope: the £45.00 bank charge is money out (**Skipped: not a receipt**), and the £3,000.00 dated 16 November came after the deal's as-of date of 13 November (**After the as-of date: not counted**). **Receipts in scope** stays £52,240.00.

### 4. Read the investor status and hand off

The **Investors** table shows who has paid. Son Goku, Krillin and Tien have paid in full. Yamcha is **Underpaid** by £10,200.00 and is on the chase list: **Copy message** next to the name gives you the chase email to send yourself.

Click **Hand off to allocation**. Goten opens **2. Allocation**.

### 5. Check the allocation

The share price (£1.50), round cap (£250,000), the 2% **Lead fee** (paid by investors, added on top of the commitment) and the pro-rata platform fee (5%, paid by the lead) are already filled in. The **Result** shows:

| Label                            | Value      |
| -------------------------------- | ---------- |
| Cash received                    | £45,900.00 |
| Total invested                   | £45,000.00 |
| Investor fees                    | £900.00    |
| Refunds                          | £0.00      |
| Company-paid fees                | £0.00      |
| Wire to company                  | £45,000.00 |
| Pro-rata platform fee (the lead) | £2,250.00  |
| Invoice to lead                  | £2,250.00  |

Son Goku sent £10,200.00: £10,000.00 buys 6666.666666 shares at £1.50 and £200.00 is the Lead fee. Yamcha is in on the £15,300.00 that arrived, not the £25,500.00 due: in this sample the lead chose to close without the rest. The platform fee is invoiced to the lead, so no investor's amount changes.

Click **Hand off to exit distribution**. Goten opens **3. Exit distribution**.

### 6. Read the exit

The sample exit is already filled in: £180,000 of proceeds, £1,500 of costs, 5 years held, 20% carry, an 8% hurdle and 100% catch-up. The **Result** shows:

| Label             | Value       |
| ----------------- | ----------- |
| Exit costs paid   | £1,500.00   |
| Amount invested   | £45,000.00  |
| Carry to the lead | £26,700.00  |
| To investors      | £151,800.00 |

**Step by step** shows each layer of the split and why: return of capital £45,000.00, hurdle £21,119.76, catch-up £5,279.94 to the lead, then the 80/20 split of the rest. Every result page ends with **Checks**; all of them should show a tick, apart from reminders.

### 7. See the record

Open **Activity log** to see every decision you just made, newest first.

## The guided tour

**Take the tour** in the sidebar walks the same deal in 12 steps. Follow the card in the corner: press **Next** or Enter, click **Do this for me** when a step asks you to act, or leave at any time with **Exit tour** or Esc. The last step's button reads **Finish**. **Resume tour** picks up where you left it, and **Restart** next to it offers to start again from step 1.

When the tour ends, a card offers **Keep exploring the sample**, **Clear and start my own deal** and **Replay tour**. **Hide** folds it to one line, **Tour finished · Show**, and Esc closes it. **Clear and start my own deal** asks before it clears anything.

## When you are finished

- To try your own deal, click **Clear all data** and then **Clear everything**, and go to [Prepare and import your CSV files](import-csv.md). Clearing cannot be undone. It also resets the theme and the tour, and shows the **Before you start** notice again.
- **Load sample deal** brings the sample back at any time.

## When it goes wrong

| What you see                                                          | What to do                                                                                                                                                                            |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Hand-off disabled: Review the 1 suggested match first.**            | A suggestion is still waiting. Decide it under **Needs your review**.                                                                                                                 |
| **Hand off to allocation** stays greyed out                           | Read the line under the buttons. If it says **Finish your edit first.**, press Enter or click out of the field you were editing.                                                      |
| Different figures from this page                                      | You changed something, or a suggestion was decided differently. **Load sample deal** starts again.                                                                                    |
| **out of date** next to **2. Allocation** or **3. Exit distribution** | Something upstream changed after the hand-off. Open the page and click **Hand off again**. If **3. Exit distribution** has no such button, hand off again on **2. Allocation** first. |
