(function () {
  'use strict';

  // EkaPaara icon set. One 32px grid, rounded 2px strokes, two-tone:
  //   .s  = soft body fill (tinted by --ic-soft, default currentColor at 18%)
  //   .a  = accent stroke, .af = accent fill (--ic-accent, default mango)
  // Everything inherits currentColor, so icons follow light/dark themes and hover states automatically.
  var P = {
    graduation:
      '<path class="s" d="M16 5 29 11.5 16 18 3 11.5Z"/><path d="M8 15v6c0 2.2 3.6 4 8 4s8-1.8 8-4v-6"/><path class="a" d="M29 11.5v8"/><circle class="af" cx="29" cy="22" r="2"/>',
    shield:
      '<path class="s" d="M16 3.5 26 7.5v7.8c0 6.2-4 10.8-10 13.2-6-2.4-10-7-10-13.2V7.5Z"/><path class="a" d="m11.2 15.6 3.6 3.6 6.2-7"/>',
    idcard:
      '<rect class="s" x="3" y="7" width="26" height="18" rx="4.5"/><circle cx="11" cy="14.5" r="2.8"/><path d="M6.4 21.5c.7-2.8 2.3-3.9 4.6-3.9s3.9 1.1 4.6 3.9"/><path class="a" d="M19.5 13h5M19.5 17h5M19.5 21h3"/>',
    bolt:
      '<path class="s" d="M17 3 7 18h7.5L13 29l11-15.5h-7.5Z"/><path class="a" d="M26 4.5c1.8 2.3 2.7 3.6 2.7 4.9a2.7 2.7 0 0 1-5.4 0c0-1.3.9-2.6 2.7-4.9Z"/>',
    spark:
      '<path class="af" d="m16 3 2.7 7.6L26 13.3l-7.3 2.7L16 23.5l-2.7-7.5L6 13.3l7.3-2.7Z"/><path d="M25 22.5v5M22.5 25h5"/>',
    'arrow-right': '<path d="M6 16h19"/><path d="m18 9 7 7-7 7"/>',
    'arrow-left': '<path d="M26 16H7"/><path d="m14 9-7 7 7 7"/>',
    check: '<path d="m6.5 17 6 6 13-13.5"/>',
    close: '<path d="m8 8 16 16M24 8 8 24"/>',
    info: '<circle class="s" cx="16" cy="16" r="12"/><path d="M16 15v7"/><circle class="af" cx="16" cy="10.6" r="1.4"/>',
    mail: '<rect class="s" x="3.5" y="7" width="25" height="18" rx="4"/><path class="a" d="m5 10 11 8 11-8"/>',
    clock: '<circle class="s" cx="16" cy="16" r="12"/><path class="a" d="M16 9.5V16l4.5 3"/>',
    file: '<path class="s" d="M8 3.5h10l7 7V26a2.5 2.5 0 0 1-2.5 2.5h-14.5A2.5 2.5 0 0 1 5.5 26V6A2.5 2.5 0 0 1 8 3.5Z"/><path d="M18 3.5V11h7"/><path class="a" d="M10 17h9M10 21.5h6"/>',
    calendar:
      '<rect class="s" x="4" y="6" width="24" height="22" rx="4.5"/><path d="M10 3.5v5M22 3.5v5M4 13h24"/><path class="a" d="M10.5 19h3M18.5 19h3M10.5 23.5h3"/>',
    inbox: '<path class="s" d="M4 17 8 6.5h16L28 17v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3Z"/><path class="a" d="M4 17h7l1.5 3h7l1.5-3h7"/>',
    approve: '<circle class="s" cx="16" cy="16" r="12"/><path class="a" d="m10.5 16.5 4 4 7-8"/>',
    reject: '<circle class="s" cx="16" cy="16" r="12"/><path class="a" d="m11.5 11.5 9 9M20.5 11.5l-9 9"/>',
    ask: '<path class="s" d="M5 7.5A2.5 2.5 0 0 1 7.5 5h17A2.5 2.5 0 0 1 27 7.5v12a2.5 2.5 0 0 1-2.5 2.5H13l-6 5v-5h-.5A2.5 2.5 0 0 1 4 19.5Z"/><path class="a" d="M13.2 11.4a3 3 0 1 1 4.2 2.7c-.9.4-1.4 1-1.4 1.9"/><circle class="af" cx="16" cy="18.6" r=".9"/>',
    user: '<circle class="s" cx="16" cy="11" r="5.5"/><path d="M5.5 27c1-6 5.2-9 10.5-9s9.5 3 10.5 9"/>',
    phone: '<rect class="s" x="9" y="3.5" width="14" height="25" rx="4"/><path d="M14 7h4"/><circle class="af" cx="16" cy="24" r="1.3"/>',
    lock: '<rect class="s" x="6" y="14" width="20" height="13" rx="4"/><path d="M10.5 14v-3.5a5.5 5.5 0 0 1 11 0V14"/><circle class="af" cx="16" cy="20.5" r="1.7"/>',
    logout: '<path class="s" d="M5 5.5h11v21H5Z"/><path d="M20 11l5 5-5 5M25 16H13"/>',
    eye: '<path class="s" d="M3 16s4.5-8 13-8 13 8 13 8-4.5 8-13 8S3 16 3 16Z"/><circle class="af" cx="16" cy="16" r="3.2"/>',
    users: '<circle class="s" cx="12" cy="11" r="4.5"/><path d="M4 26c.8-5 4-7.5 8-7.5s7.2 2.5 8 7.5"/><path class="a" d="M21.5 7.2a4.2 4.2 0 0 1 0 7.6M24 19c2.4.9 3.7 3.2 4 7"/>',
    hourglass:
      '<path class="s" d="M8 4h16v4.5c0 3.6-3.4 5.2-5 7.5 1.6 2.3 5 3.9 5 7.5V28H8v-4.5c0-3.6 3.4-5.2 5-7.5-1.6-2.3-5-3.9-5-7.5Z"/><path class="a" d="M12.5 24.5h7"/>',
    scan: '<path d="M5 11V7a2 2 0 0 1 2-2h4M21 5h4a2 2 0 0 1 2 2v4M27 21v4a2 2 0 0 1-2 2h-4M11 27H7a2 2 0 0 1-2-2v-4"/><rect class="s" x="10" y="10" width="12" height="12" rx="2"/><path class="a" d="M4 16h24"/>',
    map: '<path class="s" d="M3.5 8.5 11 5l10 3.5L28.5 5v18.5L21 27l-10-3.5L3.5 27Z"/><path d="M11 5v18.5M21 8.5V27"/><circle class="af" cx="16" cy="14" r="2.2"/>',
    translate: '<rect class="s" x="3.5" y="5" width="15" height="15" rx="3"/><path d="M8 9h7M11.5 9v1.5c0 2.5-1.5 4.5-4 5.5M9 12.5c.8 1.8 2.5 3 5 3.5"/><path class="a" d="m17 27 5-12 5 12M18.8 23h6.4"/>',
    mic: '<rect class="s" x="11.5" y="3.5" width="9" height="15" rx="4.5"/><path d="M7 15.5a9 9 0 0 0 18 0M16 24.5V28.5M12 28.5h8"/>',
    speaker: '<path class="s" d="M4 12h5l7-5.5v19L9 20H4Z"/><path class="a" d="M21 11.5a6 6 0 0 1 0 9M24.5 8a11 11 0 0 1 0 16"/>',
    pin: '<path class="s" d="M16 28s9-7.5 9-15a9 9 0 0 0-18 0c0 7.5 9 15 9 15Z"/><circle class="af" cx="16" cy="13" r="3.2"/>',
    bus: '<rect class="s" x="5" y="4.5" width="22" height="18" rx="4"/><path d="M5 14h22"/><circle class="af" cx="11" cy="19" r="1.6"/><circle class="af" cx="21" cy="19" r="1.6"/><path d="M9 22.5V27M23 22.5V27"/>',
    train: '<rect class="s" x="7" y="4.5" width="18" height="19" rx="5"/><path d="M7 15h18"/><circle class="af" cx="12" cy="19.5" r="1.4"/><circle class="af" cx="20" cy="19.5" r="1.4"/><path d="m10 28 3-4.5M22 28l-3-4.5"/>',
    trash: '<path d="M5 8h22M12 8V5h8v3"/><path class="s" d="M8 8l1.2 18a2 2 0 0 0 2 1.8h9.6a2 2 0 0 0 2-1.8L24 8Z"/><path class="a" d="M13.5 13v9M18.5 13v9"/>',
    locate: '<circle class="s" cx="16" cy="16" r="8"/><circle class="af" cx="16" cy="16" r="2.4"/><path d="M16 3.5v5M16 23.5v5M3.5 16h5M23.5 16h5"/>',
    stop: '<rect class="s" x="7" y="7" width="18" height="18" rx="4"/>',
    sunrise: '<circle class="af" cx="16" cy="19" r="4.5"/><path d="M4 26h24M16 7v4M6.5 12l2.8 2.8M25.5 12l-2.8 2.8"/>',
  };

  var SIZE_DEFAULT = 20;

  function svg(name, size, label) {
    var body = P[name];
    if (!body) return '';
    size = size || SIZE_DEFAULT;
    return (
      '<svg class="ek-ic ek-ic--' + name + '" width="' + size + '" height="' + size + '" viewBox="0 0 32 32" fill="none" ' +
      (label ? 'role="img" aria-label="' + label + '"' : 'aria-hidden="true" focusable="false"') +
      '><g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + body + '</g></svg>'
    );
  }

  function el(name, size, label) {
    var span = document.createElement('span');
    span.innerHTML = svg(name, size, label);
    return span.firstElementChild || document.createTextNode('');
  }

  window.EkaIcons = { svg: svg, el: el, names: Object.keys(P) };
})();
