# Zambezi Exchange — Commercial Review and Build Plan

**Prepared:** 12 December 2026
**Purpose:** test the brief against evidence, then set a plan you can defend to a partner, a customer or an investor.
**Rule used throughout:** facts carry a source. Assumptions are marked **ASSUMPTION** and must be tested with real businesses before money is spent on them.

---

## 1. Verdict in one page

The vision is sound. The distribution layer for African tourism really is broken, and B2B coordination — not consumer booking — is the gap. But the brief as written cannot be built and funded in the order it lists. Three findings change the plan:

1. **Victoria Falls is a market to prove the model, not a market to earn from.** The addressable population is small: about 5,000–6,000 beds in and around the city (2024 city master-plan estimate), ZTA lists 11 hotels and 992 rooms in its narrower hotel table, and ZimParks estimates "90 odd" activity providers in the area. Even at good conversion, subscription revenue from this cohort is tens of thousands of USD a year. That is a pilot budget, not a company.
2. **The regulator now covers you directly.** The Tourism Act, 2026 (Act 5 of 2026) came into force on 30 October 2026 and adds express duties for accommodation-booking platforms, including checking that listed hosts are registered. ZTA has said travel agents, including online agents, must register. "We are only software" will not be assumed to be true — it must be established in writing.
3. **The fastest, licence-free revenue is commission invoiced to the supplier, not money collected from the buyer.** If you collect customer money, hold it, pool it or pay it out to multiple suppliers, you are in payment-services territory under the National Payment Systems Act. If the supplier is merchant of record and you invoice your fee monthly, you are a software and marketing supplier. That one design choice removes most of the legal risk in section 10 of the brief.

**Recommendation:** run a 90-day founding pilot with 20–25 businesses in Victoria Falls, designed to produce one measurable number — additional bookings and revenue that members can only attribute to the network — and build only the three modules that produce that number. Treat subscription as the second revenue line, not the first.

---

## 2. What the research confirms

### 2.1 The market is real and is growing

| Indicator | Figure | Source |
|---|---|---|
| Zimbabwe international arrivals 2025 | 1,777,569 | 2025 Annual Review, Ministry of Finance |
| Zimbabwe tourism receipts 2025 | about US$1.3bn (US$796m international, US$506m domestic) | ZTA Tourism Trends and Statistics 2025 |
| Victoria Falls airport passenger movements 2024 | 505,426 (390,010 in 2023) | ACZ figures via The Herald |
| Victoria Falls airport Jan–Sep 2025 | 463,848, up 13.57% year on year | Airports Company of Zimbabwe |
| Victoria Falls hotel room occupancy 2024 | 63% (53% in 2023) | ZTA 2024 Trends Report |
| Accommodation capacity, Victoria Falls | 5,000–6,000 beds; 60+ ZTA-registered facilities | 2024 Victoria Falls City Master Plan |
| Activity providers, Victoria Falls area | "90 odd" estimated | ZimParks Zambezi–Victoria Falls management plan, 2024 |

Passenger movements and arrivals are different measures. Do not add them. The honest reading is: demand is up, occupancy is above 60%, and the supplier base is a few dozen serious businesses, not hundreds.

### 2.2 The pain is documented, but weakly quantified

Published commercial terms show how operators handle risk, not how often the risk bites:

- Shearwater's reseller terms require full payment before travel unless credit is agreed separately — so credit is discretionary, not standard.
- Victoria Falls Hotel terms apply a 100% no-show charge and define peak season as July–November plus 20 December–10 January.
- A 2026 Tourism Business Council of Zimbabwe statement describes group bookings made one to two years ahead, and the difficulty of changing prices already released to intermediaries.
- A 2025 Bindura University dissertation on Victoria Falls describes agent dependence and reliance on WhatsApp and Excel.

There is **no public source** that quantifies agent commission rates, late-payment frequency or no-show rates in Victoria Falls. The brief must not claim any. Those are the first four questions in the pilot interviews.

### 2.3 Competitors already solve most of the software

