/**
 * VORTEX OS CORE ENGINE
 * Modular Architecture: I18N, AUTH, UI, CHAT, PROFILE
 */

const CFG = {
  url: "https://towvrdhcuomyozohqjyu.supabase.co",
  key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRvd3ZyZGhjdW9teW96b2hxanl1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY0MzM2MTcsImV4cCI6MjA4MjAwOTYxN30.ob9p47EkwRvbF1vnE3fbhTQifxsnZaAXcxN2KLofOKc"
};

/* --- 1. LANGUAGE SYSTEM --- */
const I18N = {
  lang: localStorage.getItem('v_lang') || 'ar',
  dict: {
    en: {
      general: "General", typing: "is typing...", reply: "Reply", view_profile: "View Profile", shame: "Shame", delete: "Delete",
      save: "Save", cancel: "Cancel", name: "Name", nickname: "Nickname", bio: "Bio", traits_select: "Select 3 Traits",
      links: "Detected Links", change: "Change", welcome_text: "Welcome to Vortex", login_google: "Continue with Google",
      edit_profile: "Edit Profile", logout: "Logout", delete_account: "Delete Account Permanently", close: "Close",
      settings: "Settings", language: "Language", done: "Done", send_image: "Send Image?", send: "Send", replying_to: "Replying to:",
      type_msg: "Type a message..."
    },
    ar: {
      general: "العامة", typing: "يكتب الآن...", reply: "رد", view_profile: "الملف الشخصي", shame: "عيب", delete: "حذف",
      save: "حفظ التغييرات", cancel: "إلغاء", name: "الاسم", nickname: "اللقب", bio: "النبذة", traits_select: "اختر 3 صفات",
      links: "الروابط", change: "تغيير", welcome_text: "أهلاً بك في فورتكس", login_google: "دخول بواسطة جوجل",
      edit_profile: "تعديل الملف", logout: "تسجيل خروج", delete_account: "حذف الحساب نهائياً", close: "إغلاق",
      settings: "الإعدادات", language: "التحويل للغة", done: "تم", send_image: "إرسال الصورة؟", send: "إرسال", replying_to: "الرد على:",
      type_msg: "اكتب رسالة..."
    },
    fr: {
      general: "Général", typing: "écrit...", reply: "Répondre", view_profile: "Voir le profil", shame: "Honte", delete: "Supprimer",
      save: "Enregistrer", cancel: "Annuler", name: "Nom", nickname: "Surnom", bio: "Bio", traits_select: "Choisir 3 Traits",
      links: "Liens", change: "Changer", welcome_text: "Bienvenue sur Vortex", login_google: "Continuer avec Google",
      edit_profile: "Modifier le profil", logout: "A déconnexion", delete_account: "Supprimer le compte", close: "Fermer",
      settings: "Paramètres", language: "Langue", done: "Terminé", send_image: "Envoyer l'image?", send: "Envoyer", replying_to: "Réponse à:",
      type_msg: "Écrivez un message..."
    },
    ja: {
      general: "一般", typing: "入力中...", reply: "返信", view_profile: "プロフィール", shame: "恥", delete: "削除",
      save: "保存", cancel: "キャンセル", name: "名前", nickname: "ニックネーム", bio: "自己紹介", traits_select: "特徴を3つ選択",
      links: "リンク", change: "変更", welcome_text: "Vortexへようこそ", login_google: "Googleで続行",
      edit_profile: "編集", logout: "ログアウト", delete_account: "アカウント削除", close: "閉じる",
      settings: "設定", language: "言語", done: "完了", send_image: "画像を送信？", send: "送信", replying_to: "返信先:",
      type_msg: "メッセージを入力..."
    }
  },

  init() {
    this.set(this.lang);
    document.querySelectorAll('.lang-btn').forEach(b => {
      b.onclick = () => {
        this.set(b.dataset.lang);
        document.querySelectorAll('.lang-btn').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
      }
    });
  },

  set(c) {
    this.lang = c;
    localStorage.setItem('v_lang', c);
    if (c === 'ar') { document.dir = 'rtl'; document.documentElement.lang = 'ar'; }
    else { document.dir = 'ltr'; document.documentElement.lang = c; }

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.dataset.i18n;
      if (this.dict[c][k]) el.innerText = this.dict[c][k];
    });

    document.querySelectorAll('[data-i18n-ph]').forEach(el => {
      const k = el.dataset.i18nph;
      if (this.dict[c][k]) el.placeholder = this.dict[c][k];
    });
  }
};

