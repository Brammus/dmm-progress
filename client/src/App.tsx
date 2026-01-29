import { useEffect, useState } from 'react';
import { useChecklist } from './hooks/useChecklist';
import { FileUpload } from './components/FileUpload';
import { ProgressBar } from './components/ProgressBar';
import { Checklist } from './components/Checklist';
import { api } from './services/api';
import './styles/main.css';

function App() {
  // Separate state for main and alt accounts
  const mainChecklist = useChecklist('main');
  const altChecklist = useChecklist('alt');
  const [autoLoadStatus, setAutoLoadStatus] = useState<string | null>(null);
  const [isReloading, setIsReloading] = useState(false);
  const [hideCompleted, setHideCompleted] = useState(false);
  const [showUpload, setShowUpload] = useState(false);

  // Auto-load on mount
  useEffect(() => {
    handleAutoLoad();
  }, []);

  async function handleAutoLoad() {
    try {
      setIsReloading(true);
      const result = await api.autoLoad();

      const messages: string[] = [];
      if (result.main.loaded) {
        messages.push(`Main: ${result.main.merged?.added || 0} added, ${result.main.merged?.preserved || 0} preserved`);
      } else if (result.main.error) {
        messages.push(`Main: ${result.main.error}`);
      }

      if (result.alt.loaded) {
        messages.push(`Alt: ${result.alt.merged?.added || 0} added, ${result.alt.merged?.preserved || 0} preserved`);
      } else if (result.alt.error && !result.alt.error.includes('not found')) {
        messages.push(`Alt: ${result.alt.error}`);
      }

      if (messages.length > 0) {
        setAutoLoadStatus(messages.join(' | '));
      }

      // Reload both checklists
      await mainChecklist.reload();
      await altChecklist.reload();
    } catch (error: any) {
      setAutoLoadStatus(`Error: ${error.message}`);
    } finally {
      setIsReloading(false);
    }
  }

  // Calculate progress for main
  const mainProgress = mainChecklist.state?.items.reduce(
    (acc, item) => {
      const itemTotal = 1 + item.subItems.length;
      const itemCompleted =
        (item.checked ? 1 : 0) +
        item.subItems.filter((sub) => sub.checked).length;

      return {
        total: acc.total + itemTotal,
        completed: acc.completed + itemCompleted
      };
    },
    { total: 0, completed: 0 }
  ) || { total: 0, completed: 0 };

  // Calculate progress for alt
  const altProgress = altChecklist.state?.items.reduce(
    (acc, item) => {
      const itemTotal = 1 + item.subItems.length;
      const itemCompleted =
        (item.checked ? 1 : 0) +
        item.subItems.filter((sub) => sub.checked).length;

      return {
        total: acc.total + itemTotal,
        completed: acc.completed + itemCompleted
      };
    },
    { total: 0, completed: 0 }
  ) || { total: 0, completed: 0 };

  // Handle file import for both types
  async function handleFileImport(file: File) {
    const isAlt = file.name.toLowerCase().includes('alt');

    if (isAlt) {
      await altChecklist.importFile(file);
    } else {
      await mainChecklist.importFile(file);
    }
  }

  const hasAltChecklist = altChecklist.state && altChecklist.state.items.length > 0;

  return (
    <div className="app">
      <header className="header">
        <h1>DMM - Checklist & Notes</h1>
      </header>

      <main className="main">
        <div className="controls">
          <div className="controls-row">
            <button
              onClick={handleAutoLoad}
              disabled={isReloading}
              className="reload-btn"
            >
              {isReloading ? 'Reloading...' : '🔄 Reload from data/main.md & data/alt.md'}
            </button>

            <label className="filter-toggle">
              <input
                type="checkbox"
                checked={hideCompleted}
                onChange={(e) => setHideCompleted(e.target.checked)}
              />
              <span>Hide completed tasks</span>
            </label>
          </div>

          {autoLoadStatus && (
            <div className="auto-load-status">
              {autoLoadStatus}
              <button onClick={() => setAutoLoadStatus(null)} className="close-btn-small">✕</button>
            </div>
          )}
        </div>

        <FileUpload
          onFileSelect={handleFileImport}
          mainUploadStatus={mainChecklist.uploadStatus}
          altUploadStatus={altChecklist.uploadStatus}
          onClearMainStatus={mainChecklist.clearUploadStatus}
          onClearAltStatus={altChecklist.clearUploadStatus}
        />

        {(mainChecklist.error || altChecklist.error) && (
          <div className="error-message">
            Error: {mainChecklist.error || altChecklist.error}
          </div>
        )}

        <div className={`checklists-container ${hasAltChecklist ? 'dual' : 'single'}`}>
          {/* Main Account */}
          <div className="checklist-panel">
            <h2 className="panel-title">Main Account</h2>
            {mainChecklist.loading ? (
              <div className="loading">Loading...</div>
            ) : (
              <>
                {mainChecklist.state && mainChecklist.state.items.length > 0 && (
                  <ProgressBar
                    completed={mainProgress.completed}
                    total={mainProgress.total}
                  />
                )}
                <Checklist
                  items={mainChecklist.state?.items || []}
                  onToggleItem={mainChecklist.toggleItem}
                  onToggleSubItem={mainChecklist.toggleSubItem}
                  hideCompleted={hideCompleted}
                />
              </>
            )}
          </div>

          {/* Alt Account (if loaded) */}
          {hasAltChecklist && (
            <div className="checklist-panel">
              <h2 className="panel-title">Alt Account</h2>
              {altChecklist.loading ? (
                <div className="loading">Loading...</div>
              ) : (
                <>
                  {altChecklist.state && altChecklist.state.items.length > 0 && (
                    <ProgressBar
                      completed={altProgress.completed}
                      total={altProgress.total}
                    />
                  )}
                  <Checklist
                    items={altChecklist.state?.items || []}
                    onToggleItem={altChecklist.toggleItem}
                    onToggleSubItem={altChecklist.toggleSubItem}
                    hideCompleted={hideCompleted}
                  />
                </>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
