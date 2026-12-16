export function UserGuide() {
  return (
    <article className="notebook-guide">
      <h3>Using Notebook</h3>
      <p>Organize notebooks in modules, write in Markdown, and keep your work saved in this browser.</p>

      <details open>
        <summary>Modules, notebooks, and search</summary>
        <p>
          On Modules, choose <strong>New Module</strong>. Open a module and choose <strong>New Notebook</strong>.
          Use a module’s action menu to rename, archive, or delete it. The Archived filter lets you find and unarchive it.
        </p>
        <p>
          A notebook’s action menu on the module page lets you rename, move, pin, or delete it.
          Use search and sort on the module and notebook lists. In an open notebook, use the sidebar to find notebooks by title or content.
          The breadcrumb links back to the module.
        </p>
      </details>

      <details>
        <summary>Markdown, preview, and autosave</summary>
        <p>
          Edit the title above the writing area. Type Markdown directly, or select text and use the toolbar
          for emphasis, headings, lists, quotes, code, links, and horizontal rules.
          Scroll the toolbar to reach all formatting controls on a narrow screen.
        </p>
        <div className="notebook-guide-example" aria-label="Example of Markdown and its preview">
          <div><span>Markdown</span><pre>{'# Meeting notes\n- **Next steps**'}</pre></div>
          <div><span>Preview</span><strong>Meeting notes</strong><ul><li>Next steps</li></ul></div>
        </div>
        <p>
          Live Preview updates as you write. On smaller screens, switch between <strong>Write</strong> and <strong>Preview</strong>.
          The expand control opens a full-screen pane. Press <kbd>Esc</kbd> to leave full screen.
          The header shows whether edits are saving, saved, or failed.
        </p>
        <p><kbd>Ctrl</kbd> or <kbd>⌘</kbd> + <kbd>B</kbd> bolds text. Use <kbd>I</kbd> for italics while the editor has focus.</p>
      </details>

      <details>
        <summary>Images and drawings</summary>
        <p>
          In Write, choose <strong>Attach Image</strong> and pick a file. Notebook appends an image reference such as
          <code> ![diagram]</code>. Move that line to reposition the image or remove the line to hide it in the note.
        </p>
        <p>
          Open <strong>Draw / Canvas</strong> to sketch with the pen, eraser, shapes, lines, arrows, or text.
          Use Select to move or resize elements and the styling panel to change stroke, fill, or opacity.
          Use the zoom controls or <strong>Fit</strong> to frame your work, then insert the drawing into the notebook as an image.
        </p>
        <p>
          In the drawing studio, use <kbd>V</kbd> to select, <kbd>P</kbd> for pen, <kbd>E</kbd> to erase, and <kbd>T</kbd> for text.
          Hold <kbd>Space</kbd> and drag to pan. Use <kbd>Ctrl</kbd> or <kbd>⌘</kbd> with <kbd>Z</kbd> to undo,
          <kbd>Shift</kbd> + <kbd>Z</kbd> or <kbd>Y</kbd> to redo, and <kbd>D</kbd> to duplicate.
        </p>
      </details>

      <details>
        <summary>Import and export</summary>
        <p>
          Open <strong>File</strong> in the editor header and choose <strong>Import Markdown (.md)</strong>.
          A Markdown or text file opens as a new notebook in the current module. The sidebar import button does the same.
        </p>
        <p>
          Choose <strong>Export as PDF</strong> for a formatted document with images, or
          <strong> Export as Markdown</strong> to download an editable copy.
        </p>
      </details>

      <details>
        <summary>Appearance and device sync</summary>
        <p>
          In <strong>Appearance</strong>, select a preset and its Light or Dark mode.
          Use the custom theme builder to change colors, save a theme, or exchange theme files as JSON.
          You can also change or reset the interface, reading, and code fonts.
        </p>
        <p>
          Under <strong>Sync</strong>, pair two devices by generating a code on one and entering it on the other.
          Manage paired devices and automatic sync there. Keep Notebook open on both paired devices to sync changes.
          Deletion activity shows recently synchronized deletions.
        </p>
      </details>
    </article>
  );
}