/* --- 2. UTILITIES --- */
const UTILS = {
  zip(file, maxDim) {
    return new Promise(resolve => {
      const r = new FileReader();
      r.readAsDataURL(file);
      r.onload = e => {
        const img = new Image();
        img.src = e.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let w = img.width, h = img.height;
          if (w > maxDim) { h *= maxDim / w; w = maxDim; }
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob(blob => resolve(blob), 'image/jpeg', 0.6);
        };
      };
    });
  },
  extractLinks(text) {
    if (!text) return [];
    return text.match(/(https?:\/\/[^\s]+)/g) || [];
  }
};

/* --- 3. STATE & API --- */
const APP = {
  sup: null,
  uid: null,
  me: null,
  state: { reply: null, focusMsg: null, focusUser: null, pendingImg: null, pendingType: null },

  async init() {
    if (!window.supabase) { alert("API Critical Error"); return; }
    this.sup = window.supabase.createClient(CFG.url, CFG.key);
    I18N.init();

    const { data } = await this.sup.auth.getSession();

    setTimeout(() => {
      document.getElementById('sys-splash').style.opacity = '0';
      setTimeout(() => document.getElementById('sys-splash').style.display = 'none', 500);

      if (data.session) this.boot(data.session.user);
      else UI.showAuth();
    }, 1500);

    document.getElementById('btn-login-google').onclick = () => this.login();
  },

  async login() {
    document.getElementById('btn-login-google').innerText = '...';
    await this.sup.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: CFG.url.replace(/\/$/, '') + '/auth/v1/callback' } });
  },

  async boot(user) {
    this.uid = user.id;
    UI.hideAuth();
    UI.showApp();

    let { data: curr } = await this.sup.from('profiles').select('*').eq('id', this.uid).single();
    if (!curr) {
      curr = { id: this.uid, full_name: user.user_metadata.full_name, avatar_url: user.user_metadata.avatar_url, last_seen: new Date().toISOString() };
      await this.sup.from('profiles').upsert(curr);
    }
    this.me = curr;
    UI.updateMyDock(curr.avatar_url);

    // Auto-cleanup 24h
    this.sup.from('messages').delete().lt('created_at', new Date(Date.now() - 86400000).toISOString()).then();

    CHAT.init();
  }
};

