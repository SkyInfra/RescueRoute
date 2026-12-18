"""Permutation GA with tournament selection, order crossover and elitism."""

from random import Random


def order_crossover(first, second, left, right):
    """Preserve the first parent's half-open slice and fill in second-parent order."""
    segment = first[left:right]
    remaining = iter(gene for gene in second if gene not in segment)
    return tuple(first[i] if left <= i < right else next(remaining) for i in range(len(first)))


def swap_mutation(chromosome, first, second):
    genes = list(chromosome)
    genes[first], genes[second] = genes[second], genes[first]
    return tuple(genes)


def genetic_algorithm(
    initial, cost, trace, size=24, generations=30, mutation=0.2, crossover=0.8, seed=42
):
    rng = Random(seed)
    population = [tuple(initial)] + [tuple(rng.sample(initial, len(initial))) for _ in range(size - 1)]
    history = []
    for generation in range(generations + 1):
        population.sort(key=cost)
        best = population[0]
        observations = [
            {"genes": genes, "cost": cost(genes), "fitness": 1 / (1 + cost(genes))}
            for genes in population
        ]
        average = sum(item["cost"] for item in observations) / size
        history.append(
            {
                "step": generation,
                "best": cost(best),
                "average": average,
                "sequence": best,
                "best_fitness": observations[0]["fitness"],
                "average_fitness": sum(item["fitness"] for item in observations) / size,
                "worst_fitness": observations[-1]["fitness"],
            }
        )
        trace.emit(
            "generation",
            generation=generation,
            best=best,
            average_cost=average,
            population=observations,
        )
        if generation == generations:
            break
        # Preserve the elite. Remaining slots are filled with offspring.
        survivors = [best]
        while len(survivors) < size:
            first = min(rng.sample(population, min(3, size)), key=cost)
            second = min(rng.sample(population, min(3, size)), key=cost)
            trace.emit("select_parents", first=first, second=second)
            child = first
            if len(initial) > 1 and rng.random() < crossover:
                left, right = sorted(rng.sample(range(len(initial) + 1), 2))
                child = order_crossover(first, second, left, right)
                trace.emit("crossover", first=first, second=second, left=left, right=right, child=child)
            if len(initial) > 1 and rng.random() < mutation:
                a, b = rng.sample(range(len(initial)), 2)
                mutated = swap_mutation(child, a, b)
                trace.emit("mutation", before=child, after=mutated, indices=[a, b])
                child = mutated
            survivors.append(child)
        trace.emit("survivors", elite=best, population=survivors)
        population = survivors
    return population[0], history
