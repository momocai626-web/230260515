/* ============================
   script.js - 生命徵象紀錄器
   ============================ */

(function () {
  'use strict';

  // ── 常數 ──
  var STORAGE_KEY = 'vital_signs_records';
  var form = document.getElementById('vitalsForm');
  var recordList = document.getElementById('recordList');
  var searchInput = document.getElementById('searchInput');
  var statsBar = document.getElementById('statsBar');

  // ── 資料層 ──
  var records = loadRecords();

  function loadRecords() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (e) {
      console.error('讀取 localStorage 失敗：', e);
      return [];
    }
  }

  function saveRecords() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch (e) {
      console.error('儲存 localStorage 失敗：', e);
    }
  }

  // ── 工具函式 ──
  function formatTimestamp(ts) {
    var d = new Date(ts);
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' +
      pad(d.getMonth() + 1) + '-' +
      pad(d.getDate()) + ' ' +
      pad(d.getHours()) + ':' +
      pad(d.getMinutes()) + ':' +
      pad(d.getSeconds());
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  // ── 統計列 ──
  function updateStats() {
    if (!statsBar) return;
    var count = records.length;
    if (count === 0) {
      statsBar.innerHTML = '';
      return;
    }

    var avgHR = 0, avgTemp = 0, avgRR = 0;
    records.forEach(function (r) {
      avgHR += parseFloat(r.heartRate) || 0;
      avgTemp += parseFloat(r.temperature) || 0;
      avgRR += parseFloat(r.respiratoryRate) || 0;
    });
    avgHR = (avgHR / count).toFixed(1);
    avgTemp = (avgTemp / count).toFixed(1);
    avgRR = (avgRR / count).toFixed(1);

    statsBar.innerHTML =
      '<span class="stat-chip">共 <strong>' + count + '</strong> 筆</span>' +
      '<span class="stat-chip">平均心率 <strong>' + avgHR + ' bpm</strong></span>' +
      '<span class="stat-chip">平均體溫 <strong>' + avgTemp + ' °C</strong></span>' +
      '<span class="stat-chip">平均呼吸 <strong>' + avgRR + ' /min</strong></span>';
  }

  // ── 渲染 ──
  function renderRecords(filtered) {
    var list = filtered || records;
    recordList.innerHTML = '';

    if (list.length === 0) {
      recordList.innerHTML = '<li class="record-empty">尚無紀錄，請新增。</li>';
      updateStats();
      return;
    }

    list.forEach(function (r) {
      var realIdx = records.indexOf(r);

      var li = document.createElement('li');
      li.className = 'record-item';
      li.innerHTML =
        '<div>' +
          '<div class="record-values">' +
            '<span>💓 ' + escapeHtml(r.heartRate) + ' 次/分</span>' +
            '<span>🩺 ' + escapeHtml(r.bloodPressure) + ' mmHg</span>' +
            '<span>🌡️ ' + escapeHtml(r.temperature) + ' °C</span>' +
            '<span>🫁 ' + escapeHtml(r.respiratoryRate) + ' 次/分</span>' +
          '</div>' +
          '<div class="record-meta">' + formatTimestamp(r.timestamp) + '</div>' +
        '</div>' +
        '<button class="btn btn-delete" data-index="' + realIdx + '">刪除</button>';
      recordList.appendChild(li);
    });

    updateStats();
  }

  // ── 事件處理 ──

  // 1. 新增紀錄
  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var record = {
      heartRate:       document.getElementById('heartRate').value.trim(),
      bloodPressure:   document.getElementById('bloodPressure').value.trim(),
      temperature:     document.getElementById('temperature').value.trim(),
      respiratoryRate: document.getElementById('respiratoryRate').value.trim(),
      timestamp:       Date.now()
    };

    if (!record.heartRate || !record.bloodPressure ||
        !record.temperature || !record.respiratoryRate) {
      alert('請填寫所有欄位！');
      return;
    }

    records.unshift(record);
    saveRecords();
    renderRecords();
    form.reset();
  });

  // 2. 刪除紀錄（事件委派）
  recordList.addEventListener('click', function (e) {
    if (e.target.classList.contains('btn-delete')) {
      var idx = parseInt(e.target.getAttribute('data-index'), 10);
      if (confirm('確定要刪除此筆紀錄？')) {
        records.splice(idx, 1);
        saveRecords();
        applySearch();
      }
    }
  });

  // 3. 查詢 / 搜尋
  function applySearch() {
    var keyword = (searchInput ? searchInput.value.trim() : '').toLowerCase();
    if (!keyword) {
      renderRecords();
      return;
    }
    var filtered = records.filter(function (r) {
      return r.heartRate.toLowerCase().indexOf(keyword) !== -1 ||
             r.bloodPressure.toLowerCase().indexOf(keyword) !== -1 ||
             r.temperature.toLowerCase().indexOf(keyword) !== -1 ||
             r.respiratoryRate.toLowerCase().indexOf(keyword) !== -1 ||
             formatTimestamp(r.timestamp).indexOf(keyword) !== -1;
    });
    renderRecords(filtered);
  }

  if (searchInput) {
    searchInput.addEventListener('input', applySearch);
  }

  // ── 下載 JSON 按鈕 ──
  var downloadBtn = document.createElement('button');
  downloadBtn.textContent = '📥 下載 JSON';
  downloadBtn.className = 'btn btn-download';

  function downloadJSON() {
    var data = localStorage.getItem(STORAGE_KEY);
    if (!data || data === '[]') {
      alert('目前沒有任何紀錄可匯出。');
      return;
    }
    var blob = new Blob([data], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'vitals.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  downloadBtn.addEventListener('click', downloadJSON);

  // 將下載按鈕插入紀錄卡片標題前方
  var recordsDiv = document.getElementById('records');
  var cardHeader = recordsDiv.querySelector('.card-header');
  if (cardHeader) {
    cardHeader.appendChild(downloadBtn);
    cardHeader.style.display = 'flex';
    cardHeader.style.justifyContent = 'space-between';
    cardHeader.style.alignItems = 'center';
  }

  // ── 初始化 ──
  renderRecords();

})();