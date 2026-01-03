import argparse
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split


def load_dataset(csv_path: Path):
    df = pd.read_csv(csv_path)
    text_col = 'Email Text' if 'Email Text' in df.columns else None
    label_col = 'Email Type' if 'Email Type' in df.columns else None
    if not text_col or not label_col:
        raise ValueError('CSV must include columns: Email Text, Email Type')

    df = df[[text_col, label_col]].dropna()
    df = df.drop_duplicates(subset=[text_col])

    label_map = {'Phishing Email': 1, 'Safe Email': 0}
    df = df[df[label_col].isin(label_map.keys())]

    X = df[text_col].astype(str)
    y = df[label_col].map(label_map)
    return X, y, label_map


def train_model(X, y, max_features: int):
    vectorizer = TfidfVectorizer(
        lowercase=True,
        stop_words='english',
        ngram_range=(1, 2),
        max_features=max_features,
        min_df=2
    )
    clf = LogisticRegression(max_iter=200, n_jobs=-1, class_weight='balanced')

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    pipeline = (
        vectorizer,
        clf
    )

    X_train_vec = vectorizer.fit_transform(X_train)
    clf.fit(X_train_vec, y_train)

    X_test_vec = vectorizer.transform(X_test)
    preds = clf.predict(X_test_vec)

    acc = accuracy_score(y_test, preds)
    report = classification_report(y_test, preds, target_names=['Safe Email', 'Phishing Email'])

    return {
        'vectorizer': vectorizer,
        'classifier': clf,
        'accuracy': acc,
        'report': report
    }


def save_artifacts(model_bundle, label_map, output_path: Path):
    payload = {
        'vectorizer': model_bundle['vectorizer'],
        'classifier': model_bundle['classifier'],
        'label_map': label_map
    }
    joblib.dump(payload, output_path)


def main():
    parser = argparse.ArgumentParser(description='Train phishing classifier from email dataset')
    parser.add_argument('--input', type=Path, default=Path('data/train.csv'), help='Path to CSV dataset')
    parser.add_argument('--output', type=Path, default=Path('data/phishlens_model.joblib'), help='Path to save trained model')
    parser.add_argument('--max-features', type=int, default=50000, help='Max vocabulary size for TF-IDF')
    args = parser.parse_args()

    X, y, label_map = load_dataset(args.input)
    model_bundle = train_model(X, y, args.max_features)

    args.output.parent.mkdir(parents=True, exist_ok=True)
    save_artifacts(model_bundle, label_map, args.output)

    print(f'Model saved to {args.output}')
    print(f'Validation accuracy: {model_bundle["accuracy"]:.4f}')
    print('Classification report:\n', model_bundle['report'])


if __name__ == '__main__':
    main()
