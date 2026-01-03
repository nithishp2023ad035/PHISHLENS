import { spawn } from 'child_process';
import path from 'path';

const PYTHON_BIN = process.env.PYTHON_BIN || 'python';
console.log('ML scorer python:', PYTHON_BIN);
const scorerPath = path.resolve(process.cwd(), '../ml_score.py');
const modelPath = path.resolve(process.cwd(), '../data/phishlens_model.joblib');

export function scoreEmail(text) {
  return new Promise((resolve, reject) => {
    const proc = spawn(PYTHON_BIN, [scorerPath, '--model', modelPath], {
      stdio: ['pipe', 'pipe', 'inherit']
    });

    let stdout = '';

    proc.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    proc.on('error', (err) => reject(err));

    proc.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(`Scorer exited with code ${code}`));
      }
      try {
        const parsed = JSON.parse(stdout || '{}');
        if (parsed.error) {
          return reject(new Error(parsed.error));
        }
        resolve(parsed);
      } catch (err) {
        reject(err);
      }
    });

    proc.stdin.write(JSON.stringify({ text }));
    proc.stdin.end();
  });
}
