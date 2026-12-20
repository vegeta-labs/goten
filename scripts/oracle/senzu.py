#!/usr/bin/env python3
"""Independent results for the built-in sample deal "Senzu Labs round" (docs/04_TEST_PLAN.md §3) and its
what-ifs W1-W9 (§3.1), computed with the oracle's own engines (oracle.py). Written from the PRD, the test plan
and SCHEMA.md only.

Usage:
  python3 scripts/oracle/senzu.py           print the results (JSON, keys sorted)
  python3 scripts/oracle/senzu.py --write   (re)write scripts/oracle/senzu_expected.json
selfcheck.py checks the §3 / §3.1 figures against build() and that the file equals build()."""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from oracle import run, tier_breakdown, multiple100  # noqa: E402

EXPECTED_PATH = os.path.join(HERE, "senzu_expected.json")

# ---------------------------------------------------------------- §3 inputs
AS_OF = "2026-11-13"
THRESHOLD_DAYS = 10
PRICE = 1500000  # £1.50
MINIMUM = 100000  # £1,000
CAP = 25000000  # £250,000
LEAD_FEE = {"id": "lead", "kind": "percent", "value": 200, "payer": "investors"}  # "Lead fee", investors, 2%
PLATFORM = {"rate": 500, "minimum": 50000, "maximum": 2500000, "addOnThreshold": None, "addOnRate": None,
            "payer": "lead"}
PROCEEDS = 18000000
EXIT_COSTS = 150000
YEARS100 = 500
FIXED_CARRY = {"mode": "fixed", "k": 2000, "h": 800, "c": 10000}

# (id, name, reference, commitment, cash due)
INVESTORS = [("s01", "Son Goku", "BU-HFMGTC", 1000000, 1020000),
             ("s02", "Yamcha", "BU-GTBER3", 2500000, 2550000),
             ("s03", "Krillin", "BU-V68WUZ", 500000, 510000),
             ("s04", "Tien", "BU-QUEKC7", 1500000, 1530000)]
IDS = [x[0] for x in INVESTORS]
COMMITMENTS = [{"id": i, "name": n, "reference": ref, "cashDue": due} for i, n, ref, _, due in INVESTORS]
SCHEME = {i: "none" for i in IDS}

# (id, date, amount, payer, reference)
LINES = [("b01", "2026-10-30", 1530000, "TIEN SHINHAN", "BU-QUEKC7"),
         ("b02", "2026-10-30", 234000, "WESTBRIDGE SUPPLIES", "INV 4471"),
         ("b03", "2026-11-04", 1020000, "SON GOKU", ""),
         ("b04", "2026-11-05", 400000, "PILAF", "BU-QUEKC79"),
         ("b05", "2026-11-06", 510000, "KRILLIN", "BUV68WUZ SENZU"),
         ("b06", "2026-11-09", 1530000, "YAMCHA", "BU-GTBER3"),
         ("b07", "2026-11-10", -4500, "BANK CHARGE", "FEE"),
         ("b08", "2026-11-16", 300000, "MR POPO", "INV 5520")]
W8_PROCEEDS = 16200000  # W8: £180,000 less £18,000 escrow
W9_DUE = 1000000  # W9: Son Goku's cash due with no cash fee
W9_OWN = {"mode": "onTop", "fee": None}
B09 = ("b09", "2026-11-11", 510000, "KRILLIN", "BU-V68WUZ")  # W1
REVIEW = {"b03": {"assign": "s01"}, "b02": {"reject": True}, "b04": {"reject": True}}


def line(t):
    i, d, a, p, ref = t
    return {"id": i, "txnId": i, "date": d, "amount": a, "payer": p, "reference": ref}


def reconcile(decisions, extra_lines=(), withdrawn=(), adjusted=None, comms=None, base_lines=None):
    case = {"kind": "reconcile", "asOf": AS_OF, "thresholdDays": THRESHOLD_DAYS, "commitments": comms or COMMITMENTS,
            "lines": [line(t) for t in (base_lines or LINES) + list(extra_lines)], "decisions": decisions,
            "withdrawn": list(withdrawn)}  # always the extended output (refunds, chase, hand-off)
    if adjusted is not None:
        case["adjustedCashDue"] = adjusted
    r = run(case)
    assert r.get("ok", True) is not False, r
    return r


