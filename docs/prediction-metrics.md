# Prediction metrics

The bundled release's logistic regression was trained on 1,000 generated records with a synthetic binary diabetes label. Its `riskScore` is the fitted positive-class score scaled to 0–100. It has no measured time horizon or calibration against clinical outcomes. Use it for research and educational demonstrations with synthetic inputs.

## Score tiers

| Method | Low | Moderate | High |
| --- | --- | --- | --- |
| Logistic regression (`ml_model`) | Below 20 | 20 to below 50 | 50 and above |
| Heuristic demo (`rule_based`) | Below 30 | 30 to below 60 | 60 and above |

The API records the prediction method and, where available, the model version. When a stored assessment lacks provenance, the UI displays its recorded tier without attributing it to either threshold scheme. The optional insulin and skin thickness inputs use fixed inference defaults when omitted.

## Model factors and intervals

Factors summarize contributions to the model's log-odds for a given input. They describe the fitted model, so use them to understand the score. A change in the input during a what-if simulation measures how the model's output changes. The displayed model interval reflects uncertainty under the fitted model's assumptions.
