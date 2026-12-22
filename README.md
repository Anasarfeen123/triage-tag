# Symptom Checker

Point to where it hurts on a body map, say how bad it is, and see which conditions might match.

### [Open the app →](https://symptom-checker-five.vercel.app)

> [!IMPORTANT]
> This is a student project for learning, **not medical advice**. Its suggestions can be wrong. If you're worried about your health, see a doctor; in an emergency in India, call 112.

## What it does

- **Body map:** choose symptoms by clicking the front or back of a body, or from a list.
- **Severity:** rate each symptom from 0 to 4.
- **Two models:** one for sudden (acute) problems and one for long-term (chronic) ones. If you're not sure which you have, say so.
- **Up to five matches**, each with a confidence score.
- **Other languages** through Google Translate.

## Run it

You need Python 3.9 or newer.

```bash
git clone https://github.com/Anasarfeen123/ClanofCode.git
cd ClanofCode
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn api.index:app --reload
```

The API runs at <http://127.0.0.1:8000>, with interactive docs at `/docs`. To run the page and the API together, as on the live site, use the [Vercel CLI](https://vercel.com/docs/cli): `vercel dev`.

## Built with

- **Page:** plain HTML, CSS and JavaScript
- **API:** Python and FastAPI
- **Models:** scikit-learn
- **Hosting:** Vercel

## How it's organised

| Path | What it does |
|---|---|
| `index.html`, `styles/`, `scripts/` | The page, body map and results |
| `api/index.py` | Receives symptoms and returns predictions |
| `api/model/train.py` | Trains both models |
| `api/model/*.joblib` | The trained models |
| `data/` | The training data |
