"""Region merge hierarchy.

Over-segment into superpixels, then merge greedily (Ward cost on mean Lab colour),
recording every merge. The record is the product: cutting it at any level gives a
partition, and each wall between two regions gets the level at which it disappears.
"""
import heapq
import numpy as np


class MergeTree:
    """Dendrogram over integer node ids. Leaves are 1..n, merged nodes n+1.. ."""

    def __init__(self, n_leaves):
        self.n_leaves = n_leaves
        self.merges = []          # (a, b, new_id, level) in merge order, level non-decreasing
        self.parent = {}

    def add(self, a, b, new, level):
        self.merges.append((a, b, new, level))
        self.parent[a] = new
        self.parent[b] = new

    def cut_labels(self, n_regions):
        """Map leaf id -> representative id after merging down to `n_regions`."""
        rep = list(range(self.n_leaves + 1))
        find = _finder(rep)
        steps = max(0, self.n_leaves - n_regions)
        for a, b, _new, _lvl in self.merges[:steps]:
            ra, rb = find(a if a <= self.n_leaves else self._leaf[a]), find(b if b <= self.n_leaves else self._leaf[b])
            rep[rb] = ra
        return np.array([find(i) for i in range(self.n_leaves + 1)])

    def finalize(self):
        # one leaf under each internal node, so unions can be expressed on leaves only
        self._leaf = {}
        for a, b, new, _ in self.merges:
            self._leaf[new] = a if a <= self.n_leaves else self._leaf[a]
        return self


def _finder(rep):
    def find(i):
        while rep[i] != i:
            rep[i] = rep[rep[i]]
            i = rep[i]
        return i
    return find


def adjacency(labels):
    """Set of (a, b), a < b, for 4-connected neighbouring labels."""
    pairs = set()
    for sl_a, sl_b in ((np.s_[:, :-1], np.s_[:, 1:]), (np.s_[:-1, :], np.s_[1:, :])):
        a, b = labels[sl_a].ravel(), labels[sl_b].ravel()
        m = a != b
        lo, hi = np.minimum(a[m], b[m]), np.maximum(a[m], b[m])
        pairs.update(map(tuple, np.unique(np.stack([lo, hi], 1), axis=0)))
    return pairs


def build_merge_tree(labels, lab_image, forbid=None):
    """Greedy Ward merging of `labels` (1..n) on mean colour of `lab_image`.

    forbid: optional set of frozenset({a, b}) leaf pairs that must merge last (hard
    boundaries such as a user-confirmed subject outline); their cost is offset upward.
    Returns a finalized MergeTree. Levels are sqrt(Ward cost / total pixels): a colour
    distance scaled by region size, monotone non-decreasing along the merge order.
    """
    n = int(labels.max())
    flat = labels.ravel()
    count = np.bincount(flat, minlength=n + 1).astype(float)
    total = np.stack([np.bincount(flat, weights=lab_image[..., c].ravel(), minlength=n + 1) for c in range(3)], 1)
    npx = float(labels.size)
    nodes = {i: (count[i], total[i]) for i in range(1, n + 1) if count[i] > 0}
    nbrs = {i: set() for i in nodes}
    hard = {i: set() for i in nodes}
    for a, b in adjacency(labels):
        if a in nodes and b in nodes:
            nbrs[a].add(b); nbrs[b].add(a)
            if forbid and frozenset((a, b)) in forbid:
                hard[a].add(b); hard[b].add(a)

    def cost(a, b):
        (na, sa), (nb, sb) = nodes[a], nodes[b]
        d2 = float(np.sum((sa / na - sb / nb) ** 2))
        c = np.sqrt(na * nb / (na + nb) * d2 / npx)
        return c + (1000.0 if b in hard[a] else 0.0)

    heap = [(cost(a, b), a, b) for a in nodes for b in nbrs[a] if a < b]
    heapq.heapify(heap)
    tree = MergeTree(n)
    nxt, level = n + 1, 0.0
    while heap:
        c, a, b = heapq.heappop(heap)
        if a not in nodes or b not in nodes:
            continue
        level = max(level, c)
        new = nxt; nxt += 1
        nodes[new] = (nodes[a][0] + nodes[b][0], nodes[a][1] + nodes[b][1])
        nb = (nbrs[a] | nbrs[b]) - {a, b}
        # a boundary stays hard only if every leaf pair across it was hard: keep it simple, any
        hd = (hard[a] | hard[b]) - {a, b}
        for k in (a, b):
            del nodes[k]
            for m in nbrs.pop(k):
                if m in nbrs:
                    nbrs[m].discard(k); hard[m].discard(k)
            hard.pop(k)
        nbrs[new], hard[new] = nb, hd
        for m in nb:
            nbrs[m].add(new)
            if m in hd:
                hard[m].add(new)
            heapq.heappush(heap, (cost(new, m), new, m))
        tree.add(a, b, new, level)
    return tree.finalize()
