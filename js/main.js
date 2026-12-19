'use strict';

/* ============================================================
   APP BOOTSTRAP — depends on: everything else, loaded last
   ============================================================ */

const App = {
  init() {
     window.addEventListener('storage', (e) => {
        if (e.key !== STORAGE_KEY) return;
        TaskStore.init();
        this.refresh();
        AlertSystem.checkAll();
     });

     document.addEventListener('visibilitychange', () => {   // also fixes stale "Due today" after midnight
        if (!document.hidden) { this.refresh(); AlertSystem.checkAll(); }
     });
     
    TaskStore.init();
    AlertSystem.init();

    Dashboard.init(id => ModalHandler.open(id));
    Sidebar.init(view => { Dashboard.setView(view); this.refresh(); });
    ModalHandler.init(
      id => { ModalHandler.close(); FormHandler.openEdit(id); },
      id => this._deleteTask(id)
    );
    FormHandler.init(() => this.refresh());

    // Mobile pill bar: call the handlers directly, so the sidebar doesn't pop open
    document.getElementById('mobileAlertBtn').addEventListener('click', () => AlertSystem.toggle());
    document.getElementById('mobileAddBtn').addEventListener('click', () => FormHandler.open());

    document.getElementById('prevBtn').addEventListener('click', () => {
      if (Dashboard.view === 'calendar') Dashboard.calPrev();
      else Dashboard.cycleMode(-1);
      this.refresh();
    });
    document.getElementById('nextBtn').addEventListener('click', () => {
      if (Dashboard.view === 'calendar') Dashboard.calNext();
      else Dashboard.cycleMode(1);
      this.refresh();
    });
    document.getElementById('todayBtn').addEventListener('click', (e) => {
      if (Dashboard.view === 'calendar') {
        Dashboard.calToday();
      } else {
        Dashboard.dueTodayOnly = !Dashboard.dueTodayOnly;
        e.target.classList.toggle('active-filter', Dashboard.dueTodayOnly);
      }
      this.refresh();
    });

    document.getElementById('backupBtn').addEventListener('click', () => {
      const blob = BackupManager.exportData();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `momentum-backup-${DateUtils.todayISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      Toast.show('Data backed up successfully', 'success');
    });

    document.getElementById('restoreBtn').addEventListener('click', () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!confirm('Restoring replaces all current tasks with the ones in this file. Continue?')) return;
        try {
          await BackupManager.importData(file);
          Toast.show('Data restored successfully', 'success');
          this.refresh();
          AlertSystem.checkAll();
        } catch (err) {
          Toast.show('Restore failed: ' + err.message, 'error');
        }
      };
      input.click();
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        ModalHandler.close();
        FormHandler.close();
        AlertSystem.close();
      }
    });

    setInterval(() => {
      const anyTasks = MODES.some(m => TaskStore.all(m).length > 0);
      if (anyTasks) BackupManager.createBackup();
    }, 300000);

    const view = Dashboard.getSettings().defaultView;
    Dashboard.setView(view);
    document.querySelectorAll('.side-nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
     
    this.refresh();
    AlertSystem.checkAll();
  },

  refresh() {
    Dashboard.render();
  },

  _deleteTask(id) {
    const task = TaskStore.getById(Dashboard.mode, id);
    if (!task) return;
    const confirmed = window.confirm(
      `Delete "${task.title}"?\n\nThis cannot be undone. Any tasks depending on it will be unblocked.`
    );
    if (!confirmed) return;
    TaskStore.delete(Dashboard.mode, id);
    ModalHandler.close();
    Toast.show(`"${task.title}" deleted.`, 'error');
    this.refresh();
    AlertSystem.checkAll();
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