def allocate(handoff, fees=(LEAD_FEE,), cap=CAP, scheme=None, own=None, own_by_id=None):
    sch = dict(SCHEME, **(scheme or {}))
    invs = []
    for i in IDS:
        if i not in handoff:
            continue  # withdrawn: not handed off (C-REC-6/7)
        v = {"id": i, "received": handoff[i], "scheme": sch[i]}
        if own is not None:
            v["ownTerms"] = own
        if own_by_id and i in own_by_id:
            v["ownTerms"] = own_by_id[i]  # R-DEAL-05 / C-ALL-0: this person's own terms only
        invs.append(v)
    r = run({"kind": "allocation", "instrument": "equity", "feeBasis": "onTop", "minimum": MINIMUM, "cap": cap,
             "priceMicros": PRICE, "fees": list(fees), "platformFee": dict(PLATFORM), "investors": invs})
    assert r.get("ok", True) is not False, r
    return r


def exit_(alloc, proceeds=PROCEEDS, carry=None, per_carry=None):
    hold = []
    for i in IDS:
        v = alloc["investors"].get(i)
        if v and v["participating"]:
            h = {"id": i, "capital": v["invested"]}
            if per_carry is not None:
                h["carry"] = per_carry
            hold.append(h)
    case = {"kind": "waterfall", "holdings": hold, "proceeds": proceeds, "exitCosts": EXIT_COSTS,
            "years100": YEARS100, "carry": carry or FIXED_CARRY}
    r = run(case)
    assert r.get("ok", True) is not False, r
    return r, hold


# ---------------------------------------------------------------- plain output shapes
def rec_out(r, base_lines=None, comms=None):
    lines = {k: {"status": v["status"], "assignedTo": v["assignedTo"], "candidates": v["candidates"]}
             for k, v in r["lines"].items()}
    statuses = {k: v["status"] for k, v in r["lines"].items()}
    in_scope = [t for t in r["lines"] if statuses[t] not in ("skipped", "future")]
    amounts = {t[0]: t[2] for t in (base_lines or LINES) + [B09]}

    def total(st):
        return sum(amounts[t] for t in in_scope if statuses[t] in st)

    return {
        "lines": lines,
        "investors": {k: {"received": v["received"], "difference": v["difference"], "status": v["status"],
                          "cashDue": v["cashDue"]} for k, v in r["commitments"].items()},
        "totals": {"inScope": r["totals"]["bank"], "inScopeCount": len(in_scope), "booked": r["totals"]["booked"],
                   "notBooked": r["totals"]["unbooked"], "auto": total(("auto",)), "suggested": total(("suggested",)),
                   "unmatched": total(("unmatched",)), "rejected": total(("rejected",)),
                   "cashDueTotal": sum(c["cashDue"] for c in (comms or COMMITMENTS))},
        "aged": r["aged"],
        "chase": r["chase"],
        "refunds": r["refunds"],
        "handoff": r["handoff"],
    }


def alloc_out(r):
    inv = {}
    for k, v in r["investors"].items():
        fee = v["ownFee"] if v.get("ownFee") is not None else sum(v["fees"].values())
        inv[k] = {"participating": v["participating"], "received": None, "target": v["target"],
                  "invested": v["invested"], "fee": fee, "platformFeeShare": v["platformFeeShare"],
                  "refund": v["refund"], "microShares": v["microShares"], "claimableShares": v["claimableShares"],
                  "claimableAmount": v["claimableAmount"],
                  "unclaimableAmount": v["invested"] - v["claimableAmount"]}
    pf = r["platformFee"]
    return {
        "investors": inv,
        "totals": {"received": r["received"], "participants": sum(1 for v in r["investors"].values()
                                                                   if v["participating"]),
                   "totalInvested": r["totalInvested"], "investorFees": r["investorFees"], "refunds": r["refunds"],
                   "companyFees": r["companyFees"], "leadInvoice": r["leadInvoice"], "wire": r["wire"],
                   "platformFee": pf["amount"] if pf else 0, "platformFeeBase": pf["base"] if pf else 0,
                   "platformFeePayer": pf["payer"] if pf else None, "feeTotals": r["feeTotals"]},
        "blockers": r["blockers"],
    }