/* --- 4. UI CONTROLLER --- */
const UI = {
  root: document.getElementById('root'),
  auth: document.getElementById('auth-layer'),
  pf: document.getElementById('profile-layer'),
  st: document.getElementById('settings-layer'),
  prv: document.getElementById('preview-layer'),
  ctx: document.getElementById('ctx-layer'),

  showAuth() { this.auth.style.display = 'flex'; },
  hideAuth() { this.auth.style.display = 'none'; },
  showApp() { this.root.style.display = 'flex'; },
  updateMyDock(url) { document.getElementById('my-mini-av').src = url || ''; },

  toggleBlur(on) {
    if (on) this.root.classList.add('blurred');
    else this.root.classList.remove('blurred');
  },

  openProfile(p, isMe) {
    APP.state.focusUser = p;
    const d = this.safeParse(p.bio);

    document.getElementById('p-banner-img').src = p.banner_url || '';
    document.getElementById('p-avatar-img').src = p.avatar_url || '';
    document.getElementById('p-name').innerText = p.full_name;
    document.getElementById('p-nick').innerText = d.nick || '@user';
    // Bio - Remove links from display
    let bioText = d.bio || '...';
    const links = UTILS.extractLinks(d.bio);

    // Extract markdown links [text](url)
    const markdownLinks = [];
    const mdRegex = /\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g;
    let match;
    while ((match = mdRegex.exec(d.bio)) !== null) {
      markdownLinks.push({ name: match[1], url: match[2] });
    }

    // Remove markdown links from bio text
    bioText = bioText.replace(/\[([^\]]+)\]\(https?:\/\/[^\)]+\)/g, '');

    // Remove plain URLs from bio text
    links.forEach(link => {
      bioText = bioText.replace(link, '');
    });

    // Clean up extra spaces
    bioText = bioText.replace(/\s+/g, ' ').trim();

    document.getElementById('p-bio').innerText = bioText;

    // Traits
    const tBox = document.getElementById('p-traits-row');
    tBox.innerHTML = '';
    if (d.traits) d.traits.forEach(t => tBox.innerHTML += `<span class="trait-tag">${t}</span>`);

    // Links - Show as icons
    const lBox = document.getElementById('p-links-list');
    lBox.innerHTML = '';

    // Show markdown links first
    markdownLinks.forEach(l => {
      lBox.innerHTML += `<a href="${l.url}" target="_blank" class="link-item">🔗 ${l.name}</a>`;
    });

    // Then show plain URLs
    links.forEach(l => {
      lBox.innerHTML += `<a href="${l}" target="_blank" class="link-item">🔗 ${l.replace(/https?:\/\//, '').split('/')[0]}</a>`;
    });

    document.getElementById('p-view-mode').style.display = 'block';
    document.getElementById('p-edit-mode').style.display = 'none';
    document.getElementById('me-controls').style.display = isMe ? 'block' : 'none';
    this.pf.style.display = 'flex';
    this.toggleBlur(true);
  },

  closeProfile() {
    this.pf.style.display = 'none';
    this.toggleBlur(false);
  },

  editProfileMode() {
    const p = APP.me;
    const d = this.safeParse(p.bio);
    document.getElementById('in-name').value = p.full_name;
    document.getElementById('in-nick').value = d.nick || '';
    document.getElementById('in-bio').value = d.bio || '';

    const traits = ['لطيف', 'غامض', 'اجتماعي', 'هادئ', 'مبدع', 'ذكي'];
    const box = document.getElementById('traits-selector');
    box.innerHTML = '';
    const current = d.traits || [];

    traits.forEach(t => {
      const span = document.createElement('span');
      span.className = `trait-opt ${current.includes(t) ? 'active' : ''}`;
      span.innerText = t;
      span.onclick = () => {
        if (span.classList.contains('active')) span.classList.remove('active');
        else if (box.querySelectorAll('.active').length < 3) span.classList.add('active');
      };
      box.appendChild(span);
    });

    document.getElementById('p-view-mode').style.display = 'none';
    document.getElementById('p-edit-mode').style.display = 'block';
  },

  safeParse(j) { try { return JSON.parse(j) } catch { return { bio: j || '' } } },

  showPreview(blob, type) {
    APP.state.pendingImg = blob;
    APP.state.pendingType = type;
    document.getElementById('upload-preview-img').src = URL.createObjectURL(blob);
    this.prv.style.display = 'flex';
    this.toggleBlur(true);
  },
  closePreview() {
    this.prv.style.display = 'none';
    APP.state.pendingImg = null;
    if (APP.state.pendingType === 'chat') this.toggleBlur(false);
  }
};

