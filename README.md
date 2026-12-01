# data2210groupassignment
Study of college student dropout rate (`student_dropout_risk_2026.csv`, 100,000 rows).

## Interactive Storytelling Dashboard
Open [`dashboard/index.html`](dashboard/index.html) directly in any modern browser (Chrome, Edge, Firefox) — works 100% offline with live filtering across all 100,000 students, bilingual `中文 / EN` toggle, risk cliff curves, 2D heatmaps, and an interactive dropout risk simulator.

### Regenerate Dashboard Data
Requires Python 3 (standard library only, no extra packages):
```powershell
python scripts/build_dashboard_data.py
```

