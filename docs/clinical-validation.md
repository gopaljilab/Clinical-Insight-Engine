# Clinical validation

The bundled diabetes model was trained on synthetic records for educational and research demonstrations. Internal test metrics and successful model inference establish software behavior. A clinical deployment would require a validated model, independently evaluated before use with patients.

## Future validation protocol

1. Define the intended population, outcome, time horizon, and decision thresholds before evaluation.
2. Measure discrimination and calibration on independent cohorts with observed outcomes. Report uncertainty and performance at each proposed decision threshold.
3. Analyze subgroup performance and the effects of missing inputs. Evaluate the consequences of using the model in the intended care workflow.

The separately labeled rule-based mode is an educational heuristic. Its score tiers and output semantics are documented in [Prediction metrics](prediction-metrics.md).
