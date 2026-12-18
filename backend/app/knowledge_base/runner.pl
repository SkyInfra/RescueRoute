:- use_module(library(http/json)).
:- ensure_loaded(facts).
:- ensure_loaded(rules).
:- ensure_loaded(expert).

load_facts(Facts) :-
    forall(member([Name|Args], Facts),
        (atom_string(Predicate, Name), maplist(atom_string, Atoms, Args),
         compound_name_arguments(Term, Predicate, Atoms), assertz(Term))).

rows(capabilities, Rows) :-
    findall(_{vehicle:Vehicle,equipment:Equipment}, equipment(Vehicle, Equipment), Rows).
rows(reachable_locations, Rows) :-
    findall(_{from:Source,to:Target}, (
        position(Source, A), position(Target, B), dif(Source, Target),
        ( A = B ; dif(A, B), reachable(A, B) )), Rows).
rows(suitability, Rows) :-
    findall(_{vehicle:Vehicle,victim:Victim}, suitable_vehicle(Vehicle, Victim), Rows).
rows(eligibility, Rows) :-
    findall(_{vehicle:Vehicle,victim:Victim}, eligible(Vehicle, Victim), Rows).
rows(connections, Rows) :-
    findall(_{vehicle:Vehicle,hospital:Hospital}, (
        available(Vehicle), position(Vehicle, From), hospital(Hospital, To),
        (From = To ; dif(From, To), reachable(From, To))), Rows).
rows(recommendations, Rows) :-
    findall(_{victim:Victim,priority:Priority,vehicle:Vehicle,reason:Reason},
        recommendation(Victim, Priority, Vehicle, Reason), Results),
    sort(priority, @=<, Results, Rows).
rows(response_requirements, Rows) :-
    findall(_{capability:Capability,rule:Rule}, inferred_response(Capability, Rule), Rows).
rows(transport_eligibility, Rows) :-
    findall(_{incident:Incident,hospital:Hospital}, eligible_transport(Incident, Hospital), Rows).
rows(reasons, Rows) :-
    findall(_{victim:Victim,vehicle:Vehicle,reason:Reason},
        decision_reason(Victim, Vehicle, Reason), Rows).

main :-
    json_read_dict(current_input, Input),
    load_facts(Input.facts),
    atom_string(Query, Input.query),
    call_with_time_limit(2, rows(Query, Rows)),
    json_write_dict(current_output, _{rows:Rows}).
