(function () {
  const THEME_KEY = 'areconsa_theme';
  const API_BASE = window.location.hostname.includes('areconsa.com.co')
    ? 'https://api.areconsa.com.co/api'
    : '/api';

  function getSavedTheme() {
    return localStorage.getItem(THEME_KEY) || 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    const btn = document.getElementById('areconsa-theme-btn');
    if (btn) {
      btn.innerHTML = theme === 'dark' ? '☀️ Modo Claro' : '🌙 Modo Oscuro';
    }
  }

  applyTheme(getSavedTheme());

  let notifState = { total: 0, no_leidas: 0, notificaciones: [] };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getAuthHeaders() {
    const token = localStorage.getItem('token') || localStorage.getItem('authToken') || '';
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  async function cargarNotificaciones() {
    const token = localStorage.getItem('token') || localStorage.getItem('authToken') || '';
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/alertas/notificaciones`, { headers: getAuthHeaders() });
      if (!res.ok) return;
      notifState = await res.json();
      actualizarBadge();
      renderListaNotificaciones();
    } catch (_) {}
  }

  function actualizarBadge() {
    const badge = document.getElementById('areconsa-bell-badge');
    if (!badge) return;
    const count = Number(notifState.no_leidas || 0);
    badge.textContent = count > 99 ? '99+' : String(count);
    if (count > 0) badge.classList.remove('hidden');
    else badge.classList.add('hidden');
  }

  function renderListaNotificaciones() {
    const container = document.getElementById('areconsa-notif-list');
    if (!container) return;

    if (!notifState.notificaciones || notifState.notificaciones.length === 0) {
      container.innerHTML = '<div class="areconsa-notif-empty">✅ No tienes alertas pendientes en este momento.</div>';
      return;
    }

    container.innerHTML = notifState.notificaciones.map(n => {
      const icono = n.severidad === 'VENCIDO' ? '🚨' : '⚠️';
      const claseCard = `areconsa-notif-card ${n.severidad === 'VENCIDO' ? 'vencido' : ''} ${n.leida ? 'leida' : ''}`;
      const estadoLeida = n.leida
        ? '<span style="font-size:11px; opacity:.8;">✓ Leída</span>'
        : '<span style="font-size:11px; color:#d97706;">● Nueva</span>';
      const meta = n.categoria === 'STOCK_BAJO'
        ? `Categoría: Inventario · Corte: ${escapeHtml(n.fecha_vencimiento)}`
        : `Categoría: ${escapeHtml(n.categoria)} · Vencimiento: ${escapeHtml(n.fecha_vencimiento)}`;
      return `
        <div class="${claseCard}" data-key="${escapeHtml(n.alerta_key)}" data-url="${escapeHtml(n.destino_url)}">
          <div class="areconsa-notif-card-title">
            <span>${icono} ${escapeHtml(n.titulo)}</span>
            ${estadoLeida}
          </div>
          <div class="areconsa-notif-card-detail">${escapeHtml(n.detalle)}</div>
          <div class="areconsa-notif-card-time">${meta}</div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.areconsa-notif-card').forEach(card => {
      card.addEventListener('click', async () => {
        const key = card.getAttribute('data-key');
        const url = card.getAttribute('data-url');
        await marcarLeidas([key]);
        if (url && !window.location.pathname.endsWith(url)) {
          window.location.href = url;
        }
      });
    });
  }

  async function marcarLeidas(keys) {
    try {
      await fetch(`${API_BASE}/alertas/marcar-leidas`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(keys ? { keys } : {})
      });
      await cargarNotificaciones();
    } catch (_) {}
  }

  function montarUI() {
    const header = document.querySelector('.header');
    const controlsHtml = `
      <button type="button" id="areconsa-bell-btn" class="areconsa-pill-btn" title="Ver notificaciones">
        🔔 Alertas <span id="areconsa-bell-badge" class="areconsa-bell-badge hidden">0</span>
      </button>
      <button type="button" id="areconsa-theme-btn" class="areconsa-pill-btn" title="Cambiar entre modo claro y oscuro">
        ${getSavedTheme() === 'dark' ? '☀️ Modo Claro' : '🌙 Modo Oscuro'}
      </button>
    `;

    if (header) {
      const logoutBtn = header.querySelector('.logout-btn');
      const wrapper = document.createElement('div');
      wrapper.className = 'areconsa-topbar-actions';
      wrapper.innerHTML = controlsHtml;
      if (logoutBtn && logoutBtn.parentElement) {
        logoutBtn.parentElement.insertBefore(wrapper, logoutBtn);
      } else {
        header.appendChild(wrapper);
      }
    } else {
      const container = document.querySelector('.container') || document.body;
      const bar = document.createElement('div');
      bar.className = 'areconsa-floating-bar';
      bar.innerHTML = `<a href="dashboard.html" class="areconsa-pill-btn">← Panel Principal</a>` + controlsHtml;
      container.insertBefore(bar, container.firstChild);
    }

    const modal = document.createElement('div');
    modal.id = 'areconsa-notif-modal';
    modal.className = 'areconsa-notif-backdrop';
    modal.innerHTML = `
      <div class="areconsa-notif-dialog" role="dialog" aria-modal="true" aria-label="Notificaciones">
        <div class="areconsa-notif-header">
          <h2 class="areconsa-notif-title">🔔 Notificaciones</h2>
          <div class="areconsa-notif-controls">
            <button type="button" id="areconsa-mark-all-btn" class="areconsa-mark-read-btn">Marcar todas como leídas</button>
            <button type="button" id="areconsa-notif-close-btn" class="areconsa-notif-close" aria-label="Cerrar">&times;</button>
          </div>
        </div>
        <div id="areconsa-notif-list" class="areconsa-notif-body">
          <div class="areconsa-notif-empty">Cargando notificaciones...</div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('areconsa-theme-btn').addEventListener('click', () => {
      const next = getSavedTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });

    document.getElementById('areconsa-bell-btn').addEventListener('click', () => {
      modal.classList.add('open');
      cargarNotificaciones();
    });

    document.getElementById('areconsa-notif-close-btn').addEventListener('click', () => {
      modal.classList.remove('open');
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });

    document.getElementById('areconsa-mark-all-btn').addEventListener('click', () => {
      marcarLeidas(null);
    });

    cargarNotificaciones();
    setInterval(cargarNotificaciones, 60000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', montarUI);
  } else {
    montarUI();
  }
})();
