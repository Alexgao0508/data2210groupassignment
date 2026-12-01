"""Build self-contained data payload (dashboard/data.js) for the interactive
Student Dropout Risk Storytelling Dashboard from student_dropout_risk_2026.csv.

Uses only Python 3 standard library modules.
"""

from __future__ import annotations

import base64
import collections
import csv
import json
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "student_dropout_risk_2026.csv"
OUT_PATH = ROOT / "dashboard" / "data.js"

INCOME_LABELS = ["Low", "Middle", "High"]
INCOME_MAP = {label: i for i, label in enumerate(INCOME_LABELS)}

STUDY_MODE_LABELS = ["Full-time", "Part-time", "Online"]
STUDY_MODE_MAP = {label: i for i, label in enumerate(STUDY_MODE_LABELS)}

COURSE_TYPE_LABELS = [
    "STEM",
    "Business",
    "Arts & Humanities",
    "Health Sciences",
    "Law & Social Sciences",
]
COURSE_TYPE_MAP = {label: i for i, label in enumerate(COURSE_TYPE_LABELS)}

GENDER_LABELS = ["Female", "Male", "Other"]
GENDER_MAP = {label: i for i, label in enumerate(GENDER_LABELS)}

SIMULATOR_FEATURES = [
    "gpa_semester_1",
    "units_failed",
    "attendance_rate",
    "missed_deadlines",
    "income_num",
    "weekly_work_hours",
    "tuition_up_to_date",
    "stress_level",
]


def clamp_u8(val: float) -> int:
    iv = int(round(val))
    if iv < 0:
        return 0
    if iv > 255:
        return 255
    return iv


def pearson_r(xs: list[float], ys: list[int]) -> float:
    n = len(xs)
    if n == 0:
        return 0.0
    mx = sum(xs) / n
    my = sum(ys) / n
    sxx = 0.0
    syy = 0.0
    sxy = 0.0
    for x, y in zip(xs, ys):
        dx = x - mx
        dy = y - my
        sxx += dx * dx
        syy += dy * dy
        sxy += dx * dy
    denom = math.sqrt(sxx * syy)
    return sxy / denom if denom > 0.0 else 0.0


def rank_array(vals: list[float]) -> list[float]:
    n = len(vals)
    indexed = sorted(enumerate(vals), key=lambda p: p[1])
    ranks = [0.0] * n
    i = 0
    while i < n:
        j = i + 1
        while j < n and indexed[j][1] == indexed[i][1]:
            j += 1
        avg_rank = 0.5 * (i + j - 1) + 1.0
        for k in range(i, j):
            ranks[indexed[k][0]] = avg_rank
        i = j
    return ranks


def spearman_r(xs: list[float], ys: list[int]) -> float:
    rx = rank_array(xs)
    ry = rank_array([float(y) for y in ys])
    return pearson_r(rx, ry)  # type: ignore[arg-type]


def cramers_v_and_spread(cats: list[str], ys: list[int]) -> tuple[float, float, dict]:
    n = len(ys)
    counts: dict[str, list[int]] = collections.defaultdict(lambda: [0, 0])
    total_pos = 0
    for c, y in zip(cats, ys):
        counts[c][0] += 1
        counts[c][1] += y
        total_pos += y
    total_neg = n - total_pos
    chi2 = 0.0
    rates = {}
    for c, (tot, pos) in counts.items():
        neg = tot - pos
        exp_pos = tot * (total_pos / n)
        exp_neg = tot * (total_neg / n)
        if exp_pos > 0:
            chi2 += (pos - exp_pos) ** 2 / exp_pos
        if exp_neg > 0:
            chi2 += (neg - exp_neg) ** 2 / exp_neg
        rates[c] = {"n": tot, "dropouts": pos, "rate": round(pos / tot, 6)}
    r_k = len(counts)
    v = math.sqrt(chi2 / (n * max(1, min(r_k - 1, 1)))) if n > 0 else 0.0
    rate_vals = [d["rate"] for d in rates.values()]
    spread = max(rate_vals) - min(rate_vals)
    return v, spread, rates


def solve_linear_system(a: list[list[float]], b: list[float]) -> list[float]:
    """Gaussian elimination with partial pivoting for small p x p matrix."""
    p = len(b)
    mat = [row[:] + [b[i]] for i, row in enumerate(a)]
    for col in range(p):
        piv = max(range(col, p), key=lambda r: abs(mat[r][col]))
        mat[col], mat[piv] = mat[piv], mat[col]
        diag = mat[col][col]
        if abs(diag) < 1e-12:
            diag = 1e-12
        for j in range(col, p + 1):
            mat[col][j] /= diag
        for r in range(p):
            if r != col and mat[r][col] != 0.0:
                factor = mat[r][col]
                for j in range(col, p + 1):
                    mat[r][j] -= factor * mat[col][j]
    return [mat[i][p] for i in range(p)]


