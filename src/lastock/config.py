"""Constants shared by the app and the offline scripts.

These numbers must match the pitch deck (appendix, assumptions A1 to A8)
and the case exhibits. Change them here only.
"""

# Business model (deck assumptions)
PRICE_PER_KG = 200          # A2: blended price buyers pay, yen per kg
COMMISSION = 0.15           # A3: platform commission; the store keeps 85%
KG_PER_STORE_PER_DAY = 5    # A1: surplus sold per store per day

# Store costs and savings
DISPOSAL_COST_PER_KG = 95   # case Exh. 8: incineration, yen per kg
STAFF_RATE_PER_HOUR = 1400  # A7: part-time rate, yen per hour
STAFF_MIN_PER_DAY = 25      # A7: staff minutes per store per day

# Pilot
PILOT_STORES = 5
PILOT_DAYS = 84             # 12 weeks

# Marketplace pricing (draft rules, see docs/spec.md section 4.1)
RESTAURANT_SHARE_OF_LIST = 0.50
LATE_DROP = 0.10            # drop in share of list price if unreserved at 16:00
PRICE_FLOOR_SHARE = 0.20    # restaurant price never below 20% of list
PROCESSOR_PRICE_PER_KG = {  # case Exh. 3 range: 30 to 80 yen per kg
    "produce": 40,
    "bakery": 30,
    "meat": 80,
    "seafood": 70,
}
