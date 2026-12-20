# Withdrawing an investor and changing who pays a fee

Both of these are for before closing. Goten records each one beside your investor list, so your list is never rewritten and each can be undone.

## Withdrawing an investor

Use this when an investor pulls out of the deal before closing, with their written consent. Everything they paid moves to refunds.

### What you need

- The investor's written consent.
- The withdrawal date. Goten suggests the as-of date.

### Steps

1. Open **1. Reconciliation** and find the investor in the **Investors** table.
2. Click **Mark withdrawn**.
3. Tick **Written consent from the investor received**.
4. Check **Withdrawal date**, then click **Confirm withdrawal**.

### What you should see

With Krillin in the sample, after review, who paid £5,100.00:

- Krillin's status is **Withdrawn** with the date, and the summary says **Withdrawn: 1 investor, £5,100.00 to refund**.
- **Cash due** becomes **Cash due (excluding withdrawn)** and drops by the £5,100.00 Krillin owed.
- Krillin is listed under **To refund** as **(Withdrawn)**, and is not on the chase list.
- Krillin's receipt stays under the same name in the ledger, and the ledger export shows the date in its withdrawn_on column.
- If you have already handed off, **2. Allocation** shows **out of date**. Click **Hand off again (replaces the investor list)**.

After handing off again Krillin is not in the allocation, and the closing confirmation lists Krillin under **Withdrawn before closing (refund in full)**. The other three invest £40,000.00, pay £800.00 in fees and the lead's platform fee is £2,000.00; £40,000.00 is wired to the company.

To reverse it, click **Undo withdrawal**.

### When it goes wrong

| What you see                                                 | What it means and what to do                                                                                                                                                    |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tick “Written consent from the investor received” first.** | Tick the box once you hold the consent.                                                                                                                                         |
| **Withdrawal date: … is not a real date**                    | Use YYYY-MM-DD or DD/MM/YYYY.                                                                                                                                                   |
| The investor is no longer marked withdrawn                   | The mark is voided if the investor is deleted, or their investor ID or payment reference is changed. Check it in the **Activity log**, and mark them again if it still applies. |

## Changing who pays a fee

Use this when a percentage fee moves between investors, the company and the lead before closing. Each investor keeps the same investment; their amount due changes instead.

Only percentage fees can move. Change fixed fees by hand in the **Fees** table.

### What you need

- A hand-off from reconciliation that is up to date, with no edits to the investor list since. Otherwise the panel says **Not available** and why.
- Everyone in the allocation on the deal's default fee terms. If anyone it would cover has their own fee terms, the panel says **Not available: Some investors have their own fee terms. Changing who pays a deal fee is only available when everyone is on the deal's default terms.** A carry rate alone does not count. Someone who has withdrawn or is flagged refund only is not covered.
- Consent from the new payer, if it is investors or the company. Moving a fee to the lead needs no consent.

The pro-rata platform fee is not moved here: change its **Paid by** setting instead. That changes no one's cash due.

### Steps

1. Open **2. Allocation** and go to **Change who pays a fee**.
2. Choose the **Fee** and the **New payer**.
3. Read the preview: **Cash due now**, **Investment kept**, **New cash due** and **Difference** for each investor, and the fee's total before and after.
4. Read what the new payer needs. If it needs consent, and you hold the evidence, tick **Consent evidence received**.
5. Click the button that starts with **Apply:**. It states the top-ups and refunds, for example **Apply: 0 top-ups totalling £0.00 · 3 refunds totalling £600.00**. Refunds count only money that goes back to someone who has paid more than they now owe; a lower amount due for someone who has not paid in full is not a refund.

| New payer     | What Goten shows                                                       |
| ------------- | ---------------------------------------------------------------------- |
| **Investors** | **Investors’ consent needed — keep the evidence**                      |
| **Company**   | **The company’s consent needed — it pays by invoice or from the wire** |
| **Lead**      | **Inform only — no consent needed**                                    |

### What you should see

The fee in the **Fees** table changes payer, and a banner appears: **Fee payer change active: Lead fee → company · consent recorded · Reverse**. Only one change can be active at a time.

**2. Allocation** shows **out of date** until you hand off again, and shows no results until you do: the fee has already moved, but the investors' amounts there have not, so any results would be wrong. Go to **1. Reconciliation**, check it, and click **Hand off to allocation**.

In **1. Reconciliation** each investor's cash due shows where the amount came from, such as **was £10,200.00 · −£200.00 fee payer change (Lead fee: investors → company)**. An investor who has already paid the old amount shows as **Overpaid** and is listed for a refund of the difference; someone who now owes more shows as **Underpaid** and goes on the chase list.

With the sample after review, moving the 2% **Lead fee** to the company brings each investor's cash due down to their commitment: Son Goku's from £10,200.00 to £10,000.00. The button reads **Apply: 0 top-ups totalling £0.00 · 3 refunds totalling £600.00**: the extra 2% that Son Goku (£200.00), Krillin (£100.00) and Tien (£300.00) had already paid is listed for refund. Yamcha's cash due also falls, from £25,500.00 to £25,000.00, but Yamcha had not paid in full, so that is no refund: Yamcha is still £9,700.00 short. After handing off again there are no investor fees, and all £15,300.00 that Yamcha sent is invested: **Total invested** £45,300.00, a company-paid Lead fee of £906.00, a pro-rata platform fee of £2,265.00 paid by the lead and **Wire to company** £44,394.00.

To undo it, click **Reverse**. No consent is needed to reverse. The fee goes back to its original payer and every amount goes back. The allocation is then out of date and shows no results, so hand off again.

While a change is active, **Currency** in **Deal settings** cannot be changed.

### When it goes wrong

| What you see                                                                                | What it means and what to do                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **… would fall below the minimum commitment**                                               | Moving the fee away from investors would take the named investor's cash due under the minimum, so the change is blocked. Lower the **Minimum commitment** in **Deal settings**.                                              |
| **The round is over the cap — resolve the scale-back first**                                | The change is worked out on what investors are due, and scale-back would mix into it. Raise the cap first.                                                                                                                   |
| **Not available: The allocation is out of date. Hand off from reconciliation again first.** | Hand off again, then come back.                                                                                                                                                                                              |
| **Not available: The investor table was edited after the hand-off.**                        | Hand off again, which replaces your edits.                                                                                                                                                                                   |
| **Reverse the fee payer change first** next to an investor's own fee terms                  | While a change is active, the own fee terms of the people it covers cannot be edited. **Reverse** the change first. If an investor list import gives own fee terms to someone it covers, the whole change is voided instead. |
| **The fee payer change (…) no longer applies — redo it.**                                   | The fee's rate, payer or type was edited, the fee was deleted, or the fee basis changed. The whole change is void for good; changing the value back does not restore it.                                                     |
| **This fee payer change no longer applies — redo it** on one investor                       | Their ID or reference changed, or their cash due was edited by hand. **Reverse** the change and redo it.                                                                                                                     |
| **Not covered by the active fee payer change — reverse and redo**                           | An investor was added or restored after the change was applied. Hand-off stays disabled until you **Reverse** it and redo it.                                                                                                |
| **Allocation settings changed since this fee payer change — any problems are listed here**  | You changed the minimum, cap, share price or another fee. The change still stands. Any problems are listed under the banner.                                                                                                 |

If you need to change how much someone owes for any other reason, edit **Cash due** in the investor list before you apply a change. See [How the numbers work](how-the-numbers-work.md#changing-who-pays-a-fee) for the calculation.