def sigmoid(z: float) -> float:
    if z >= 0:
        ez = math.exp(-z)
        return 1.0 / (1.0 + ez)
    ez = math.exp(z)
    return ez / (1.0 + ez)


def fit_logistic_irls(
    x_rows: list[list[float]], y: list[int], ridge: float = 1e-4, max_iter: int = 25
) -> tuple[list[float], list[float], list[float], float]:
    """Fit L2-regularized logistic regression on standardized features via IRLS."""
    n = len(x_rows)
    d = len(x_rows[0])
    means = [sum(row[j] for row in x_rows) / n for j in range(d)]
    stds = []
    for j in range(d):
        m = means[j]
        var = sum((row[j] - m) ** 2 for row in x_rows) / n
        stds.append(math.sqrt(var) if var > 0 else 1.0)

    z_rows = [[1.0] + [(row[j] - means[j]) / stds[j] for j in range(d)] for row in x_rows]
    p = d + 1
    w = [0.0] * p
    p_base = sum(y) / n
    w[0] = math.log(p_base / max(1e-9, 1.0 - p_base))

    max_step = 1.0
    for _ in range(max_iter):
        grad = [0.0] * p
        hess = [[0.0] * p for _ in range(p)]
        for row, yi in zip(z_rows, y):
            z = sum(wj * xj for wj, xj in zip(w, row))
            pi = sigmoid(z)
            err = pi - yi
            wt = max(pi * (1.0 - pi), 1e-8)
            for j in range(p):
                xj = row[j]
                grad[j] += err * xj
                w_xj = wt * xj
                hj = hess[j]
                for k in range(j, p):
                    hj[k] += w_xj * row[k]
        for j in range(p):
            for k in range(j):
                hess[j][k] = hess[k][j]
            if j > 0:
                grad[j] += ridge * w[j]
                hess[j][j] += ridge
        delta = solve_linear_system(hess, [-g for g in grad])
        max_step = max(abs(dv) for dv in delta)
        for j in range(p):
            w[j] += delta[j]
        if max_step < 1e-7:
            break

    return w, means, stds, max_step


def compute_roc_auc(probs: list[float], labels: list[int]) -> float:
    """Exact ROC-AUC via rank averaging (handles ties accurately)."""
    n_pos = sum(labels)
    n_neg = len(labels) - n_pos
    if n_pos == 0 or n_neg == 0:
        return 0.5
    ranks = rank_array(probs)
    pos_rank_sum = sum(r for r, y in zip(ranks, labels) if y == 1)
    return (pos_rank_sum - n_pos * (n_pos + 1) / 2.0) / (n_pos * n_neg)


def b64_u8(arr: bytearray) -> str:
    return base64.b64encode(bytes(arr)).decode("ascii")