| Provider | Published price | Booking fee | B2B / resale layer |
|---|---|---|---|
| Bókun (Tripadvisor) | Free, $49, $149, $499/mo | 1.5% / 1.25% / 1% on plan | Marketplace of 2,600+ resellers; agent booking areas on upper plans |
| Rezdy | $49 / $99 / $249 per month | 3% per online booking | Agent Marketplace, 25,000+ resellers claimed; 2% fee on agent commissions for automated payouts |
| FareHarbor | No monthly fee published | Not published | Distribution network; API partners need $100k trailing volume, €1,000 connection + €1,000/year |
| Regiondo | €59 / €99 per month | "Small" fee, not published | Partner accounts €99/mo receive agreed commission |
| TrekkSoft | €49 / €149 / €249 per month | 3% / 2.5% / 2% | Partner Network on mid tier, unlimited agents |
| Checkfront | $99/mo | 3% per online booking | 20,000+ resellers claimed, no extra reseller fee |
| Rezgo | No subscription | 4.9% online, 0.9% POS | Any account can act as reseller; markups configurable |
| Viator | $29 per listing submission | Varies by location | Distribution to partner agents |
| GetYourGuide | Free to list | 20–30% range by country, contract-specific | Marketplace only |

Conclusion: **do not build a booking engine.** Any operator who wants software can have it for $49 a month or less, and Bókun, Rezdy and TrekkSoft already offer partner resale. A Victoria Falls network that sells "bookings software" is competing on the one axis where it cannot win.

---

## 3. Where the brief is wrong or risky

### 3.1 "Build a network, then charge" has no revenue model in year one
Subscription revenue from ~25 Victoria Falls businesses at $39/month is about **$11,700 a year**. Even 100 members at $49/month is **$58,800**. A single Zimbabwe-focused subscription business has a realistic ceiling of a few hundred thousand dollars a year, because the licensed operator population is small. That is a good business for its owners. It is not a venture-scale business, and it will not pay for the product described in sections 5A–5F.

**Fix:** revenue must come from take-rate on transacted value, plus a high-value tier for the few organisations that move the most volume (DMCs, large lodges, agencies, inbound operators).

### 3.2 The Capacity Exchange as written creates a payment-services problem
"Reservation requests, supplier confirmation, expiry, partner pricing, fulfilment tracking" quickly becomes "collect money, hold money, split money". That requires a licensed payment provider arrangement or RBZ authorisation.

**Fix:** the supplier is merchant of record. The buyer pays the supplier directly, or through the supplier's own Paynow/Pesepay link. Zambezi Exchange records the transaction, tracks status, and invoices its fee monthly against a signed commission schedule. You never hold customer funds, so you never need to be a payment institution. Add split payouts only after a written PSP arrangement.

### 3.3 "Never force businesses to abandon their existing software" is true, but it is not a feature
It is table stakes. Bókun, Rezdy and TrekkSoft already sit on top of other systems through APIs. Your interoperability promise only has value if you do something the incumbents cannot: **local verification, local commercial relationships and a demand desk that a foreign OTA will never staff.**

Do not promise deep two-way integration with Bókun and Rezdy in the pilot. Manual or semi-manual is acceptable for 25 businesses. Integration is a year-two cost, not a launch requirement.

### 3.4 "Free for founding members" converts badly and attracts tyre-kickers
The brief says do not charge before showing value. Agreed — but free-forever creates members who never transact, which kills the network's most valuable asset: proof that it works.

**Fix:** 60 days free, then a founding rate with a written value report. A business that will not pay $25–$39/month after seeing its own transaction report was never a customer.

### 3.5 A verified directory is not a defensible product
Verification is good for trust and good for the regulator conversation. It is not a moat — anyone can copy a directory. The moat is: (a) a trusted local verification standard that buyers rely on, (b) the recorded history of who transacts well with whom, and (c) being the default place a Victoria Falls business posts an opportunity. All three come from transactions, not from listings.

### 3.6 The Opportunity Exchange is the wedge, and the brief buries it
The brief treats section 5B as one module among six. It should be the **product**. Everything else supports it: a verified profile so people reply, capacity listings so replies become bookings, a dashboard so members see value, agreements so commission is clear.

Positioning sentence worth testing: **"The tender board for Victoria Falls tourism."** A hotel with a group of 40 needing two safari vehicles and a boat cruise posts it once, and verified partners respond with real rates.

---

## 4. Legal and regulatory position (Zimbabwe, 2026)

This is a research summary, not legal advice. Confirm each item with counsel before launch.

