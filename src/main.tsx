import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import raw from './data/experiments.json';
import { parseDataset } from './domain/dataset';
import { buildModel, type Model } from './domain/model';
import './styles/global.css';

function load(): Model | Error {
  try {
    return buildModel(parseDataset(raw));
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
}

const model = load();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {model instanceof Error ? (
      <main style={{ maxWidth: '60ch', margin: '15vh auto', padding: '0 24px' }}>
        <h1>The dataset could not be read</h1>
        <p>{model.message}</p>
      </main>
    ) : (
      <App model={model} />
    )}
  </StrictMode>,
);