def exit_out(r, hold, tiers=None, proceeds=PROCEEDS):
    caps = {h["id"]: h["capital"] for h in hold}
    D = proceeds - EXIT_COSTS
    out = {
        "steps": {"distributable": D, "exitCosts": r["costsPaid"], "returnOfCapital": r["returnOfCapital"],
                  "profit": D - r["returnOfCapital"], "hurdlePaid": r["hurdlePaid"],
                  "catchUpTranche": r["catchUpTranche"], "catchUpToLead": r["catchUpToLead"],
                  "residual": D - r["returnOfCapital"] - r["hurdlePaid"] - r["catchUpTranche"],
                  "residualToLead": r["carry"] - r["catchUpToLead"],
                  "residualToInvestors": (D - r["returnOfCapital"] - r["hurdlePaid"] - r["catchUpTranche"])
                  - (r["carry"] - r["catchUpToLead"]),
                  "carry": r["carry"], "investorsTotal": r["investorsTotal"]},
        "investors": {i: {"capital": caps[i], "distribution": r["distributions"][i],
                          "gain": r["distributions"][i] - caps[i],
                          "multiple100": multiple100(r["distributions"][i], caps[i])} for i in caps},
        "blockers": r["blockers"],
    }
    if tiers is not None:
        out["tiers"] = tier_breakdown(sum(caps.values()), D - r["returnOfCapital"], tiers)
        assert sum(t["carry"] for t in out["tiers"]) == r["carry"]
    return out



