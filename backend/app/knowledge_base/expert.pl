priority(critical, 1).
priority(severe, 2).
priority(moderate, 3).

recommendation(Victim, Priority, Vehicle, eligible_route) :-
    victim(Victim, Severity),
    priority(Severity, Priority),
    eligible(Vehicle, Victim).

recommendation(Victim, Priority, none, no_eligible_route) :-
    victim(Victim, Severity),
    priority(Severity, Priority),
    \+ eligible(_, Victim).

decision_reason(Victim, Vehicle, unavailable_vehicle) :-
    victim(Victim, _), vehicle(Vehicle, _), \+ available(Vehicle).
decision_reason(Victim, Vehicle, missing_hazard_equipment) :-
    position(Victim, Cell), hazard(Cell, danger), vehicle(Vehicle, _),
    requires(Victim, Gear), \+ equipment(Vehicle, Gear).
decision_reason(Victim, none, blocked_or_disconnected) :- unreachable(Victim).
