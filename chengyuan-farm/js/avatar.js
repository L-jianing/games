(function (global) {
  'use strict';

  const CY = (global.Chengyuan = global.Chengyuan || {});

  const PORTRAITS = [
    { id: 'f_straw', gender: 'female', name: '草帽田园', desc: '麦秸草帽配亚麻绣花衫', src: 'assets/char-f-straw.jpg' },
    { id: 'f_tea', gender: 'female', name: '青瓷茶服', desc: '新中式青瓷盘扣立领衫', src: 'assets/char-f-tea.jpg' },
    { id: 'f_brewer', gender: 'female', name: '酒坊青衣', desc: '棉麻衬衣配靛蓝酒坊围裙', src: 'assets/char-f-brewer.jpg' },
    { id: 'm_straw', gender: 'male', name: '草帽田园', desc: '素色棉麻衫配斜挎草帽', src: 'assets/char-m-straw.jpg' },
    { id: 'm_tea', gender: 'male', name: '竹林茶衫', desc: '青灰盘扣茶服配细框眼镜', src: 'assets/char-m-tea.jpg' },
    { id: 'm_brewer', gender: 'male', name: '酒坊青衫', desc: '靛蓝粗布衣配深苔酒坊围裙', src: 'assets/char-m-brewer.jpg' }
  ];

  const FRAMES = [
    { id: 'paper', name: '宣纸素边', border: '#d8ccb2', ring: 'rgba(216,204,178,0.45)' },
    { id: 'jade', name: '竹青雅框', border: '#5c8566', ring: 'rgba(92,133,102,0.35)' },
    { id: 'bamboo', name: '青竹纹框', border: '#7b8c52', ring: 'rgba(123,140,82,0.4)', locked: true, unlockHint: '总身家达 ¥3,000 解锁' },
    { id: 'celadon', name: '青瓷釉框', border: '#6c9c94', ring: 'rgba(108,156,148,0.45)', locked: true, unlockHint: '总身家达 ¥15,000 解锁' },
    { id: 'osmanthus', name: '金桂暖框', border: '#d49a38', ring: 'rgba(212,154,56,0.45)', locked: true, unlockHint: '总身家达 ¥60,000 解锁' },
    { id: 'crimson', name: '酒坊朱印框', border: '#a84738', ring: 'rgba(168,71,56,0.45)', locked: true, unlockHint: '总身家达 ¥200,000 解锁' },
    { id: 'gold', name: '庄主鎏金框', border: '#d9a52e', ring: 'rgba(230,185,68,0.65)', locked: true, unlockHint: '实现财务自由解锁' }
  ];

  const AVATAR_OPTIONS = {
    gender: [
      { id: 'female', name: '女生' },
      { id: 'male', name: '男生' }
    ],
    portraits: PORTRAITS,
    frames: FRAMES
  };

  function getDefaultAvatar() {
    return {
      name: '澄园主',
      gender: 'female',
      portraitId: 'f_straw',
      frameId: 'paper'
    };
  }

  function resolvePortrait(avatar) {
    const av = Object.assign(getDefaultAvatar(), avatar || {});
    let p = PORTRAITS.find(x => x.id === av.portraitId);
    if (!p) {
      p = PORTRAITS.find(x => x.gender === av.gender) || PORTRAITS[0];
    }
    return p;
  }

  function resolveFrame(avatar) {
    const av = Object.assign(getDefaultAvatar(), avatar || {});
    return FRAMES.find(f => f.id === av.frameId) || FRAMES[0];
  }

  function isFrameUnlocked(frameId, unlockedCosmetics) {
    const f = FRAMES.find(x => x.id === frameId);
    if (!f || !f.locked) return true;
    return !!(unlockedCosmetics && unlockedCosmetics['frame:' + frameId]);
  }

  function renderAvatarPortrait(avatar, size, extraClass) {
    const av = Object.assign(getDefaultAvatar(), avatar || {});
    const p = resolvePortrait(av);
    const f = resolveFrame(av);
    const s = size || 52;
    const cls = extraClass ? ' ' + extraClass : '';
    return `
      <span class="portrait-medallion${cls}" style="width:${s}px;height:${s}px;border-color:${f.border};box-shadow:0 0 0 3px ${f.ring}, 0 4px 12px rgba(42,34,24,0.2);">
        <img src="${p.src}" alt="${av.name}" draggable="false" />
      </span>
    `;
  }

  CY.AVATAR = {
    AVATAR_OPTIONS,
    PORTRAITS,
    FRAMES,
    getDefaultAvatar,
    resolvePortrait,
    resolveFrame,
    isFrameUnlocked,
    renderAvatarPortrait,
    // Keep alias for compatibility
    renderAvatarSVG: renderAvatarPortrait
  };
})(window);
