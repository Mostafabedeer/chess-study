export default function BoardEditorLoading() {
  return (
    <main className="position-editor-page" aria-busy="true">
      <header className="position-editor-header">
        <div className="position-editor-heading">
          <div className="position-editor-eyebrow">Board editor</div>
          <h1>Loading position editor</h1>
          <p>Preparing your board and studies.</p>
        </div>
      </header>
      <div className="position-editor-workspace">
        <div className="position-editor-board-wrap">
          <div className="position-editor-loading-board" />
        </div>
        <div className="position-editor-sidebar">
          <div className="position-editor-loading-panel" />
          <div className="position-editor-loading-panel" />
          <div className="position-editor-loading-panel" />
        </div>
      </div>
    </main>
  );
}