interface TransferFile {
  file: File;
  id: string;
  name: string;
  size: number;
  type: string;
  thumbnail?: string;
  status: 'pending' | 'transferring' | 'completed' | 'error';
  progress: number;
  error?: string;
}

interface DriveHandle {
  handle: FileSystemDirectoryHandle;
  name: string;
  availableSpace?: number;
}

class PhotoTransferApp {
  private appContainer: HTMLElement;
  private selectedFiles: TransferFile[] = [];
  private driveHandle: DriveHandle | null = null;
  private isTransferring = false;
  private abortController: AbortController | null = null;
  private db: IDBDatabase | null = null;

  constructor() {
    this.appContainer = document.getElementById('app')!;
    this.initDB();
    this.render();
    this.checkFileSystemAccess();
  }

  private async initDB(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('PhotoTransferDB', 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        this.restoreDriveHandle();
        this.loadSelectedFiles().then(() => resolve());
      };
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('transfers')) {
          db.createObjectStore('transfers', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      };
    });
  }

  private async checkFileSystemAccess(): Promise<void> {
    if (!('showDirectoryPicker' in window)) {
      this.showNotification('File System Access API not supported. Use Chrome/Edge or Safari 15.2+', 'warning');
    }
  }

  private render(): void {
    this.appContainer.innerHTML = this.getHTML();
    this.bindEvents();
    this.checkInstallPrompt();
  }

  private getHTML(): string {
    return `
      <div class="app">
        <header class="header">
          <div class="header-content">
            <div class="logo">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
              </svg>
            </div>
            <h1>Photo Transfer</h1>
            <p class="subtitle">iPhone \u2192 External Drive</p>
          </div>
        </header>

        <main class="main">
          ${this.getStepPhotosHTML()}
          ${this.getStepDriveHTML()}
          ${this.getStepTransferHTML()}
        </main>

        <footer class="footer">
          <p>Photos stay on your device until transfer completes. No cloud upload.</p>
        </footer>
      </div>

      <div class="toast-container" id="toast-container"></div>

      <div class="install-banner" id="install-banner" style="display: none;">
        <div class="install-content">
          <span>Install Photo Transfer for offline access</span>
          <div class="install-actions">
            <button class="btn btn-sm btn-secondary" id="btn-install-dismiss">Not Now</button>
            <button class="btn btn-sm btn-primary" id="btn-install">Install</button>
          </div>
        </div>
      </div>
    `;
  }

  private getStepPhotosHTML(): string {
    return `
      <section class="step-card" id="step-photos">
        <div class="step-header">
          <span class="step-number">1</span>
          <h2>Select Photos & Videos</h2>
          <span class="step-badge" id="photos-count">${this.selectedFiles.length} selected</span>
        </div>
        <div class="step-content">
          <div class="drop-zone" id="drop-zone">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            <p>Tap to select photos and videos</p>
            <span class="hint">Supports multiple selection</span>
            <input type="file" id="file-input" accept="image/*,video/*" multiple capture="environment" style="display: none;">
          </div>
          <div class="selected-preview" id="selected-preview">
            ${this.renderSelectedFiles()}
          </div>
        </div>
        <div class="step-actions">
          <button class="btn btn-primary" id="btn-select-photos">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            ${this.selectedFiles.length > 0 ? 'Add More' : 'Select Photos & Videos'}
          </button>
          <button class="btn btn-secondary" id="btn-clear-photos" ${this.selectedFiles.length === 0 ? 'disabled' : ''}>
            Clear All
          </button>
        </div>
      </section>
    `;
  }

  private getStepDriveHTML(): string {
    return `
      <section class="step-card" id="step-drive">
        <div class="step-header">
          <span class="step-number">2</span>
          <h2>Connect External Drive</h2>
          <span class="step-badge ${this.driveHandle ? 'connected' : ''}" id="drive-status">
            ${this.driveHandle ? `Connected: ${this.driveHandle.name}` : 'Not connected'}
          </span>
        </div>
        <div class="step-content">
          <div class="drive-connection" id="drive-connection">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="2" y="4" width="20" height="16" rx="2"/>
              <path d="M6 4v4M18 4v4M6 20h12M4 8h16"/>
            </svg>
            <p>${this.driveHandle ? `Connected to <strong>${this.driveHandle.name}</strong>` : 'Connect your external drive (USB-C, Lightning, or wireless)'}</p>
            ${this.driveHandle ? `
              <div class="drive-info">
                <span class="drive-name">${this.driveHandle.name}</span>
                ${this.driveHandle.availableSpace !== undefined ? `<span class="drive-space">${this.formatBytes(this.driveHandle.availableSpace)} available</span>` : ''}
              </div>
            ` : ''}
          </div>
        </div>
        <div class="step-actions">
          <button class="btn btn-primary" id="btn-connect-drive" ${!('showDirectoryPicker' in window) ? 'disabled' : ''}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="4" width="20" height="16" rx="2"/>
              <path d="M6 4v4M18 4v4M6 20h12M4 8h16"/>
            </svg>
            ${this.driveHandle ? 'Change Drive' : 'Connect Drive'}
          </button>
          ${this.driveHandle ? `
            <button class="btn btn-secondary" id="btn-disconnect-drive">
              Disconnect
            </button>
          ` : ''}
        </div>
      </section>
    `;
  }

  private getStepTransferHTML(): string {
    const canTransfer = this.selectedFiles.length > 0 && this.driveHandle && !this.isTransferring;
    const hasCompleted = this.hasCompletedFiles();

    let content = '';
    if (this.selectedFiles.length === 0) {
      content = this.getEmptyStateHTML('Select photos/videos and connect a drive to start');
    } else if (!this.driveHandle) {
      content = this.getEmptyStateHTML('Connect an external drive to continue');
    } else {
      content = `
        <div class="transfer-list" id="transfer-list">
          ${this.renderTransferList()}
        </div>
        <div class="transfer-progress" id="transfer-progress" style="display: ${this.isTransferring ? 'block' : 'none'}">
          <div class="progress-bar">
            <div class="progress-fill" id="progress-fill" style="width: 0%"></div>
          </div>
          <div class="progress-info">
            <span id="progress-text">Preparing...</span>
            <span id="progress-speed"></span>
          </div>
        </div>
      `;
    }

    return `
      <section class="step-card transfer-section" id="step-transfer">
        <div class="step-header">
          <span class="step-number">3</span>
          <h2>Transfer</h2>
          <span class="step-badge" id="transfer-status">${this.getTransferStatus()}</span>
        </div>
        <div class="step-content">
          ${content}
        </div>
        <div class="step-actions">
          ${canTransfer ? `
            <button class="btn btn-primary btn-large" id="btn-start-transfer">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="23 4 23 10 17 10"/>
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
              </svg>
              Start Transfer (${this.selectedFiles.length} files, ${this.formatBytes(this.getTotalSize())})
            </button>
          ` : ''}
          ${this.isTransferring ? `
            <button class="btn btn-danger btn-large" id="btn-cancel-transfer">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
              Cancel Transfer
            </button>
          ` : ''}
          ${hasCompleted && !this.isTransferring ? `
            <button class="btn btn-secondary" id="btn-clear-completed">
              Clear Completed
            </button>
          ` : ''}
        </div>
      </section>
    `;
  }

  private getEmptyStateHTML(message: string): string {
    return `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
          <circle cx="8.5" cy="8.5" r="1.5"/>
          <polyline points="21 15 16 10 5 21"/>
        </svg>
        <p>${message}</p>
      </div>
    `;
  }

  private renderSelectedFiles(): string {
    if (this.selectedFiles.length === 0) return '';

    const groups = this.groupFilesByType(this.selectedFiles);
    return `
      <div class="selected-groups">
        ${Object.entries(groups).map(([type, files]) => `
          <div class="file-group">
            <span class="group-label">${type} (${files.length})</span>
            <div class="file-thumbnails">
              ${files.slice(0, 10).map(f => `
                <div class="file-thumb" data-id="${f.id}">
                  ${f.thumbnail ? `<img src="${f.thumbnail}" alt="${f.name}">` : this.getFileIcon(f.type)}
                  <span class="file-name">${f.name}</span>
                  <button class="remove-file" data-id="${f.id}" aria-label="Remove">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
                      <line x1="18" y1="6" x2="6" y2="18"/>
                      <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                  </button>
                </div>
              `).join('')}
              ${files.length > 10 ? `<div class="more-files">+${files.length - 10} more</div>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  private getFileIcon(type: string): string {
    if (type.startsWith('video/')) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  }

  private renderTransferList(): string {
    return this.selectedFiles.map(f => `
      <div class="transfer-item ${f.status}" data-id="${f.id}">
        <div class="transfer-thumb">
          ${f.thumbnail ? `<img src="${f.thumbnail}" alt="">` : this.getFileIcon(f.type)}
        </div>
        <div class="transfer-info">
          <span class="transfer-name">${f.name}</span>
          <span class="transfer-size">${this.formatBytes(f.size)}</span>
        </div>
        <div class="transfer-status">
          ${this.getStatusHTML(f)}
        </div>
      </div>
    `).join('');
  }

  private getStatusHTML(file: TransferFile): string {
    switch (file.status) {
      case 'pending': return '<span class="status-pending">Waiting</span>';
      case 'transferring': return `
        <div class="item-progress">
          <div class="item-progress-bar"><div class="item-progress-fill" style="width: ${file.progress}%"></div></div>
          <span>${file.progress}%</span>
        </div>
      `;
      case 'completed': return '<span class="status-completed"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Done</span>';
      case 'error': return `<span class="status-error" title="${file.error}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg> Error</span><button class="retry-btn" data-id="${file.id}">Retry</button>`;
      default: return '';
    }
  }

  private groupFilesByType(files: TransferFile[]): Record<string, TransferFile[]> {
    const groups: Record<string, TransferFile[]> = {};
    for (const file of files) {
      const type = file.type.startsWith('video/') ? 'Videos' : 'Photos';
      if (!groups[type]) groups[type] = [];
      groups[type].push(file);
    }
    return groups;
  }

  private getTransferStatus(): string {
    if (this.selectedFiles.length === 0) return 'No files';
    if (!this.driveHandle) return 'No drive';
    const completed = this.selectedFiles.filter(f => f.status === 'completed').length;
    const errors = this.selectedFiles.filter(f => f.status === 'error').length;
    const pending = this.selectedFiles.filter(f => f.status === 'pending').length;
    if (this.isTransferring) return `Transferring... (${completed}/${this.selectedFiles.length})`;
    if (completed === this.selectedFiles.length) return 'All done!';
    if (errors > 0) return `${errors} error(s)`;
    return `${pending} pending`;
  }

  private hasCompletedFiles(): boolean {
    return this.selectedFiles.some(f => f.status === 'completed');
  }

  private getTotalSize(): number {
    return this.selectedFiles.reduce((sum, f) => sum + f.size, 0);
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  private bindEvents(): void {
    const fileInput = document.getElementById('file-input') as HTMLInputElement;
    const dropZone = document.getElementById('drop-zone');
    const btnSelectPhotos = document.getElementById('btn-select-photos');
    const btnClearPhotos = document.getElementById('btn-clear-photos');
    const btnConnectDrive = document.getElementById('btn-connect-drive');
    const btnDisconnectDrive = document.getElementById('btn-disconnect-drive');
    const btnStartTransfer = document.getElementById('btn-start-transfer');
    const btnCancelTransfer = document.getElementById('btn-cancel-transfer');
    const btnClearCompleted = document.getElementById('btn-clear-completed');
    const btnInstall = document.getElementById('btn-install');
    const btnInstallDismiss = document.getElementById('btn-install-dismiss');

    btnSelectPhotos?.addEventListener('click', () => fileInput?.click());
    btnClearPhotos?.addEventListener('click', () => this.clearPhotos());
    btnConnectDrive?.addEventListener('click', () => this.connectDrive());
    btnDisconnectDrive?.addEventListener('click', () => this.disconnectDrive());
    btnStartTransfer?.addEventListener('click', () => this.startTransfer());
    btnCancelTransfer?.addEventListener('click', () => this.cancelTransfer());
    btnClearCompleted?.addEventListener('click', () => this.clearCompleted());
    btnInstall?.addEventListener('click', () => this.installPWA());
    btnInstallDismiss?.addEventListener('click', () => this.dismissInstallBanner());

    fileInput?.addEventListener('change', (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files) this.handleFiles(Array.from(files));
      (e.target as HTMLInputElement).value = '';
    });

    dropZone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });
    dropZone?.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone?.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      const files = Array.from(e.dataTransfer?.files || []);
      this.handleFiles(files);
    });
    dropZone?.addEventListener('click', () => fileInput?.click());

    this.appContainer.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const removeBtn = target.closest('.remove-file');
      const retryBtn = target.closest('.retry-btn');
      if (removeBtn) {
        const id = removeBtn.getAttribute('data-id');
        if (id) this.removeFile(id);
      }
      if (retryBtn) {
        const id = retryBtn.getAttribute('data-id');
        if (id) this.retryFile(id);
      }
    });
  }

  private async handleFiles(files: File[]): Promise<void> {
    const validFiles = files.filter(f => f.type.startsWith('image/') || f.type.startsWith('video/'));
    if (validFiles.length === 0) {
      this.showNotification('Please select photos or videos only', 'warning');
      return;
    }

    for (const file of validFiles) {
      if (this.selectedFiles.some(f => f.name === file.name && f.size === file.size && f.type === file.type)) {
        continue;
      }

      const transferFile: TransferFile = {
        file,
        id: crypto.randomUUID(),
        name: file.name,
        size: file.size,
        type: file.type,
        status: 'pending',
        progress: 0
      };

      if (file.type.startsWith('image/')) {
        transferFile.thumbnail = await this.createThumbnail(file);
      } else if (file.type.startsWith('video/')) {
        transferFile.thumbnail = await this.createVideoThumbnail(file);
      }

      this.selectedFiles.push(transferFile);
    }

    this.saveSelectedFiles();
    this.render();
  }

  private createThumbnail(file: File): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 100;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d')!;
        const scale = Math.max(size / img.width, size / img.height);
        const x = (size - img.width * scale) / 2;
        const y = (size - img.height * scale) / 2;
        ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve('');
      };
      img.src = url;
    });
  }

  private createVideoThumbnail(file: File): Promise<string> {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      const url = URL.createObjectURL(file);
      video.onloadeddata = () => {
        video.currentTime = Math.min(1, video.duration / 10);
      };
      video.onseeked = () => {
        const canvas = document.createElement('canvas');
        const size = 100;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d')!;
        const scale = Math.max(size / video.videoWidth, size / video.videoHeight);
        const x = (size - video.videoWidth * scale) / 2;
        const y = (size - video.videoHeight * scale) / 2;
        ctx.drawImage(video, x, y, video.videoWidth * scale, video.videoHeight * scale);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      video.onerror = () => {
        URL.revokeObjectURL(url);
        resolve('');
      };
      video.src = url;
      video.muted = true;
      video.preload = 'metadata';
    });
  }

  private removeFile(id: string): void {
    this.selectedFiles = this.selectedFiles.filter(f => f.id !== id);
    this.saveSelectedFiles();
    this.render();
  }

  private clearPhotos(): void {
    this.selectedFiles = [];
    this.saveSelectedFiles();
    this.render();
  }

  private async connectDrive(): Promise<void> {
    try {
      if (!('showDirectoryPicker' in window)) {
        this.showNotification('File System Access API not supported', 'error');
        return;
      }

      const handle = await (window as any).showDirectoryPicker({
        mode: 'readwrite',
        startIn: 'downloads'
      });

      let availableSpace: number | undefined;
      try {
        if ('storage' in navigator && 'estimate' in navigator.storage) {
          const estimate = await navigator.storage.estimate();
          availableSpace = estimate.quota ? estimate.quota - (estimate.usage || 0) : undefined;
        }
      } catch {}

      this.driveHandle = { handle, name: handle.name, availableSpace };
      this.saveDriveHandle(handle);
      this.showNotification(`Connected to ${handle.name}`, 'success');
      this.render();
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        this.showNotification('Failed to connect drive: ' + err.message, 'error');
      }
    }
  }

  private disconnectDrive(): void {
    this.driveHandle = null;
    this.clearDriveHandle();
    this.showNotification('Drive disconnected', 'info');
    this.render();
  }

  private async startTransfer(): Promise<void> {
    if (!this.driveHandle || this.selectedFiles.length === 0 || this.isTransferring) return;

    this.isTransferring = true;
    this.abortController = new AbortController();
    this.render();

    const pendingFiles = this.selectedFiles.filter(f => f.status === 'pending' || f.status === 'error');
    let completedCount = 0;
    let totalBytes = pendingFiles.reduce((sum, f) => sum + f.size, 0);
    let transferredBytes = 0;
    const startTime = Date.now();

    for (const transferFile of pendingFiles) {
      if (this.abortController?.signal.aborted) break;

      transferFile.status = 'transferring';
      transferFile.progress = 0;
      this.updateTransferItem(transferFile.id);

      try {
        await this.writeFileToDrive(transferFile, (progress) => {
          transferFile.progress = progress;
          transferredBytes += (transferFile.size * progress / 100) - (transferredBytes - (completedCount * totalBytes / pendingFiles.length));
          this.updateProgress(transferredBytes, totalBytes, startTime);
          this.updateTransferItem(transferFile.id);
        });

        transferFile.status = 'completed';
        transferFile.progress = 100;
        completedCount++;
        this.showNotification(`Transferred: ${transferFile.name}`, 'success');
      } catch (err: any) {
        if (err.name === 'AbortError') {
          transferFile.status = 'pending';
        } else {
          transferFile.status = 'error';
          transferFile.error = err.message;
          this.showNotification(`Failed: ${transferFile.name} - ${err.message}`, 'error');
        }
      }

      this.updateTransferItem(transferFile.id);
      this.saveSelectedFiles();
    }

    this.isTransferring = false;
    this.abortController = null;
    this.render();

    const finalCompleted = this.selectedFiles.filter(f => f.status === 'completed').length;
    if (finalCompleted === this.selectedFiles.length) {
      this.showNotification('All files transferred successfully!', 'success');
    }
  }

  private async writeFileToDrive(transferFile: TransferFile, onProgress: (progress: number) => void): Promise<void> {
    if (!this.driveHandle) throw new Error('No drive connected');

    const fileHandle = await this.driveHandle.handle.getFileHandle(transferFile.name, { create: true });
    const writable = await fileHandle.createWritable();

    const chunkSize = 1024 * 1024;
    const file = transferFile.file;
    let offset = 0;

    while (offset < file.size) {
      if (this.abortController?.signal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      const chunk = file.slice(offset, offset + chunkSize);
      await writable.write(chunk);
      offset += chunk.size;
      onProgress(Math.round((offset / file.size) * 100));
    }

    await writable.close();
  }

  private updateProgress(transferred: number, total: number, startTime: number): void {
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');
    const progressSpeed = document.getElementById('progress-speed');

    const percent = Math.round((transferred / total) * 100);
    const elapsed = (Date.now() - startTime) / 1000;
    const speed = elapsed > 0 ? transferred / elapsed : 0;

    if (progressFill) progressFill.style.width = `${percent}%`;
    if (progressText) progressText.textContent = `${percent}% - ${this.formatBytes(transferred)} of ${this.formatBytes(total)}`;
    if (progressSpeed) progressSpeed.textContent = `${this.formatBytes(speed)}/s`;
  }

  private updateTransferItem(id: string): void {
    const item = this.appContainer.querySelector(`.transfer-item[data-id="${id}"]`);
    if (!item) return;

    const file = this.selectedFiles.find(f => f.id === id);
    if (!file) return;

    item.className = `transfer-item ${file.status}`;
    const statusEl = item.querySelector('.transfer-status');
    if (statusEl) {
      statusEl.innerHTML = this.getStatusHTML(file);
    }

    if (file.status === 'transferring') {
      const progressFill = item.querySelector('.item-progress-fill');
      const progressText = item.querySelector('.item-progress span:last-child');
      if (progressFill) (progressFill as HTMLElement).style.width = `${file.progress}%`;
      if (progressText) progressText.textContent = `${file.progress}%`;
    }
  }

  private cancelTransfer(): void {
    this.abortController?.abort();
    this.showNotification('Transfer cancelled', 'info');
  }

  private retryFile(id: string): void {
    const file = this.selectedFiles.find(f => f.id === id);
    if (file && file.status === 'error') {
      file.status = 'pending';
      file.progress = 0;
      file.error = undefined;
      this.saveSelectedFiles();
      if (!this.isTransferring) {
        this.startTransfer();
      }
      this.render();
    }
  }

  private clearCompleted(): void {
    this.selectedFiles = this.selectedFiles.filter(f => f.status !== 'completed');
    this.saveSelectedFiles();
    this.render();
  }

  private saveSelectedFiles(): void {
    if (!this.db) return;
    const transaction = this.db.transaction('transfers', 'readwrite');
    const store = transaction.objectStore('transfers');
    const data = this.selectedFiles.map(f => ({
      id: f.id,
      name: f.name,
      size: f.size,
      type: f.type,
      thumbnail: f.thumbnail,
      status: f.status,
      progress: f.progress,
      error: f.error
    }));
    for (const item of data) {
      store.put(item);
    }
  }

  private async loadSelectedFiles(): Promise<void> {
    if (!this.db) return;
    return new Promise((resolve) => {
      const transaction = this.db!.transaction('transfers', 'readonly');
      const store = transaction.objectStore('transfers');
      const request = store.getAll();
      request.onsuccess = () => {
        this.selectedFiles = request.result.map((r: any) => ({
          ...r,
          file: null as any,
          status: r.status === 'completed' ? 'completed' : 'pending'
        })).filter((f: any) => f.status === 'completed');
        resolve();
      };
    });
  }

  private saveDriveHandle(handle: FileSystemDirectoryHandle): void {
    if (!this.db) return;
    const transaction = this.db.transaction('settings', 'readwrite');
    const store = transaction.objectStore('settings');
    store.put({ key: 'driveHandle', handle });
  }

  private clearDriveHandle(): void {
    if (!this.db) return;
    const transaction = this.db.transaction('settings', 'readwrite');
    const store = transaction.objectStore('settings');
    store.delete('driveHandle');
  }

  private async restoreDriveHandle(): Promise<void> {
    if (!this.db) return;
    return new Promise((resolve) => {
      const transaction = this.db!.transaction('settings', 'readonly');
      const store = transaction.objectStore('settings');
      const request = store.get('driveHandle');
      request.onsuccess = async () => {
        if (request.result?.handle) {
          try {
            const permission = await request.result.handle.queryPermission({ mode: 'readwrite' });
            if (permission === 'granted') {
              this.driveHandle = { handle: request.result.handle, name: request.result.handle.name };
            }
          } catch {}
        }
        resolve();
      };
    });
  }

  private showNotification(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info'): void {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
        ${type === 'success' ? '<polyline points="20 6 9 17 4 12"/>' : ''}
        ${type === 'error' ? '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>' : ''}
        ${type === 'warning' ? '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>' : ''}
        ${type === 'info' ? '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>' : ''}
      </svg>
      <span>${message}</span>
    `;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  private checkInstallPrompt(): void {
    let deferredPrompt: any = null;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      setTimeout(() => {
        const banner = document.getElementById('install-banner');
        if (banner && !localStorage.getItem('installDismissed')) banner.style.display = 'block';
      }, 10000);
    });

    const btnInstall = document.getElementById('btn-install');
    btnInstall?.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          this.showNotification('App installed!', 'success');
        }
        deferredPrompt = null;
        this.dismissInstallBanner();
      }
    });
  }

  private installPWA(): void {
  }

  private dismissInstallBanner(): void {
    const banner = document.getElementById('install-banner');
    if (banner) banner.style.display = 'none';
    localStorage.setItem('installDismissed', 'true');
  }
}

export { PhotoTransferApp };

declare global {
  interface Window {
    showDirectoryPicker: (options?: any) => Promise<FileSystemDirectoryHandle>;
  }
}