| Item | Position | Action before launch |
|---|---|---|
| Company | Companies and Other Business Entities Act; register via CIPZ; ZIMRA tax registration; 25% company income tax | Incorporate, register with ZIMRA, open USD and ZiG accounts |
| Platform status under tourism law | Tourism Act, 2026 (in force 30 Oct 2026) adds duties for accommodation-booking platforms, including host registration checks. ZTA says online travel agents must register | Get ZTA's written classification of your model. If classed as an agent, register in the right category and budget for it |
| Payments | Platform holding or splitting customer funds may be a payment service under the National Payment Systems Act. EcoCash and Pesepay appear on RBZ's 2025 approved list; Paynow and DPO do not appear on that document — verify the contracting entity directly | Supplier is merchant of record. Monthly commission invoicing. Use a licensed PSP for any collection you do handle |
| Data protection | Cyber and Data Protection Act; SI 155/2024 requires data-controller licensing by POTRAZ and a data protection officer. Breach notification to POTRAZ within 24 hours | Apply for data-controller licence; appoint DPO; write a privacy notice and a breach procedure |
| Consumer protection | Consumer Protection Act 2019: clear supplier identity, total price, cancellation terms, ability to correct an electronic order before completion | Even in B2B, publish plain terms, cancellation rules and a dispute procedure |
| VAT | Compulsory registration above US$25,000 taxable supplies in 12 months. Standard rate 15.5% from 1 January 2026. Tourism zero-rating is specific and does not cover every booking or commission | Get ZIMRA's view on the taxable supply: commission only, or full booking value |
| Cross-border payments | Foreign payments through authorised dealer banks; 2025 FX guidelines require acquittal within 90 days | Have contracts and invoices ready; ask the bank to classify commission payments to Zambian partners before promising settlement dates |

**One sentence to keep:** you are a software and marketing supplier that invoices a fee. You are not a bank, a wallet, or a trustee of other people's money.

---

## 5. The commercial model that survives contact

### 5.1 What you charge, in order

| Line | Price | When | Why it works |
|---|---|---|---|
| Founding membership | Free for 60 days, then US$29/month (single property) / US$59 (multi-property or operator with 3+ products) | After pilot proof | Anchored well below Bókun's $49 + 1.5% and Rezdy's $49 + 3% |
| Network transaction fee | 1.5% of completed network GMV, invoiced to the supplier monthly | From first transacted booking | Small enough to accept, big enough to grow with value |
| Verified partner badge / priority placement | US$99/year | Year 2 | Only sell after buyers say verification changes who they choose |
| Enterprise / DMC tier | US$249–$499/month | When one member brings 20+ partners | Sourcing, multi-property dashboards, API |
| Onboarding and verification service | US$50–$150 one-off | Optional | Real work, real cost; charge for it |
| API / integration access | Quote | Year 2+ | Do not sell before it exists |

**ASSUMPTION to test:** willingness to pay $29/month in Victoria Falls. Test with a signed founding agreement, not a verbal yes.

### 5.2 Why the fee is 1.5% and not 10%
B2B tourism distribution normally runs 10% retail agent, 20% wholesale, 30% inbound operator, 10–15% OTA (Tourism Australia; Tourism NT). You cannot charge those rates as a coordination layer that adds no inventory of its own. Start at 1.5% as a network fee and let members set their own partner commissions (5–15%, as Sunbonoo advertises) inside the deal. Your fee is for the connection and the record, not for the inventory.

### 5.3 Illustrative arithmetic — label it as a model, not a forecast

```
Pilot cohort: 25 businesses
Convert 15 at $29/mo ................ $435/mo
Completed network GMV, month 9 ...... $40,000/mo   (ASSUMPTION: ~130 deals at $300)
1.5% network fee .................... $600/mo
Total ............................... ~$1,035/mo  ≈ $12,400/yr
```

That number is the point. A single-destination subscription-and-take-rate model in Victoria Falls produces pilot-scale revenue. It becomes a company only when (a) take-rate grows because volume grows, and (b) the model repeats in Livingstone, Kasane and Maun with the same code and the same playbook.

Scale test: at $29/month average and 1.5% take rate, reaching US$1m ARR needs roughly **2,000 paying businesses plus about US$4m of annual network GMV**. Zimbabwe does not have 2,000 licensed tourism businesses of this type. So: either the ARPU rises through enterprise and cross-border tiers, or the market count rises through regional expansion. Both are year-two decisions that depend on the pilot proving repeat usage.

