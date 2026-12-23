suitable_vehicle(Vehicle, Victim) :-
    available(Vehicle),
    requires(Victim, Equipment),
    equipment(Vehicle, Equipment),
    forall(requires_vehicle(Victim, Type), vehicle(Vehicle, Type)),
    forall(people(Victim, Count),
           (capacity(Vehicle, Seats), atom_number(Seats, C), atom_number(Count, N), C >= N)).

:- table reachable/2.
reachable(A, B) :- road(A, B).
reachable(A, C) :- reachable(A, B), road(B, C).

eligible(Vehicle, Victim) :-
    suitable_vehicle(Vehicle, Victim),
    position(Vehicle, A),
    position(Victim, B),
    ( A = B ; reachable(A, B) ).

eligible_transport(Incident, Hospital) :-
    hospital_requirement(Incident, Capability),
    simulated_hospital(Hospital, Capability, available),
    transport_witness(Incident, Hospital).

inferred_response(Capability, Rule) :-
    response_rule(Rule, Capability),
    forall(response_premise(Rule, Fact), reported_fact(Fact)).