def build():
    res = {}
    before = reconcile({})
    after = reconcile(REVIEW)
    alloc = allocate(after["handoff"])
    ex, hold = exit_(alloc)
    main = {"reconcileBeforeReview": rec_out(before), "reconcile": rec_out(after),
            "allocation": alloc_out(alloc), "exit": exit_out(ex, hold)}
    for k, v in main["allocation"]["investors"].items():
        v["received"] = after["handoff"][k]
    res["main"] = main

    # TC-S-07: everyone on own terms onTop 2% and carry 20% -> same results
    own_alloc = allocate(after["handoff"], own={"mode": "onTop", "fee": {"kind": "percent", "value": 200}})
    own_ex, own_hold = exit_(own_alloc, per_carry=2000)
    s07 = {"allocation": alloc_out(own_alloc), "exit": exit_out(own_ex, own_hold)}
    for k, v in s07["allocation"]["investors"].items():
        v["received"] = after["handoff"][k]

    w = {}
    # W1 over-payment: b09 Krillin £5,100
    r1 = reconcile(dict(REVIEW), extra_lines=[B09])
    a1 = allocate(r1["handoff"])
    w["W1"] = {"change": "add bank line b09 2026-11-11 £5,100 KRILLIN BU-V68WUZ",
               "reconcile": rec_out(r1), "allocation": alloc_out(a1)}

    # W2 withdrawal: Krillin withdrawn
    r2 = reconcile(REVIEW, withdrawn=["s03"])
    a2 = allocate(r2["handoff"])
    w["W2"] = {"change": "Krillin (s03) marked withdrawn", "reconcile": rec_out(r2), "allocation": alloc_out(a2)}

    # W3 scale-back: cap £30,000
    a3 = allocate(after["handoff"], cap=3000000)
    w["W3"] = {"change": "allocation cap £30,000", "allocation": alloc_out(a3)}

    # W4 S/EIS: Son Goku SEIS
    a4 = allocate(after["handoff"], scheme={"s01": "SEIS"})
    w["W4"] = {"change": "Son Goku (s01) scheme SEIS", "allocation": alloc_out(a4)}

    # W5 fee payer change: Lead fee -> company
    fpc = run({"kind": "feePayerChange", "instrument": "equity", "feeBasis": "onTop", "minimum": MINIMUM,
               "cap": CAP, "priceMicros": PRICE, "fees": [LEAD_FEE], "platformFee": dict(PLATFORM),
               "feeId": "lead", "newPayer": "company",
               "investors": [{"id": c["id"], "cashDue": c["cashDue"], "scheme": "none",
                              "received": after["commitments"][c["id"]]["received"]} for c in COMMITMENTS]})
    assert fpc.get("ok") is True and fpc["canApply"], fpc
    fees5 = [dict(LEAD_FEE, payer="company")]
    adjusted = {i: fpc["investors"][i]["newCashDue"] for i in IDS}
    r5 = reconcile(REVIEW, adjusted=adjusted)
    a5 = allocate(r5["handoff"], fees=fees5)
    t = fpc["totals"]
    summary = "Apply: %d top-ups totalling %s · %d refunds totalling %s" % (
        t["topUpCount"], gbp(t["topUpTotal"]), t["refundCount"], gbp(t["refundTotal"]))
    w["W5"] = {"change": "Change who pays a fee: Lead fee -> company (consent ticked), applied, re-handed off",
               "feePayerChange": {
                   "investors": {i: {k: fpc["investors"][i][k] for k in ("cashDue", "target", "newCashDue",
                                                                          "difference")} for i in IDS},
                   "totals": t, "feeBefore": fpc["feeBefore"], "feeAfter": fpc["feeAfter"],
                   "blockers": fpc["blockers"], "applySummary": summary},
               "reconcile": rec_out(r5), "allocation": alloc_out(a5)}
    for k, v in w["W5"]["allocation"]["investors"].items():
        v["received"] = r5["handoff"][k]

    # W6 tiered carry
    tiers = [{"upTo100": 200, "rate": 1000}, {"upTo100": 300, "rate": 2000}, {"upTo100": None, "rate": 2500}]
    e6, h6 = exit_(alloc, carry={"mode": "tiered", "tiers": tiers})
    w["W6"] = {"change": "tiered carry: <= 2.00x 10%, <= 3.00x 20%, no ceiling 25%",
               "exit": exit_out(e6, h6, tiers)}

    # W7 loss: proceeds £30,000
    e7, h7 = exit_(alloc, proceeds=3000000)
    w["W7"] = {"change": "proceeds £30,000", "exit": exit_out(e7, h7, proceeds=3000000)}

    # W8 escrow: first distribution on proceeds £162,000; escrow release = main exit minus the first (cumulative)
    e8, h8 = exit_(alloc, proceeds=W8_PROCEEDS)
    x8 = exit_out(e8, h8, proceeds=W8_PROCEEDS)
    mx = main["exit"]
    w["W8"] = {"change": "escrow: buyer holds back £18,000; first distribution on proceeds £162,000, "
                         "escrow release = main exit minus the first",
               "exit": x8,
               "escrowRelease": {"carry": mx["steps"]["carry"] - x8["steps"]["carry"],
                                 "investorsTotal": mx["steps"]["investorsTotal"] - x8["steps"]["investorsTotal"],
                                 "investors": {i: {"distribution": mx["investors"][i]["distribution"]
                                                   - x8["investors"][i]["distribution"]} for i in x8["investors"]}}}

    # W9 link with no cash fee: Son Goku on own terms onTop, no cash fee (R-DEAL-05), cash due £10,000, b03 £10,000
    c9 = [dict(c, cashDue=W9_DUE) if c["id"] == "s01" else c for c in COMMITMENTS]
    l9 = [t[:2] + (W9_DUE,) + t[3:] if t[0] == "b03" else t for t in LINES]
    rb9 = reconcile({}, comms=c9, base_lines=l9)
    r9 = reconcile(REVIEW, comms=c9, base_lines=l9)
    a9 = allocate(r9["handoff"], own_by_id={"s01": W9_OWN})
    e9, h9 = exit_(a9)
    w["W9"] = {"change": "Son Goku (s01) on own terms: on top, no cash fee; cash due and b03 £10,000",
               "reconcileBeforeReview": rec_out(rb9, l9, c9), "reconcile": rec_out(r9, l9, c9),
               "allocation": alloc_out(a9), "exit": exit_out(e9, h9)}
    for k, v in w["W9"]["allocation"]["investors"].items():
        v["received"] = r9["handoff"][k]

    for k in ("W1", "W2", "W3", "W4"):
        handoff = {"W1": r1, "W2": r2}.get(k, after)["handoff"]
        for i, v in w[k]["allocation"]["investors"].items():
            v["received"] = handoff[i]
    res["whatIf"] = w
    res["_s07"] = s07
    return res


