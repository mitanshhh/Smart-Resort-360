from typing import List, Dict, Any, Tuple
from sqlmodel import Session, select
import math

from app.models import Guest, Stay, GuestBill

def kmeans_cluster_1d(data: List[float], k: int = 3, max_iters: int = 20) -> Tuple[List[int], List[float]]:
    """
    1D K-Means clustering implementation.
    Returns cluster assignments per data point and sorted cluster centroids.
    """
    if not data:
        return [], [0.0] * k

    n = len(data)
    min_val, max_val = min(data), max(data)

    if min_val == max_val:
        return [0] * n, [min_val] * k

    # Initialize centroids evenly spaced between min and max
    step = (max_val - min_val) / max(1, k - 1) if k > 1 else 0
    centroids = [min_val + i * step for i in range(k)]
    assignments = [0] * n

    for _ in range(max_iters):
        # 1. Assignment step
        new_assignments = []
        for val in data:
            distances = [abs(val - c) for c in centroids]
            closest_cluster = distances.index(min(distances))
            new_assignments.append(closest_cluster)

        if new_assignments == assignments and _ > 0:
            break
        assignments = new_assignments

        # 2. Update step
        for i in range(k):
            cluster_points = [data[idx] for idx, cluster in enumerate(assignments) if cluster == i]
            if cluster_points:
                centroids[i] = sum(cluster_points) / len(cluster_points)

    return assignments, centroids


def perform_guest_segmentation(db: Session) -> Dict[str, Dict[str, Any]]:
    """
    Performs K-Means clustering (k=3) on all guests based on cumulative spend and stay metrics.
    Categorizes guests into 'VIP', 'MID_TIER', and 'STANDARD'.
    """
    try:
        guests = db.exec(select(Guest)).all()
    except Exception:
        return {}

    if not guests:
        return {}

    # Pre-fetch stays and bills
    all_stays = db.exec(select(Stay)).all()
    stays_by_guest = {}
    for s in all_stays:
        if s.guestId:
            stays_by_guest.setdefault(s.guestId, []).append(s)

    all_bills = db.exec(select(GuestBill)).all()
    bills_by_stay = {}
    bills_by_guest = {}
    for b in all_bills:
        if b.stayId:
            bills_by_stay.setdefault(b.stayId, []).append(b)
        if b.guestId:
            bills_by_guest.setdefault(b.guestId, []).append(b)

    guest_spends: List[float] = []
    guest_meta: List[Dict[str, Any]] = []

    for g in guests:
        g_stays = stays_by_guest.get(g.id, [])
        g_bills = list(bills_by_guest.get(g.id, []))
        for s in g_stays:
            for b in bills_by_stay.get(s.id, []):
                if b not in g_bills:
                    g_bills.append(b)

        total_spend = sum(b.grandTotal for b in g_bills)
        guest_spends.append(total_spend)
        guest_meta.append({
            "guestId": g.id,
            "totalSpend": total_spend,
            "invoiceCount": len(g_bills),
            "stayCount": len(g_stays)
        })

    # Run K-Means clustering (k=3)
    k = min(3, max(1, len(guest_spends)))
    assignments, centroids = kmeans_cluster_1d(guest_spends, k=k)

    # Rank clusters by centroid spend (0 = lowest, k-1 = highest)
    indexed_centroids = sorted(enumerate(centroids), key=lambda x: x[1])
    cluster_rank_map = {old_idx: rank for rank, (old_idx, _) in enumerate(indexed_centroids)}

    # Map rank to tier names
    tier_mapping = {
        2: ("VIP", "VIP Customer", "Gold"),
        1: ("MID_TIER", "Mid-Tier Customer", "Blue"),
        0: ("STANDARD", "Standard Guest", "Slate")
    }
    if k == 2:
        tier_mapping = {
            1: ("VIP", "VIP Customer", "Gold"),
            0: ("STANDARD", "Standard Guest", "Slate")
        }
    elif k == 1:
        tier_mapping = {
            0: ("STANDARD", "Standard Guest", "Slate")
        }

    results: Dict[str, Dict[str, Any]] = {}
    for idx, meta in enumerate(guest_meta):
        cluster_idx = assignments[idx]
        rank = cluster_rank_map.get(cluster_idx, 0)
        tier_code, tier_label, tier_color = tier_mapping.get(rank, ("STANDARD", "Standard Guest", "Slate"))

        # Threshold safety override if spend is exceptional
        if meta["totalSpend"] >= 150000.0:
            tier_code, tier_label, tier_color = "VIP", "VIP Customer", "Gold"

        results[meta["guestId"]] = {
            "tier": tier_code,
            "tierLabel": tier_label,
            "tierColor": tier_color,
            "totalSpend": round(meta["totalSpend"], 2),
            "invoiceCount": meta["invoiceCount"],
            "clusterRank": rank
        }

    return results