/* --- 5. CHAT ENGINE --- */
const CHAT = {
  feed: document.getElementById('chat-feed'),

  init() {
    this.sub();
    this.load();

    document.getElementById('btn-send').onclick = () => this.send();
    document.getElementById('msg-input').onkeydown = e => { if (e.key === 'Enter') this.send(); };

    document.getElementById('btn-upload').onclick = () => document.getElementById('f-chat').click();
    document.getElementById('f-chat').onchange = e => this.handleFile(e, 'chat', 800);

    document.getElementById('btn-cancel-reply').onclick = () => {
      APP.state.reply = null;
      document.getElementById('reply-preview').style.display = 'none';
    };
  },

  sub() {
    const room = APP.sup.channel('v_global');
    room.on('broadcast', { event: 'type' }, p => {
      if (p.uid !== APP.uid) {
        const el = document.getElementById('typing-indicator');
        el.classList.add('active');
        setTimeout(() => el.classList.remove('active'), 2000);
      }
    }).subscribe(s => {
      const ind = document.getElementById('conn-status');
      if (s === 'SUBSCRIBED') ind.className = 'connection-status';
      else ind.className = 'connection-status offline';
    });

    APP.sup.channel('msgs')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, p => this.fetchOne(p.new.id))
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, p => {
        const el = document.querySelector(`[data-id="${p.old.id}"]`);
        if (el) el.remove();
      })
      .subscribe();
  },

  async fetchOne(id) {
    const { data } = await APP.sup.from('messages').select('*, profiles(*)').eq('id', id).single();
    if (data) this.render(data);
  },

  load() {
    APP.sup.from('messages').select('*, profiles(*)').order('created_at').then(({ data }) => {
      this.feed.innerHTML = '';
      if (data) data.forEach(m => this.render(m));
      this.scroll();
    });
  },

  render(m) {
    if (document.querySelector(`[data-id="${m.id}"]`)) return;

    const isMe = m.user_id === APP.uid;
    const p = m.profiles || {};
    let txt = m.content || '';
    let rep = '', img = '';

    const rM = txt.match(/^\[REP:(.*?)\](.*)/s);
    if (rM) { rep = `<div style="font-size:10px;opacity:0.7;border-inline-start:2px solid;padding-inline-start:6px;margin-bottom:4px;">↪ ${rM[1]}</div>`; txt = rM[2]; }
    const iM = txt.match(/(.*)\[IMG:(.*?)\]$/s);
    if (iM) { txt = iM[1]; img = `<img src="${iM[2]}" class="chat-img" loading="lazy">`; }

    const div = document.createElement('div');
    div.className = `msg-row ${isMe ? 'me' : 'other'}`;
    div.dataset.id = m.id;

    div.innerHTML = `
            ${!isMe ? `<img src="${p.avatar_url || ''}" class="msg-av">` : ''}
            <div class="msg-bubble">
                ${rep}
                ${!isMe ? `<span class="msg-meta">${p.full_name || 'User'}</span>` : ''}
                ${txt.trim()}
                ${img}
            </div>
        `;

    if (!isMe) div.querySelector('.msg-av').onclick = () => UI.openProfile(p, false);

    // Interaction
    const bub = div.querySelector('.msg-bubble');
    let t;
    const hold = (e) => {
      e.preventDefault();
      APP.state.focusMsg = { id: m.id, content: m.content, u: p.full_name };
      APP.state.focusUser = p;
      UI.toggleBlur(true);
      UI.ctx.style.display = 'flex';
      UI.ctx.querySelector('[data-act="delete"]').style.display = isMe ? 'block' : 'none';
    };
    bub.oncontextmenu = hold;
    bub.ontouchstart = e => t = setTimeout(() => hold(e), 500);
    bub.ontouchend = () => clearTimeout(t);

    this.feed.appendChild(div);
    if (!m.historic) this.scroll();
  },

  async send() {
    const inp = document.getElementById('msg-input');
    let t = inp.value.trim();
    if (!t && !APP.state.pendingImg) return;

    inp.value = '';
    inp.focus();

    if (APP.state.reply) { t = `[REP:${APP.state.reply}]${t}`; APP.state.reply = null; document.getElementById('reply-preview').style.display = 'none'; }

    let url = null;
    if (APP.state.pendingType === 'chat' && APP.state.pendingImg) {
      UI.closePreview();
      const path = `chat/${APP.uid}_${Date.now()}`;
      await APP.sup.storage.from('images').upload(path, APP.state.pendingImg);
      url = APP.sup.storage.from('images').getPublicUrl(path).data.publicUrl;
    }

    if (url) t += ` [IMG:${url}]`;
    await APP.sup.from('messages').insert({ user_id: APP.uid, content: t });
    this.scroll();
  },

  async handleFile(e, type, size) {
    if (e.target.files[0]) {
      const blob = await UTILS.zip(e.target.files[0], size);

      // For chat images: send directly without preview
      if (type === 'chat') {
        APP.state.pendingImg = blob;
        APP.state.pendingType = 'chat';
        await this.send(); // Send immediately
        APP.state.pendingImg = null;
        APP.state.pendingType = null;
      } else {
        // For profile images: show preview
        UI.showPreview(blob, type);
      }

      e.target.value = '';
    }
  },

  scroll() { requestAnimationFrame(() => this.feed.scrollTop = this.feed.scrollHeight); }
};