---

## 6. The 90-day founding pilot

### 6.1 Target cohort (25 businesses, by role in the network)

- 6 hotels and lodges (the buyers of activities and transfers)
- 4 travel agencies and DMCs (the buyers of everything)
- 8 activity and experience providers (supply, including one cruise and one helicopter or microlight operator)
- 4 transport and transfer companies
- 3 safari operators
- 2 spare slots for businesses the first 23 ask for by name

Deliberately unbalanced: more buyers than suppliers at the start, because a supplier with no buyer leaves.

### 6.2 Interview script — the only questions that matter

1. Show me the last three bookings you made with another Victoria Falls business. How did you make them?
2. What commission did you agree, and where is that written down?
3. When did a partner last let you down? What did it cost you?
4. How much of your business comes from agents or partners outside your own website?
5. If you could fill one gap in your product tomorrow, what is it, and who in town could fill it?
6. Would you pay US$29 a month for a place to post and answer opportunities? (Record the answer, then ask for a signature.)

Capture the verbatim answers in a spreadsheet. These become your landing page copy and your investor evidence.

### 6.3 Pilot success criteria — agreed before you start

| Metric | Target by day 90 |
|---|---|
| Businesses onboarded and verified | 25 |
| Opportunities posted | 40 |
| Opportunities answered within 24 hours | 60% |
| Opportunities converted to a deal | 15 |
| Completed transactions with recorded commission | 10 |
| Members who transacted twice | 8 |
| Self-reported additional revenue, evidenced by a booking record | Aggregated and reported per member |
| Founding conversion to paid after 60 days | 60% of the cohort |

**Kill or pivot rule:** if fewer than 8 members complete a second transaction by day 120, the network does not have repeat usage. Stop spending on product. Either narrow to the one segment that did transact, or run it as a paid service business.

### 6.4 What you must not do in the pilot
- Do not build mobile apps.
- Do not build payment collection.
- Do not promise Bókun or Rezdy integration dates.
- Do not onboard anyone you have not met.
- Do not publish any number you cannot trace to a source or a booked transaction.

---

## 7. Product scope: build three things, not six

### Build now (months 1–4)
1. **Verified business profile** — legal name, ZTA number, category, services, operating areas, contacts, named users. Verification: documents checked by a human, checked once a year, badge shown with the check date.
2. **Opportunity Exchange** — post, browse by category and date, respond with a rate, message thread, mark as won or lost. This is the product.
3. **Capacity listings** — supplier posts dated availability (seats, rooms, vehicles) with a partner rate and an expiry. Requests are **requests** until the supplier confirms in writing. Status vocabulary enforced by the system: `posted → requested → confirmed → fulfilled / expired / cancelled`. Never let the UI say "confirmed" without a supplier action.

### Build next (months 5–9)
4. Partner agreements and commission schedules, versioned and countersigned in the platform.
5. Transaction ledger and monthly commission statement (the invoice you send, not a payment rail).
6. Dashboard: opportunities, connections, requests, confirmed transactions, network revenue, commissions due, cancellations.

### Defer
Disputes workflow beyond a structured record and an email; analytics products; AI itinerary sourcing; cross-border discovery; native mobile apps; review systems beyond verified-partner references.

### Design direction (from section 12 of the brief, made concrete)
- Midnight navy `#0B1B2B` as the surface, emerald `#0E7C5A` for confirmation and money, white for space, silver `#C9D1D9` for dividers used only where a divider carries meaning.
- No gradients, no drop shadows, no illustration. Type hierarchy and spacing do the work.
- Numbers are the visual language: tables, deltas, statuses. It should read like a settlement screen, not a brochure.
- One rule: **never show a figure without its period and its source.**

---

## 8. Go-to-market, corrected

The brief's nine steps are right in substance. Two changes:

1. **Recruit in pairs.** Never onboard a supplier without the buyer who asked for them, and never onboard a buyer without a supplier ready to serve them. The city is small enough to do this by hand for 25 businesses.
2. **Sell the first transaction, not the platform.** The pilot's job is to produce ten completed, recorded, commissioned transactions. Everything else is a means to that.

Founding-member pitch, one paragraph:
> You already use your own system. We are not replacing it. Zambezi Exchange is where Victoria Falls businesses post what they need and answer what others need, with verified partners and agreed commission written down. For 60 days it costs nothing. After that it is US$29 a month plus 1.5% of what the network actually books for you. If it books nothing, you cancel.

