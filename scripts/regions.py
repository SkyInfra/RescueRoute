"""Bounds and actual city centers used to prepare RescueRoute routing packs."""

REGIONS = {
    "metro": (
        "Islamabad–Rawalpindi",
        "Islamabad Capital Territory / Punjab",
        (73.066, 33.641),
        (72.93, 33.51, 73.24, 33.79),
    ),
    "lahore": ("Lahore", "Punjab", (74.343, 31.551), (74.19, 31.39, 74.48, 31.66)),
    "karachi": ("Karachi", "Sindh", (67.035, 24.861), (66.89, 24.78, 67.26, 25.09)),
    "peshawar": ("Peshawar", "Khyber Pakhtunkhwa", (71.577, 34.008), (71.39, 33.91, 71.72, 34.11)),
    "faisalabad": ("Faisalabad", "Punjab", (73.080, 31.421), (72.94, 31.30, 73.22, 31.56)),
    "multan": ("Multan", "Punjab", (71.468, 30.197), (71.32, 30.06, 71.63, 30.34)),
    "quetta": ("Quetta", "Balochistan", (66.996, 30.184), (66.88, 30.08, 67.13, 30.34)),
    "hyderabad": ("Hyderabad", "Sindh", (68.369, 25.392), (68.22, 25.28, 68.52, 25.51)),
    "swabi": ("Swabi", "Khyber Pakhtunkhwa", (72.47, 34.12), (72.36, 34.02, 72.58, 34.22)),
}
