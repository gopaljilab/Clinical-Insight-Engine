# Model guide

The model estimates diabetes risk for educational and research demonstrations with synthetic inputs. Use the [clinical validation](docs/clinical-validation.md) and [prediction metrics](docs/prediction-metrics.md) documents to interpret evaluation results and limitations.

## Training and inference

`analyze.py` validates and preprocesses `diabetes_dataset.csv`, encodes categorical fields, standardizes numeric features, and fits a class-weighted scikit-learn logistic regression model. The saved artifact pairs the model with its scaler and feature order. The [release manifest](diabetes_model.pkl.manifest.json) records the dataset and artifact SHA-256 digests, training configuration, feature order, and library versions. The [CSV reader](services/safe_csv_reader.py) validates input size and headers before parsing chunks, and uses the [text sanitizer](app/utils/text_sanitizer.py) for legacy-encoded text and control characters.

The assessment UI collects eight core inputs. Insulin and skin thickness can also be supplied. When these values are absent, inference uses defaults recorded in the manifest. ML scores are reported from 0 to 100. The model labels scores below 20 low, scores from 20 to below 50 moderate, and scores from 50 upward high. Feature contributions explain the model estimate for the supplied inputs. Treat scores, uncertainty outputs, and hypothetical comparisons as model outputs for experimentation.

The Express app calls a persistent Python daemon. When Redis is configured, assessments can be queued. Production defaults to ML-required mode and reports inference unavailability rather than a score when the model cannot answer. An explicitly configured demo may use a labeled rule-based estimate with its own behavior.

## Local CLI

Create a disposable checkout before training. The commands can overwrite its model, signature, and manifest. Use Python 3.12 and the pinned [requirements](requirements.txt).

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
export ALLOW_DEV_MODEL_SIGNING=1
.venv/bin/python analyze.py train
.venv/bin/python analyze.py predict_file patient.json
```

Use the public development key only for disposable artifacts, with `MODEL_SIGNING_KEY` and `EXPECTED_MODEL_SHA256` unset in that shell. To use a private local signing key, set `MODEL_SIGNING_KEY` to the same value for training and inference. `predict_file` accepts a JSON file or reads JSON from standard input when no filename is passed. It accepts one record or an array. Use `train_and_evaluate` for the exploratory evaluation pipeline and `verify` for a model load check.

## Release verification

The production image ships the reviewed artifact, signature, and manifest. Supply the matching signing key in the backend environment. The configured expected artifact hash makes model loading fail closed on a missing or mismatched release. A new artifact needs a reviewed manifest, signature, accompanying dataset, and Docker hash update. See the [production deployment guide](docs/production-deployment.md#deployment-checks) for the health check.
