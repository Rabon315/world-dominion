# Checklist status (honest, verified against this source)
Legend: DONE = implemented + tested here · NOT POSSIBLE HERE = needs Android SDK/device/network · NOT IN SOURCE = ticked by owner but absent from the uploaded zip.

## Stage 0
- Originals untouched: DONE (SHA256 in originals/SHA256SUMS.txt)
- Git + backup: DONE (tag v1.2.0-baseline, then commits)
- Baseline + test results: DONE (docs/BASELINE.md)

## Stage 1
- Complete Android project + Release build: PARTIAL — CI workflow now builds debug+release and signs if KEYSTORE_B64/KEYSTORE_PASS secrets exist. Not built here (no SDK/network).
- Debuggable off / permissions / backup: DONE in CI patch (debuggable=false, allowBackup=false, cleartext=false, DUMP removed). NOTE: the uploaded APK itself is still debug (debuggable=true, allowBackup=true). Unverified until CI runs.
- Install/run on device, save/restore on device: NOT POSSIBLE HERE.

## Stage 2 (www/js/econ.js, tests/econ.js)
- GDP + tax formula: DONE (labour x productivity x tax drag; compliance by legitimacy)
- Government revenue/expense: DONE (monthly revenue, expense, balance, interest, debt)
- Production/consumption: DONE (C, I, G identity -> demand gap -> inflation/slack)
- Population + employment linked: DONE
- Full save validation: DONE (validWorld; old saves upgrade lazily)

## Stage 3
- Country DB / provinces+capitals: NOT IN SOURCE (only 194 names + 30 flags)
- Country id -> map, real borders: NOT DONE (needs GeoJSON/network)

## Stage 4
- War system: DONE in strategy.js (declare, allies join, monthly attrition, victory/defeat/stalemate, region capture, peace requests, economic cost) + UI buttons (diplomacy panel, army panel). Tested; NOT balance-tuned (AI wars ~1/yr per world in sim).
- Independent AI: DONE (4 personalities: growth/military/trade/isolation with own budget shares, actions, aggression)
- Diplomacy/trade: PARTIAL — one trade deal per pair with real productivity effect (old repeatable GDP exploit removed), war cancels trade. No embassies/UN/negotiation.
- Domestic politics/ministries: NOT DONE

## Stage 5
- English translation: NOT IN SOURCE as complete (181/194 country names, partial UI)
- Screen sizes, performance, balance on device: NOT POSSIBLE HERE
- Release build + docs: PARTIAL (workflow + this file)

Known leftovers: legacy trade income in mgmt() is overwritten by worldTick; phase2/phase3/offline tests are obsolete.