def gbp(minor):
    return "£{:,}.{:02d}".format(minor // 100, minor % 100)


ABOUT = (
    "Independent oracle results (scripts/oracle/senzu.py, from the PRD (English snapshot docs/en/01_PRD.md) and docs/04_TEST_PLAN.md §3/§3.1) "
    "for the Senzu Labs round sample. Money = integer pence; rates = basis points; multiple100 = multiple in "
    "hundredths (C-DIS-7, half up); microShares = shares x 1e6 (floored); candidate score = SCHEMA reconcile score. "
    "Investor ids: s01 Son Goku, s02 Yamcha, s03 Krillin, s04 Tien. "
    "main.reconcileBeforeReview / main.reconcile (after review: b03 -> s01, b02 and b04 not part of this deal): "
    "lines.<id> = {status, assignedTo, candidates[{id, score}]}; investors.<id> = {received (booked), cashDue "
    "(effective cash due), difference (received - cashDue), status}; totals = {inScope (sum of lines not skipped/"
    "future), inScopeCount, booked, notBooked (inScope - booked), auto / suggested / unmatched / rejected (sums of "
    "in-scope lines with that status), cashDueTotal}; aged = ids flagged long-unmatched; chase = [{id, "
    "outstanding}]; refunds = [{id, amount, reason}]; handoff.<id> = amount carried into allocation "
    "(min(received, cash due); withdrawn absent). "
    "allocation.investors.<id> = {participating, received (amount handed off = R), target (T, before platform "
    "fee), invested (I), fee (investor cash fee: Lead fee or own fee), platformFeeShare (S, 0 unless investors "
    "pay the platform fee), refund, microShares, claimableShares, claimableAmount, unclaimableAmount (I - "
    "claimableAmount)}; allocation.totals = {received, participants, totalInvested, investorFees, refunds, "
    "companyFees (company-paid fees incl. company-paid platform fee), leadInvoice (lead-paid fees incl. "
    "platform fee), wire (to company = totalInvested - companyFees), platformFee, platformFeeBase (B), "
    "platformFeePayer, feeTotals.<fee id>}; allocation.blockers. "
    "exit.steps = {distributable (D = proceeds - exit costs), exitCosts, returnOfCapital, profit, hurdlePaid, "
    "catchUpTranche, catchUpToLead, residual (profit after hurdle and catch-up tranche), residualToLead, "
    "residualToInvestors, carry (total to lead), investorsTotal}; exit.investors.<id> = {capital, distribution, "
    "gain (distribution - capital), multiple100}; exit.tiers (W6 only) = [{upTo100 (multiple ceiling in "
    "hundredths, null = none), rate, profit (profit in that tier), carry}]. "
    "whatIf.W1..W7: each from the reviewed sample with one change (see .change); W5.feePayerChange = C-ALL-10 "
    "preview per investor {cashDue (current), target (T_i), newCashDue (N_i), difference (N_i - cashDue)}, "
    "totals (v0.9.2: refunds counted on the reviewed net received, R-ALL-12.3), feeBefore / feeAfter (Lead fee "
    "total in step 1 / step 3), applySummary (R-ALL-12.3 button text); "
    "W5.reconcile and W5.allocation are after applying and re-handing off.")


def expected_file():
    r = build()
    r.pop("_s07")
    r["about"] = ABOUT
    return r


if __name__ == "__main__":
    data = expected_file()
    text = json.dumps(data, sort_keys=True, indent=1, ensure_ascii=False) + "\n"
    if "--write" in sys.argv:
        with open(EXPECTED_PATH, "w", encoding="utf-8") as fh:
            fh.write(text)
        print("wrote", EXPECTED_PATH)
    else:
        sys.stdout.write(text)