def main() -> None:
    if not CSV_PATH.exists():
        raise FileNotFoundError(f"Missing CSV file: {CSV_PATH}")

    with CSV_PATH.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        rows = list(reader)

    n = len(rows)
    if n == 0:
        raise ValueError("CSV is empty")

    # Build nationality ordering with USA first, then by descending frequency
    nat_counts = collections.Counter(r["nationality"] for r in rows)
    nat_labels = ["USA"] + [
        k for k, _ in nat_counts.most_common() if k != "USA"
    ]
    nat_map = {name: idx for idx, name in enumerate(nat_labels)}

    # Allocate Uint8 columnar arrays for all 100,000 rows
    col_names = [
        "dropout",
        "income",
        "study_mode",
        "course_type",
        "is_usa",
        "tuition",
        "part_time_job",
        "gpa1",
        "gpa2",
        "units_failed",
        "units_passed",
        "units_enrolled",
        "attendance",
        "missed_deadlines",
        "assignments",
        "library",
        "lms",
        "work_hours",
        "stress",
        "mh_support",
        "admission",
        "prev_grade",
        "first_gen",
        "satisfaction",
        "extracurricular",
        "sleep",
        "disability",
        "scholarship",
        "semester",
        "age",
        "commute",
        "gender",
        "nationality",
        "intl",
    ]
    cols = {name: bytearray(n) for name in col_names}

    y_all: list[int] = [0] * n
    sim_x: list[list[float]] = []

    numeric_raw: dict[str, list[float]] = collections.defaultdict(list)
    cat_raw: dict[str, list[str]] = collections.defaultdict(list)

    for i, r in enumerate(rows):
        y = int(r["dropout"])
        y_all[i] = y
        cols["dropout"][i] = y

        inc = INCOME_MAP[r["family_income_level"]]
        sm = STUDY_MODE_MAP[r["study_mode"]]
        ct = COURSE_TYPE_MAP[r["course_type"]]
        is_usa = 1 if r["nationality"] == "USA" else 0
        tuit = int(r["tuition_up_to_date"])
        ptj = int(r["part_time_job"])

        gpa1 = float(r["gpa_semester_1"])
        gpa2 = float(r["gpa_semester_2"])
        uf = int(r["units_failed"])
        up = int(r["units_passed"])
        ue = int(r["units_enrolled"])
        att = float(r["attendance_rate"])
        md = int(r["missed_deadlines"])
        asgn = float(r["assignments_submitted_rate"])
        lib = int(r["library_visits_per_month"])
        lms = float(r["lms_logins_per_week"])
        wh = float(r["weekly_work_hours"])
        stress = int(r["stress_level"])
        mh = int(r["mental_health_support"])
        adm = float(r["admission_grade"])
        prev = float(r["previous_qualification_grade"])
        fg = int(r["first_generation"])
        sat = int(r["satisfaction_score"])
        ext = int(r["extracurricular_activities"])
        slp = float(r["sleep_hours"])
        dis = int(r["disability_status"])
        sch = int(r["scholarship_holder"])
        sem = int(r["semester"])
        age = int(r["age"])
        com = int(r["commute_time_mins"])
        gen = GENDER_MAP[r["gender"]]
        nat = nat_map[r["nationality"]]
        intl = int(r["international_student"])

        cols["income"][i] = inc
        cols["study_mode"][i] = sm
        cols["course_type"][i] = ct
        cols["is_usa"][i] = is_usa
        cols["tuition"][i] = tuit
        cols["part_time_job"][i] = ptj
        cols["gpa1"][i] = clamp_u8(gpa1 * 50.0)
        cols["gpa2"][i] = clamp_u8(gpa2 * 50.0)
        cols["units_failed"][i] = clamp_u8(uf)
        cols["units_passed"][i] = clamp_u8(up)
        cols["units_enrolled"][i] = clamp_u8(ue)
        cols["attendance"][i] = clamp_u8(att)
        cols["missed_deadlines"][i] = clamp_u8(md)
        cols["assignments"][i] = clamp_u8(asgn)
        cols["library"][i] = clamp_u8(lib)
        cols["lms"][i] = clamp_u8(lms * 5.0)
        cols["work_hours"][i] = clamp_u8(wh)
        cols["stress"][i] = clamp_u8(stress)
        cols["mh_support"][i] = mh
        cols["admission"][i] = clamp_u8(adm)
        cols["prev_grade"][i] = clamp_u8(prev)
        cols["first_gen"][i] = fg
        cols["satisfaction"][i] = clamp_u8(sat)
        cols["extracurricular"][i] = ext
        cols["sleep"][i] = clamp_u8(slp * 10.0)
        cols["disability"][i] = dis
        cols["scholarship"][i] = sch
        cols["semester"][i] = clamp_u8(sem)
        cols["age"][i] = clamp_u8(age)
        cols["commute"][i] = clamp_u8(com)
        cols["gender"][i] = gen
        cols["nationality"][i] = nat
        cols["intl"][i] = intl

        sim_x.append([gpa1, float(uf), att, float(md), float(inc), wh, float(tuit), float(stress)])

        for key, val in (
            ("gpa_semester_1", gpa1),
            ("gpa_semester_2", gpa2),
            ("units_failed", float(uf)),
            ("units_passed", float(up)),
            ("units_enrolled", float(ue)),
            ("attendance_rate", att),
            ("missed_deadlines", float(md)),
            ("assignments_submitted_rate", asgn),
            ("library_visits_per_month", float(lib)),
            ("lms_logins_per_week", lms),
            ("weekly_work_hours", wh),
            ("part_time_job", float(ptj)),
            ("tuition_up_to_date", float(tuit)),
            ("stress_level", float(stress)),
            ("admission_grade", adm),
            ("first_generation", float(fg)),
            ("satisfaction_score", float(sat)),
            ("extracurricular_activities", float(ext)),
            ("sleep_hours", slp),
            ("disability_status", float(dis)),
            ("previous_qualification_grade", prev),
            ("semester", float(sem)),
            ("mental_health_support", float(mh)),
            ("scholarship_holder", float(sch)),
            ("commute_time_mins", float(com)),
            ("age", float(age)),
            ("international_student", float(intl)),
            ("family_income_ordinal", float(inc)),
        ):
            numeric_raw[key].append(val)

        for key in ("family_income_level", "study_mode", "course_type", "gender", "nationality"):
            cat_raw[key].append(r[key])

    # Compute exact full-precision correlation statistics
    usa_indices = [i for i in range(n) if cols["is_usa"][i] == 1]
    y_usa = [y_all[i] for i in usa_indices]

    numeric_stats = {}
    for key, xs in numeric_raw.items():
        r_all = pearson_r(xs, y_all)
        xs_usa = [xs[i] for i in usa_indices]
        r_usa = pearson_r(xs_usa, y_usa)
        rho_all = spearman_r(xs, y_all)
        numeric_stats[key] = {
            "pearson_r": round(r_all, 6),
            "spearman_rho": round(rho_all, 6),
            "usa_pearson_r": round(r_usa, 6),
        }

    categorical_stats = {}
    for key, cats in cat_raw.items():
        v, spread, rates = cramers_v_and_spread(cats, y_all)
        categorical_stats[key] = {
            "cramers_v": round(v, 6),
            "spread": round(spread, 6),
            "groups": rates,
        }

    # Fit 8-feature Logistic Regression on 80/20 split to measure held-out AUC/accuracy,
    # then fit on full dataset for simulator weights
    idx = list(range(n))
    rng = random.Random(42)
    rng.shuffle(idx)
    split = int(0.8 * n)
    train_idx = idx[:split]
    test_idx = idx[split:]

    w_tr, m_tr, s_tr, _ = fit_logistic_irls(
        [sim_x[i] for i in train_idx], [y_all[i] for i in train_idx]
    )
    test_probs = []
    test_labels = []
    correct = 0
    for i in test_idx:
        row = sim_x[i]
        z = w_tr[0] + sum(
            w_tr[j + 1] * (row[j] - m_tr[j]) / s_tr[j] for j in range(len(row))
        )
        p = sigmoid(z)
        test_probs.append(p)
        yi = y_all[i]
        test_labels.append(yi)
        if (1 if p >= 0.5 else 0) == yi:
            correct += 1

    heldout_auc = compute_roc_auc(test_probs, test_labels)
    heldout_acc = correct / len(test_idx)

    w_full, m_full, s_full, max_step = fit_logistic_irls(sim_x, y_all)
    raw_weights = [w_full[j + 1] / s_full[j] for j in range(len(SIMULATOR_FEATURES))]
    raw_intercept = w_full[0] - sum(
        raw_weights[j] * m_full[j] for j in range(len(SIMULATOR_FEATURES))
    )

    payload = {
        "meta": {
            "n": n,
            "dropouts": sum(y_all),
            "dropout_rate": round(sum(y_all) / n, 6),
            "usa_n": len(usa_indices),
            "usa_dropouts": sum(y_usa),
            "usa_dropout_rate": round(sum(y_usa) / len(usa_indices), 6),
            "income_labels": INCOME_LABELS,
            "study_mode_labels": STUDY_MODE_LABELS,
            "course_type_labels": COURSE_TYPE_LABELS,
            "gender_labels": GENDER_LABELS,
            "nationality_labels": nat_labels,
            "scales": {
                "gpa1": 50,
                "gpa2": 50,
                "lms": 5,
                "sleep": 10,
            },
        },
        "exact_stats": {
            "numeric": numeric_stats,
            "categorical": categorical_stats,
        },
        "simulator": {
            "features": SIMULATOR_FEATURES,
            "intercept_std": round(w_full[0], 8),
            "weights_std": [round(v, 8) for v in w_full[1:]],
            "means": [round(v, 6) for v in m_full],
            "stds": [round(v, 6) for v in s_full],
            "raw_intercept": round(raw_intercept, 8),
            "raw_weights": [round(v, 8) for v in raw_weights],
            "heldout_roc_auc": round(heldout_auc, 4),
            "heldout_accuracy": round(heldout_acc, 4),
            "convergence_step": round(max_step, 10),
        },
        "columns": {name: b64_u8(arr) for name, arr in cols.items()},
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    js_text = "window.DROPOUT_DATA = " + json.dumps(payload, separators=(",", ":")) + ";\n"
    OUT_PATH.write_text(js_text, encoding="utf-8")

    size_mb = OUT_PATH.stat().st_size / (1024 * 1024)
    print(f"Wrote {OUT_PATH} ({size_mb:.2f} MB), {len(cols)} columns x {n} rows")
    print(
        f"Simulator held-out ROC-AUC = {heldout_auc:.4f}, "
        f"Accuracy = {heldout_acc:.4f}, max_step = {max_step:.2e}"
    )
    print(
        "Top 5 Pearson r:",
        sorted(
            ((abs(v["pearson_r"]), k, v["pearson_r"]) for k, v in numeric_stats.items()),
            reverse=True,
        )[:5],
    )


if __name__ == "__main__":
    main()
