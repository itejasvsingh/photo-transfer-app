(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))e(s);new MutationObserver(s=>{for(const n of s)if(n.type==="childList")for(const o of n.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&e(o)}).observe(document,{childList:!0,subtree:!0});function i(s){const n={};return s.integrity&&(n.integrity=s.integrity),s.referrerPolicy&&(n.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?n.credentials="include":s.crossOrigin==="anonymous"?n.credentials="omit":n.credentials="same-origin",n}function e(s){if(s.ep)return;s.ep=!0;const n=i(s);fetch(s.href,n)}})();class g{appContainer;selectedFiles=[];driveHandle=null;isTransferring=!1;abortController=null;db=null;constructor(){this.appContainer=document.getElementById("app"),this.initDB(),this.render(),this.checkFileSystemAccess()}async initDB(){return new Promise((t,i)=>{const e=indexedDB.open("PhotoTransferDB",1);e.onerror=()=>i(e.error),e.onsuccess=()=>{this.db=e.result,this.restoreDriveHandle(),this.loadSelectedFiles().then(()=>t())},e.onupgradeneeded=s=>{const n=s.target.result;n.objectStoreNames.contains("transfers")||n.createObjectStore("transfers",{keyPath:"id"}),n.objectStoreNames.contains("settings")||n.createObjectStore("settings",{keyPath:"key"})}})}async checkFileSystemAccess(){"showDirectoryPicker"in window||this.showNotification("File System Access API not supported. Use Chrome/Edge or Safari 15.2+","warning")}render(){this.appContainer.innerHTML=this.getHTML(),this.bindEvents(),this.checkInstallPrompt()}getHTML(){return`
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
            <p class="subtitle">iPhone → External Drive</p>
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
    `}getStepPhotosHTML(){return`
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
            ${this.selectedFiles.length>0?"Add More":"Select Photos & Videos"}
          </button>
          <button class="btn btn-secondary" id="btn-clear-photos" ${this.selectedFiles.length===0?"disabled":""}>
            Clear All
          </button>
        </div>
      </section>
    `}getStepDriveHTML(){return`
      <section class="step-card" id="step-drive">
        <div class="step-header">
          <span class="step-number">2</span>
          <h2>Connect External Drive</h2>
          <span class="step-badge ${this.driveHandle?"connected":""}" id="drive-status">
            ${this.driveHandle?`Connected: ${this.driveHandle.name}`:"Not connected"}
          </span>
        </div>
        <div class="step-content">
          <div class="drive-connection" id="drive-connection">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="2" y="4" width="20" height="16" rx="2"/>
              <path d="M6 4v4M18 4v4M6 20h12M4 8h16"/>
            </svg>
            <p>${this.driveHandle?`Connected to <strong>${this.driveHandle.name}</strong>`:"Connect your external drive (USB-C, Lightning, or wireless)"}</p>
            ${this.driveHandle?`
              <div class="drive-info">
                <span class="drive-name">${this.driveHandle.name}</span>
                ${this.driveHandle.availableSpace!==void 0?`<span class="drive-space">${this.formatBytes(this.driveHandle.availableSpace)} available</span>`:""}
              </div>
            `:""}
          </div>
        </div>
        <div class="step-actions">
          <button class="btn btn-primary" id="btn-connect-drive" ${"showDirectoryPicker"in window?"":"disabled"}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="4" width="20" height="16" rx="2"/>
              <path d="M6 4v4M18 4v4M6 20h12M4 8h16"/>
            </svg>
            ${this.driveHandle?"Change Drive":"Connect Drive"}
          </button>
          ${this.driveHandle?`
            <button class="btn btn-secondary" id="btn-disconnect-drive">
              Disconnect
            </button>
          `:""}
        </div>
      </section>
    `}getStepTransferHTML(){const t=this.selectedFiles.length>0&&this.driveHandle&&!this.isTransferring,i=this.hasCompletedFiles();let e="";return this.selectedFiles.length===0?e=this.getEmptyStateHTML("Select photos/videos and connect a drive to start"):this.driveHandle?e=`
        <div class="transfer-list" id="transfer-list">
          ${this.renderTransferList()}
        </div>
        <div class="transfer-progress" id="transfer-progress" style="display: ${this.isTransferring?"block":"none"}">
          <div class="progress-bar">
            <div class="progress-fill" id="progress-fill" style="width: 0%"></div>
          </div>
          <div class="progress-info">
            <span id="progress-text">Preparing...</span>
            <span id="progress-speed"></span>
          </div>
        </div>
      `:e=this.getEmptyStateHTML("Connect an external drive to continue"),`
      <section class="step-card transfer-section" id="step-transfer">
        <div class="step-header">
          <span class="step-number">3</span>
          <h2>Transfer</h2>
          <span class="step-badge" id="transfer-status">${this.getTransferStatus()}</span>
        </div>
        <div class="step-content">
          ${e}
        </div>
        <div class="step-actions">
          ${t?`
            <button class="btn btn-primary btn-large" id="btn-start-transfer">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="23 4 23 10 17 10"/>
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
              </svg>
              Start Transfer (${this.selectedFiles.length} files, ${this.formatBytes(this.getTotalSize())})
            </button>
          `:""}
          ${this.isTransferring?`
            <button class="btn btn-danger btn-large" id="btn-cancel-transfer">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
              Cancel Transfer
            </button>
          `:""}
          ${i&&!this.isTransferring?`
            <button class="btn btn-secondary" id="btn-clear-completed">
              Clear Completed
            </button>
          `:""}
        </div>
      </section>
    `}getEmptyStateHTML(t){return`
      <div class="empty-state">
        <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
          <circle cx="8.5" cy="8.5" r="1.5"/>
          <polyline points="21 15 16 10 5 21"/>
        </svg>
        <p>${t}</p>
      </div>
    `}renderSelectedFiles(){if(this.selectedFiles.length===0)return"";const t=this.groupFilesByType(this.selectedFiles);return`
      <div class="selected-groups">
        ${Object.entries(t).map(([i,e])=>`
          <div class="file-group">
            <span class="group-label">${i} (${e.length})</span>
            <div class="file-thumbnails">
              ${e.slice(0,10).map(s=>`
                <div class="file-thumb" data-id="${s.id}">
                  ${s.thumbnail?`<img src="${s.thumbnail}" alt="${s.name}">`:this.getFileIcon(s.type)}
                  <span class="file-name">${s.name}</span>
                  <button class="remove-file" data-id="${s.id}" aria-label="Remove">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
                      <line x1="18" y1="6" x2="6" y2="18"/>
                      <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                  </button>
                </div>
              `).join("")}
              ${e.length>10?`<div class="more-files">+${e.length-10} more</div>`:""}
            </div>
          </div>
        `).join("")}
      </div>
    `}getFileIcon(t){return t.startsWith("video/")?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>'}renderTransferList(){return this.selectedFiles.map(t=>`
      <div class="transfer-item ${t.status}" data-id="${t.id}">
        <div class="transfer-thumb">
          ${t.thumbnail?`<img src="${t.thumbnail}" alt="">`:this.getFileIcon(t.type)}
        </div>
        <div class="transfer-info">
          <span class="transfer-name">${t.name}</span>
          <span class="transfer-size">${this.formatBytes(t.size)}</span>
        </div>
        <div class="transfer-status">
          ${this.getStatusHTML(t)}
        </div>
      </div>
    `).join("")}getStatusHTML(t){switch(t.status){case"pending":return'<span class="status-pending">Waiting</span>';case"transferring":return`
        <div class="item-progress">
          <div class="item-progress-bar"><div class="item-progress-fill" style="width: ${t.progress}%"></div></div>
          <span>${t.progress}%</span>
        </div>
      `;case"completed":return'<span class="status-completed"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Done</span>';case"error":return`<span class="status-error" title="${t.error}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg> Error</span><button class="retry-btn" data-id="${t.id}">Retry</button>`;default:return""}}groupFilesByType(t){const i={};for(const e of t){const s=e.type.startsWith("video/")?"Videos":"Photos";i[s]||(i[s]=[]),i[s].push(e)}return i}getTransferStatus(){if(this.selectedFiles.length===0)return"No files";if(!this.driveHandle)return"No drive";const t=this.selectedFiles.filter(s=>s.status==="completed").length,i=this.selectedFiles.filter(s=>s.status==="error").length,e=this.selectedFiles.filter(s=>s.status==="pending").length;return this.isTransferring?`Transferring... (${t}/${this.selectedFiles.length})`:t===this.selectedFiles.length?"All done!":i>0?`${i} error(s)`:`${e} pending`}hasCompletedFiles(){return this.selectedFiles.some(t=>t.status==="completed")}getTotalSize(){return this.selectedFiles.reduce((t,i)=>t+i.size,0)}formatBytes(t){if(t===0)return"0 B";const i=1024,e=["B","KB","MB","GB","TB"],s=Math.floor(Math.log(t)/Math.log(i));return parseFloat((t/Math.pow(i,s)).toFixed(2))+" "+e[s]}bindEvents(){const t=document.getElementById("file-input"),i=document.getElementById("drop-zone"),e=document.getElementById("btn-select-photos"),s=document.getElementById("btn-clear-photos"),n=document.getElementById("btn-connect-drive"),o=document.getElementById("btn-disconnect-drive"),r=document.getElementById("btn-start-transfer"),a=document.getElementById("btn-cancel-transfer"),c=document.getElementById("btn-clear-completed"),h=document.getElementById("btn-install"),f=document.getElementById("btn-install-dismiss");e?.addEventListener("click",()=>t?.click()),s?.addEventListener("click",()=>this.clearPhotos()),n?.addEventListener("click",()=>this.connectDrive()),o?.addEventListener("click",()=>this.disconnectDrive()),r?.addEventListener("click",()=>this.startTransfer()),a?.addEventListener("click",()=>this.cancelTransfer()),c?.addEventListener("click",()=>this.clearCompleted()),h?.addEventListener("click",()=>this.installPWA()),f?.addEventListener("click",()=>this.dismissInstallBanner()),t?.addEventListener("change",l=>{const d=l.target.files;d&&this.handleFiles(Array.from(d)),l.target.value=""}),i?.addEventListener("dragover",l=>{l.preventDefault(),i.classList.add("dragover")}),i?.addEventListener("dragleave",()=>i.classList.remove("dragover")),i?.addEventListener("drop",l=>{l.preventDefault(),i.classList.remove("dragover");const d=Array.from(l.dataTransfer?.files||[]);this.handleFiles(d)}),i?.addEventListener("click",()=>t?.click()),this.appContainer.addEventListener("click",l=>{const d=l.target,u=d.closest(".remove-file"),v=d.closest(".retry-btn");if(u){const p=u.getAttribute("data-id");p&&this.removeFile(p)}if(v){const p=v.getAttribute("data-id");p&&this.retryFile(p)}})}async handleFiles(t){const i=t.filter(e=>e.type.startsWith("image/")||e.type.startsWith("video/"));if(i.length===0){this.showNotification("Please select photos or videos only","warning");return}for(const e of i){if(this.selectedFiles.some(n=>n.name===e.name&&n.size===e.size&&n.type===e.type))continue;const s={file:e,id:crypto.randomUUID(),name:e.name,size:e.size,type:e.type,status:"pending",progress:0};e.type.startsWith("image/")?s.thumbnail=await this.createThumbnail(e):e.type.startsWith("video/")&&(s.thumbnail=await this.createVideoThumbnail(e)),this.selectedFiles.push(s)}this.saveSelectedFiles(),this.render()}createThumbnail(t){return new Promise(i=>{const e=new Image,s=URL.createObjectURL(t);e.onload=()=>{const n=document.createElement("canvas"),o=100;n.width=o,n.height=o;const r=n.getContext("2d"),a=Math.max(o/e.width,o/e.height),c=(o-e.width*a)/2,h=(o-e.height*a)/2;r.drawImage(e,c,h,e.width*a,e.height*a),URL.revokeObjectURL(s),i(n.toDataURL("image/jpeg",.8))},e.onerror=()=>{URL.revokeObjectURL(s),i("")},e.src=s})}createVideoThumbnail(t){return new Promise(i=>{const e=document.createElement("video"),s=URL.createObjectURL(t);e.onloadeddata=()=>{e.currentTime=Math.min(1,e.duration/10)},e.onseeked=()=>{const n=document.createElement("canvas"),o=100;n.width=o,n.height=o;const r=n.getContext("2d"),a=Math.max(o/e.videoWidth,o/e.videoHeight),c=(o-e.videoWidth*a)/2,h=(o-e.videoHeight*a)/2;r.drawImage(e,c,h,e.videoWidth*a,e.videoHeight*a),URL.revokeObjectURL(s),i(n.toDataURL("image/jpeg",.8))},e.onerror=()=>{URL.revokeObjectURL(s),i("")},e.src=s,e.muted=!0,e.preload="metadata"})}removeFile(t){this.selectedFiles=this.selectedFiles.filter(i=>i.id!==t),this.saveSelectedFiles(),this.render()}clearPhotos(){this.selectedFiles=[],this.saveSelectedFiles(),this.render()}async connectDrive(){try{if(!("showDirectoryPicker"in window)){this.showNotification("File System Access API not supported","error");return}const t=await window.showDirectoryPicker({mode:"readwrite",startIn:"downloads"});let i;try{if("storage"in navigator&&"estimate"in navigator.storage){const e=await navigator.storage.estimate();i=e.quota?e.quota-(e.usage||0):void 0}}catch{}this.driveHandle={handle:t,name:t.name,availableSpace:i},this.saveDriveHandle(t),this.showNotification(`Connected to ${t.name}`,"success"),this.render()}catch(t){t.name!=="AbortError"&&this.showNotification("Failed to connect drive: "+t.message,"error")}}disconnectDrive(){this.driveHandle=null,this.clearDriveHandle(),this.showNotification("Drive disconnected","info"),this.render()}async startTransfer(){if(!this.driveHandle||this.selectedFiles.length===0||this.isTransferring)return;this.isTransferring=!0,this.abortController=new AbortController,this.render();const t=this.selectedFiles.filter(r=>r.status==="pending"||r.status==="error");let i=0,e=t.reduce((r,a)=>r+a.size,0),s=0;const n=Date.now();for(const r of t){if(this.abortController?.signal.aborted)break;r.status="transferring",r.progress=0,this.updateTransferItem(r.id);try{await this.writeFileToDrive(r,a=>{r.progress=a,s+=r.size*a/100-(s-i*e/t.length),this.updateProgress(s,e,n),this.updateTransferItem(r.id)}),r.status="completed",r.progress=100,i++,this.showNotification(`Transferred: ${r.name}`,"success")}catch(a){a.name==="AbortError"?r.status="pending":(r.status="error",r.error=a.message,this.showNotification(`Failed: ${r.name} - ${a.message}`,"error"))}this.updateTransferItem(r.id),this.saveSelectedFiles()}this.isTransferring=!1,this.abortController=null,this.render(),this.selectedFiles.filter(r=>r.status==="completed").length===this.selectedFiles.length&&this.showNotification("All files transferred successfully!","success")}async writeFileToDrive(t,i){if(!this.driveHandle)throw new Error("No drive connected");const s=await(await this.driveHandle.handle.getFileHandle(t.name,{create:!0})).createWritable(),n=1024*1024,o=t.file;let r=0;for(;r<o.size;){if(this.abortController?.signal.aborted)throw new DOMException("Aborted","AbortError");const a=o.slice(r,r+n);await s.write(a),r+=a.size,i(Math.round(r/o.size*100))}await s.close()}updateProgress(t,i,e){const s=document.getElementById("progress-fill"),n=document.getElementById("progress-text"),o=document.getElementById("progress-speed"),r=Math.round(t/i*100),a=(Date.now()-e)/1e3,c=a>0?t/a:0;s&&(s.style.width=`${r}%`),n&&(n.textContent=`${r}% - ${this.formatBytes(t)} of ${this.formatBytes(i)}`),o&&(o.textContent=`${this.formatBytes(c)}/s`)}updateTransferItem(t){const i=this.appContainer.querySelector(`.transfer-item[data-id="${t}"]`);if(!i)return;const e=this.selectedFiles.find(n=>n.id===t);if(!e)return;i.className=`transfer-item ${e.status}`;const s=i.querySelector(".transfer-status");if(s&&(s.innerHTML=this.getStatusHTML(e)),e.status==="transferring"){const n=i.querySelector(".item-progress-fill"),o=i.querySelector(".item-progress span:last-child");n&&(n.style.width=`${e.progress}%`),o&&(o.textContent=`${e.progress}%`)}}cancelTransfer(){this.abortController?.abort(),this.showNotification("Transfer cancelled","info")}retryFile(t){const i=this.selectedFiles.find(e=>e.id===t);i&&i.status==="error"&&(i.status="pending",i.progress=0,i.error=void 0,this.saveSelectedFiles(),this.isTransferring||this.startTransfer(),this.render())}clearCompleted(){this.selectedFiles=this.selectedFiles.filter(t=>t.status!=="completed"),this.saveSelectedFiles(),this.render()}saveSelectedFiles(){if(!this.db)return;const i=this.db.transaction("transfers","readwrite").objectStore("transfers"),e=this.selectedFiles.map(s=>({id:s.id,name:s.name,size:s.size,type:s.type,thumbnail:s.thumbnail,status:s.status,progress:s.progress,error:s.error}));for(const s of e)i.put(s)}async loadSelectedFiles(){if(this.db)return new Promise(t=>{const s=this.db.transaction("transfers","readonly").objectStore("transfers").getAll();s.onsuccess=()=>{this.selectedFiles=s.result.map(n=>({...n,file:null,status:n.status==="completed"?"completed":"pending"})).filter(n=>n.status==="completed"),t()}})}saveDriveHandle(t){if(!this.db)return;this.db.transaction("settings","readwrite").objectStore("settings").put({key:"driveHandle",handle:t})}clearDriveHandle(){if(!this.db)return;this.db.transaction("settings","readwrite").objectStore("settings").delete("driveHandle")}async restoreDriveHandle(){if(this.db)return new Promise(t=>{const s=this.db.transaction("settings","readonly").objectStore("settings").get("driveHandle");s.onsuccess=async()=>{if(s.result?.handle)try{await s.result.handle.queryPermission({mode:"readwrite"})==="granted"&&(this.driveHandle={handle:s.result.handle,name:s.result.handle.name})}catch{}t()}})}showNotification(t,i="info"){const e=document.getElementById("toast-container");if(!e)return;const s=document.createElement("div");s.className=`toast toast-${i}`,s.innerHTML=`
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
        ${i==="success"?'<polyline points="20 6 9 17 4 12"/>':""}
        ${i==="error"?'<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>':""}
        ${i==="warning"?'<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>':""}
        ${i==="info"?'<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>':""}
      </svg>
      <span>${t}</span>
    `,e.appendChild(s),requestAnimationFrame(()=>s.classList.add("show")),setTimeout(()=>{s.classList.remove("show"),setTimeout(()=>s.remove(),300)},4e3)}checkInstallPrompt(){let t=null;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault(),t=e,setTimeout(()=>{const s=document.getElementById("install-banner");s&&!localStorage.getItem("installDismissed")&&(s.style.display="block")},1e4)}),document.getElementById("btn-install")?.addEventListener("click",async()=>{if(t){t.prompt();const{outcome:e}=await t.userChoice;e==="accepted"&&this.showNotification("App installed!","success"),t=null,this.dismissInstallBanner()}})}installPWA(){}dismissInstallBanner(){const t=document.getElementById("install-banner");t&&(t.style.display="none"),localStorage.setItem("installDismissed","true")}}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",()=>{new g}):new g;"serviceWorker"in navigator&&navigator.serviceWorker.register("/sw.js").catch(console.error);