/* --- 6. EVENTS --- */
document.addEventListener('DOMContentLoaded', () => {
  APP.init();

  // Settings
  document.getElementById('btn-settings').onclick = () => { UI.st.style.display = 'flex'; UI.toggleBlur(true); };
  document.getElementById('btn-close-settings').onclick = () => { UI.st.style.display = 'none'; UI.toggleBlur(false); };

  // Delete Account from Settings
  document.getElementById('btn-delete-account-settings').onclick = async () => {
    const msg = I18N.lang == 'ar' ? 'سيتم حذف حسابك نهائياً. هل أنت متأكد؟' : 'Permanently delete account?';
    if (confirm(msg)) {
      const confirmAgain = I18N.lang == 'ar' ? 'تأكيد نهائي: لا يمكن التراجع!' : 'Final confirmation: Cannot be undone!';
      if (confirm(confirmAgain)) {
        await APP.sup.from('messages').delete().eq('user_id', APP.uid);
        await APP.sup.from('profiles').delete().eq('id', APP.uid);
        await APP.sup.auth.signOut();
        location.reload();
      }
    }
  };

  // Profile
  document.getElementById('btn-close-profile').onclick = () => UI.closeProfile();
  document.getElementById('my-dock').onclick = () => UI.openProfile(APP.me, true);
  document.getElementById('btn-edit-profile').onclick = () => UI.editProfileMode();
  document.getElementById('btn-cancel-edit').onclick = () => UI.openProfile(APP.me, true);
  document.getElementById('btn-save-profile').onclick = async () => {
    const btn = document.getElementById('btn-save-profile');
    btn.innerText = '...';

    let av = APP.me.avatar_url, bn = APP.me.banner_url;
    if (APP.state.pendingType === 'avatar' && APP.state.pendingImg) {
      const p = `av/${APP.uid}_${Date.now()}`;
      await APP.sup.storage.from('images').upload(p, APP.state.pendingImg);
      av = APP.sup.storage.from('images').getPublicUrl(p).data.publicUrl;
    }
    if (APP.state.pendingType === 'banner' && APP.state.pendingImg) {
      const p = `bn/${APP.uid}_${Date.now()}`;
      await APP.sup.storage.from('images').upload(p, APP.state.pendingImg);
      bn = APP.sup.storage.from('images').getPublicUrl(p).data.publicUrl;
    }

    const traits = Array.from(document.querySelectorAll('.trait-opt.active')).map(el => el.innerText);
    const meta = { nick: document.getElementById('in-nick').value, bio: document.getElementById('in-bio').value, traits: traits };

    await APP.sup.from('profiles').upsert({ id: APP.uid, full_name: document.getElementById('in-name').value, avatar_url: av, banner_url: bn, bio: JSON.stringify(meta) });
    APP.me = { ...APP.me, full_name: document.getElementById('in-name').value, avatar_url: av, banner_url: bn, bio: JSON.stringify(meta) };
    UI.openProfile(APP.me, true);
    UI.closePreview();
    btn.innerText = 'Save';
  };

  // Context
  document.getElementById('ctx-menu').onclick = async (e) => {
    if (e.target.tagName !== 'BUTTON') return;
    const act = e.target.dataset.act;
    UI.ctx.style.display = 'none'; UI.toggleBlur(false);
    if (act === 'delete') await APP.sup.from('messages').delete().eq('id', APP.state.focusMsg.id);
    if (act === 'view') UI.openProfile(APP.state.focusUser, false);
    if (act === 'reply') {
      APP.state.reply = APP.state.focusMsg.u;
      document.getElementById('reply-to-name').innerText = APP.state.focusMsg.u;
      document.getElementById('reply-preview').style.display = 'flex';
    }
    if (act === 'shame') {
      const sh = I18N.dict[I18N.lang].shame || "SHAME";
      // Not implemented update yet
    }
  };

  // Preview
  document.getElementById('btn-cancel-upload').onclick = () => UI.closePreview();
  document.getElementById('btn-confirm-upload').onclick = () => {
    if (APP.state.pendingType === 'chat') CHAT.send();
    else UI.closePreview();
  };

  // Images - New Button System
  document.getElementById('btn-change-avatar').onclick = () => document.getElementById('f-avatar').click();
  document.getElementById('btn-change-banner').onclick = () => document.getElementById('f-banner').click();

  document.getElementById('f-avatar').onchange = e => CHAT.handleFile(e, 'avatar', 150);
  document.getElementById('f-banner').onchange = e => CHAT.handleFile(e, 'banner', 500);

  // Danger
  document.getElementById('btn-logout').onclick = async () => {
    if (confirm('Are you sure?')) { await APP.sup.auth.signOut(); location.reload(); }
  };
  // NUKE
  window.nukeChat = async function () {
    if (confirm('DELETE ALL?')) { await APP.sup.from('messages').delete().neq('id', 0); location.reload(); }
  };

  UI.ctx.onclick = e => { if (e.target === UI.ctx) { UI.ctx.style.display = 'none'; UI.toggleBlur(false); } };
});