Expansion: Livingstone is the correct second market — 5,269 bed spaces in the district (council planning document), 32,116 tourist arrivals at Livingstone airport in 2023 (Zambia Tourism Agency). Cross-border trades (Zimbabwe agent, Zambian supplier) are the single most defensible thing you can offer that Bókun cannot: a Vic Falls hotel selling a Chobe day trip or a Livingstone activity needs a partner it can trust and a record of the deal. Do not open Livingstone until Victoria Falls shows repeat usage.

---

## 9. Risks, ranked

| Risk | Likelihood | Mitigation |
|---|---|---|
| Members join, never transact | High | Buyer-heavy cohort, pair recruiting, kill rule at 10 transactions |
| Disintermediation after first intro | High | Fee is small, record-keeping is the product (agreements, statements, dispute record) |
| ZTA classifies the platform as an online travel agent | Medium | Written classification before launch; budget for registration |
| RBZ view on any money flow | Medium | Supplier is merchant of record; no pooled funds; PSP-only collection |
| Incumbent adds a Victoria Falls network feature | Medium | Incumbents are global and will not verify local businesses or staff a local desk |
| Founder cannot fund 12 months of build | Medium | Keep the build to the three modules; no app, no integration work |
| Data breach / POTRAZ penalty | Low–Medium | Licence, DPO, minimal data collection, audit log from day one |

---

## 10. Answers to the five questions in section 14 of the brief

**Why would a business join?** Because another Victoria Falls business it already trusts asked it to, and because it has a specific gap it cannot fill from its own client base.

**What measurable value will it receive?** A count of opportunities received and answered, requests converted, transactions completed, commission earned and commission owed — per member, per month, exportable.

**Why would it continue?** Because the record of agreements and settled commission lives there, and because leaving means losing access to the partners who answer fastest.

**What makes it hard to replace?** Verified local identity plus transaction history plus the habit of posting. A global OTA can copy the screens; it cannot copy who answers within 24 hours in Victoria Falls.

**Can it earn without forcing a system change?** Yes, if the platform never becomes the system of record for inventory in the pilot. It records the deal, not the seat map.

---

## 11. Next 30 days

1. Incorporate, register with ZIMRA, open bank accounts. (Week 1)
2. Write to ZTA for a classification opinion on the model; write to POTRAZ on the data-controller licence; brief a payments lawyer on the money flow. (Week 1–2)
3. Interview 20 businesses with the script in §6.2. Record verbatim. (Week 2–4)
4. Build the profile + opportunity exchange as a working web app, usable on a phone. Seed it by hand with 10 opportunities taken from the interviews. (Week 2–6)
5. Sign 25 founding agreements with the 60-day free period and the published price. (Week 4–8)
6. Open the first transaction, record it end to end, and send the first commission statement. (Week 8–12)

Nothing in this document should be published as a market statistic. The only figures you may quote publicly are the ones in §2 with their sources, and your own pilot records.

---

### Sources
Bókun pricing · rezdy.com/pricing · Rezdy Agent Marketplace FAQ · fareharbor.com terms and help centre · go.regiondo.com/pricing · trekksoft.com/en/pricing · checkfront.com/pricing · rezgo.com/pricing · supplier.viator.com · getyourguide.supply · Tourism Australia distribution guide · Tourism NT pricing and commissions · ZTA Tourism Trends and Statistics 2024 and 2025 · Zimbabwe 2025 Annual Review (Ministry of Finance) · 2024 Victoria Falls City Master Plan · ZimParks Zambezi–Victoria Falls management plan 2024 · Airports Company of Zimbabwe · Zambia Tourism Agency Annual Report 2023 · Livingstone Integrated Development Plan · Tourism Act 2026 (Act 5 of 2026) and SI 177/2026 · Tourism Act [Chapter 14:20] · Cyber and Data Protection Act and SI 155/2024 · National Payment Systems Act and RBZ approved providers 2025 · RBZ FX Guidelines FXD4/2025 · Consumer Protection Act 2019 · ZIMRA VAT notices · TBO, Travelgate, TourRadar, SafariBookings, Sunbonoo, Wetu published figures · PhocusWire marketplace analysis · Flywire/ATTA supplier research · World Bank tourism value chain report.
