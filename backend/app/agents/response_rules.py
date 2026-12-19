"""Declarative educational capability rules shared with the approved Python knowledge base query."""

CAPABILITIES = {
    "medical": ("ambulance", "medical"),
    "firefighting": ("firetruck", "fire"),
    "extrication": ("rescue", "extrication"),
    "water_rescue": ("rescue", "water"),
}

RESPONSE_RULES = (
    ("medical_category", {"category:medical"}, "medical"),
    ("accident_assessment", {"accident_assessment"}, "medical"),
    ("multiple_category", {"category:multiple"}, "medical"),
    ("reported_injuries", {"injured"}, "medical"),
    ("building_fire", {"category:fire"}, "firefighting"),
    ("vehicle_fire", {"category:vehicle_fire"}, "firefighting"),
    ("reported_fire", {"active_fire"}, "firefighting"),
    ("reported_entrapment", {"trapped"}, "extrication"),
    ("building_collapse", {"category:collapse"}, "extrication"),
    ("infrastructure_incident", {"category:infrastructure"}, "extrication"),
    ("industrial_incident", {"category:industrial"}, "extrication"),
    ("flood_category", {"category:flood"}, "water_rescue"),
    ("reported_flood", {"flooded"}, "water_rescue"),
)

PRIORITY_RULES = (
    ("reported_immediate_danger", {"condition:danger"}, "priority:critical"),
    ("reported_entrapment_priority", {"trapped"}, "priority:critical"),
    ("multiple_affected_people", {"multiple_victims"}, "priority:severe"),
    ("active_fire_priority", {"respond:firefighting"}, "priority:severe"),
    ("flood_priority", {"respond:water_rescue"}, "priority:severe"),
    ("reported_road_hazard", {"condition:hazard"}, "objective:hazard"),
    ("reported_flood_hazard", {"flooded"}, "objective:hazard"),
)

# This is a classroom access rule based on the OSM road class, not clearance certification.
ROAD_LIMITS = {"firetruck": ("service", "track", "path", "footway", "steps", "cycleway")}
